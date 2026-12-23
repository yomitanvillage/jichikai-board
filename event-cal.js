/* 予定の表示の切り替え（リスト／週／月）
   自治会の管理画面（admin.html）と団体の管理画面（board-admin.html）で使う。
   使い方：
     var CAL = EvCal("CAL", {
       el:     "表示する入れ物の id",
       events: function(){ return 予定の配列; },   // {id,title,date:"YYYY-MM-DD",time,place,share}
       row:    function(ev, past){ return 1件分の HTML（直す・複製・削除のボタン付き）; },
       list:   function(evs){ return リスト表示の HTML; },
       addOn:  function(ymd){ その日で予定を追加する入力欄を開く; }
     });
     CAL.html() で HTML を得る。データが変わったら CAL.refresh()。
   入力欄の部品：EvCal.timeInputs / EvCal.readTime（開始〜終了の時刻）、EvCal.placeList（場所の候補）。
   1つ目の引数は、ボタンの onclick から呼ぶための、グローバル変数の名前。 */
(function(){
  var WD = "日月火水木金土";
  function p2(n){ return (n < 10 ? "0" : "") + n; }
  function ymd(d){ return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function parse(s){ var a = s.split("-"); return new Date(+a[0], a[1] - 1, +a[2]); }
  function addDays(s, n){ var d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function md(s){ var d = parse(s); return (d.getMonth() + 1) + "/" + d.getDate() + "（" + WD.charAt(d.getDay()) + "）"; }
  function esc(s){ return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
  function byTime(a, b){ return (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")); }

  var CSS = ""
    + ".evc-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0 0 12px}"
    + ".evc-seg{display:inline-flex;border:1.5px solid #c9d3de;border-radius:10px;overflow:hidden}"
    + ".evc-seg button{background:#fff;border:0;border-left:1.5px solid #c9d3de;padding:7px 14px;font:inherit;font-size:13px;font-weight:700;color:#5a6472;cursor:pointer}"
    + ".evc-seg button:first-child{border-left:0}"
    + ".evc-seg button.on{background:#1f3a5f;color:#fff}"
    + ".evc-nav{display:flex;align-items:center;gap:6px}"
    + ".evc-nav b{font-size:15px;min-width:7.5em;text-align:center;color:#1a1a1a}"
    + ".evc-nav button{background:#fff;border:1.5px solid #c9d3de;border-radius:8px;min-width:34px;height:32px;font:inherit;font-size:13px;font-weight:700;color:#1f3a5f;cursor:pointer;padding:0 8px}"
    + ".evc-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-top:1px solid #dde3ea;border-left:1px solid #dde3ea;background:#fff;border-radius:6px;overflow:hidden}"
    + ".evc-grid .wd{font-size:11px;font-weight:700;text-align:center;padding:4px 0;background:#f4f6f9;color:#5a6472;border-right:1px solid #dde3ea;border-bottom:1px solid #dde3ea}"
    + ".evc-grid .wd.sun,.evc-day.sun .n{color:#c62f3e}.evc-grid .wd.sat,.evc-day.sat .n{color:#2a6cb5}"
    + ".evc-day{min-height:64px;padding:3px;border:0;border-right:1px solid #dde3ea;border-bottom:1px solid #dde3ea;background:#fff;font:inherit;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:2px;min-width:0}"
    + ".evc-day.out{background:#fafbfc}.evc-day.out .n{opacity:.45}"
    + ".evc-day .n{font-size:12px;font-weight:700;color:#333;line-height:1.2}"
    + ".evc-day.today .n{background:#1f3a5f;color:#fff;border-radius:10px;padding:0 6px;align-self:flex-start}"
    + ".evc-day.sel{box-shadow:inset 0 0 0 2px #1f3a5f}"
    + ".evc-chip{display:block;font-size:10.5px;line-height:1.35;background:#e9eef5;color:#1f3a5f;border-radius:4px;padding:1px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    + ".evc-chip.local{background:#eeeeea;color:#5a5a56}"
    + ".evc-more{font-size:10px;color:#6b6b6b}"
    + ".evc-panel{margin-top:12px;border:1.5px solid #dde3ea;border-radius:10px;padding:10px 12px;background:#fafbfc}"
    + ".evc-panel h4{margin:0 0 8px;font-size:14px;color:#1f3a5f}"
    + ".evc-empty{font-size:13px;color:#888;padding:6px 0}"
    + ".evc-add{background:none;border:0;color:#1f3a5f;font:inherit;font-size:13px;font-weight:700;text-decoration:underline;cursor:pointer;padding:4px 0}"
    + ".evc-week{border:1.5px solid #dde3ea;border-radius:10px;overflow:hidden;background:#fff}"
    + ".evc-wrow{display:flex;gap:10px;padding:8px 10px;border-top:1px solid #e6eaef}"
    + ".evc-wrow:first-child{border-top:0}.evc-wrow.today{background:#f2f6fb}"
    + ".evc-wd{flex-shrink:0;width:64px;font-size:13px;font-weight:700;color:#333;padding-top:4px}"
    + ".evc-wd.sun{color:#c62f3e}.evc-wd.sat{color:#2a6cb5}"
    + ".evc-wbody{flex:1;min-width:0}"
    + ".evc-wbody .evc-add{font-size:12px;font-weight:500}"
    + "@media (max-width:600px){.evc-day{min-height:54px;padding:2px}.evc-chip{font-size:9.5px;padding:0 2px}.evc-wrow{flex-direction:column;gap:4px}.evc-wd{width:auto;padding-top:0}.evc-nav b{min-width:6.5em;font-size:14px}.evc-seg button{padding:6px 11px}}";
  function injectCss(){
    if (document.getElementById("evc-css")) return;
    var s = document.createElement("style"); s.id = "evc-css"; s.textContent = CSS; document.head.appendChild(s);
  }

  window.EvCal = function(name, o){
    var st = { view: "list", anchor: ymd(new Date()), day: null };
    function all(){ return (o.events() || []).slice().sort(byTime); }
    function onDay(evs, d){ return evs.filter(function(e){ return e.date === d; }); }
    function wcls(s){ var w = parse(s).getDay(); return w === 0 ? " sun" : w === 6 ? " sat" : ""; }
    function bar(label){
      var v = st.view, seg = [["list", "リスト"], ["week", "週"], ["month", "月"]].map(function(x){
        return '<button type="button" class="' + (v === x[0] ? "on" : "") + '" onclick="' + name + '.setView(\'' + x[0] + '\')">' + x[1] + '</button>';
      }).join("");
      var nav = v === "list" ? "" : '<div class="evc-nav"><button type="button" onclick="' + name + '.move(-1)" aria-label="前へ">&lt;</button><b>' + label + '</b><button type="button" onclick="' + name + '.move(1)" aria-label="次へ">&gt;</button><button type="button" onclick="' + name + '.goToday()">今日</button></div>';
      return '<div class="evc-bar"><div class="evc-seg" role="group" aria-label="予定の表示">' + seg + '</div>' + nav + '</div>';
    }
    function weekStart(s){ return addDays(s, -parse(s).getDay()); }
    function monthHtml(){
      var a = parse(st.anchor), y = a.getFullYear(), m = a.getMonth(), t = ymd(new Date()), evs = all();
      var start = weekStart(ymd(new Date(y, m, 1))), last = ymd(new Date(y, m + 1, 0)), end = addDays(weekStart(last), 6);
      var h = bar(y + "年" + (m + 1) + "月") + '<div class="evc-grid">';
      WD.split("").forEach(function(w, i){ h += '<div class="wd' + (i === 0 ? " sun" : i === 6 ? " sat" : "") + '">' + w + '</div>'; });
      for (var d = start; d <= end; d = addDays(d, 1)) {
        var de = onDay(evs, d), dt = parse(d);
        var cls = "evc-day" + wcls(d) + (dt.getMonth() !== m ? " out" : "") + (d === t ? " today" : "") + (st.day === d ? " sel" : "");
        h += '<button type="button" class="' + cls + '" onclick="' + name + '.pickDay(\'' + d + '\')" aria-label="' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日 予定' + de.length + '件"><span class="n">' + dt.getDate() + '</span>'
          + de.slice(0, 2).map(function(e){ return '<span class="evc-chip' + (e.share ? "" : " local") + '">' + esc(e.title) + '</span>'; }).join("")
          + (de.length > 2 ? '<span class="evc-more">ほか' + (de.length - 2) + '件</span>' : "") + '</button>';
      }
      h += '</div>';
      if (st.day) {
        var sd = onDay(evs, st.day), past = st.day < t;
        h += '<div class="evc-panel"><h4>' + md(st.day) + 'の予定</h4>'
          + (sd.length ? sd.map(function(e){ return o.row(e, past); }).join("") : '<div class="evc-empty">予定はありません</div>')
          + '<button type="button" class="evc-add" onclick="' + name + '.addOn(\'' + st.day + '\')">この日に予定を追加する</button></div>';
      } else {
        h += '<p class="evc-empty">日付を押すと、その日の予定を直したり、複製したりできます。</p>';
      }
      return h;
    }
    function weekHtml(){
      var s = weekStart(st.anchor), e = addDays(s, 6), t = ymd(new Date()), evs = all();
      var h = bar(md(s).replace(/（.）/, "") + "〜" + md(e).replace(/（.）/, "")) + '<div class="evc-week">';
      for (var d = s; d <= e; d = addDays(d, 1)) {
        var de = onDay(evs, d), past = d < t;
        h += '<div class="evc-wrow' + (d === t ? " today" : "") + '"><div class="evc-wd' + wcls(d) + '">' + md(d) + '</div><div class="evc-wbody">'
          + de.map(function(x){ return o.row(x, past); }).join("")
          + '<button type="button" class="evc-add" onclick="' + name + '.addOn(\'' + d + '\')">' + (de.length ? "この日にもう1件追加" : "予定を追加") + '</button></div></div>';
      }
      return h + '</div>';
    }
    var api = {
      state: st,
      html: function(){
        injectCss();
        if (st.view === "month") return monthHtml();
        if (st.view === "week") return weekHtml();
        return bar("") + o.list(all());
      },
      refresh: function(){ var el = document.getElementById(o.el); if (el) el.innerHTML = api.html(); },
      setView: function(v){ st.view = v; if (v !== "month") st.day = null; api.refresh(); },
      move: function(n){
        if (st.view === "month") { var a = parse(st.anchor); st.anchor = ymd(new Date(a.getFullYear(), a.getMonth() + n, 1)); st.day = null; }
        else st.anchor = addDays(st.anchor, 7 * n);
        api.refresh();
      },
      goToday: function(){ st.anchor = ymd(new Date()); st.day = st.view === "month" ? st.anchor : null; api.refresh(); },
      pickDay: function(d){ st.day = st.day === d ? null : d; api.refresh(); },
      addOn: function(d){ o.addOn(d); },
      // 直す・複製のあと、その予定の日が見えるようにする
      show: function(d){ if (!d) return; st.anchor = d; if (st.view === "month") st.day = d; api.refresh(); }
    };
    return api;
  };

  /* 時刻は1つの欄（time）に「19:00」または「19:00〜21:00」の形で保存する。 */
  // 入力欄（開始〜終了）の HTML。「時」と「分」を選ぶ形。分は 00 から（5分きざみ）。
  // id は 開始＝prefix+"SH"・prefix+"SM"、終了＝prefix+"EH"・prefix+"EM"。label の for は prefix+"SH" に。
  function hm(id, v, what, cls){
    var t = String(v || "").split(":"), h = t[0] ? String(+t[0]) : "", m = t[1] || "00", c = cls ? ' class="' + cls + '"' : "";
    var ho = '<option value="">--</option>';
    for (var i = 0; i < 24; i++) ho += '<option value="' + i + '"' + (String(i) === h ? " selected" : "") + '>' + i + '</option>';
    var mo = "", mins = [];
    for (var k = 0; k < 60; k += 5) mins.push(p2(k));
    if (mins.indexOf(m) < 0) { mins.push(m); mins.sort(); }   // 5分きざみ以外の、前に入れた時刻も残す
    mins.forEach(function(x){ mo += '<option value="' + x + '"' + (x === m ? " selected" : "") + '>' + x + '</option>'; });
    return '<span class="evc-tsel"><select' + c + ' id="' + id + 'H" aria-label="' + what + '（時）">' + ho + '</select><span>時</span>'
      + '<select' + c + ' id="' + id + 'M" aria-label="' + what + '（分）">' + mo + '</select><span>分</span></span>';
  }
  EvCal.timeInputs = function(prefix, time, cls){
    var t = EvCal.splitTime(time);
    return '<div class="evc-trange">' + hm(prefix + "S", t[0], "開始時刻", cls) + '<span class="evc-tilde">〜</span>' + hm(prefix + "E", t[1], "終了時刻", cls) + '</div>';
  };
  EvCal.splitTime = function(time){
    var m = String(time || "").match(/^\s*(\d{1,2}:\d{2})?\s*(?:[〜～~\-–]\s*(\d{1,2}:\d{2}))?\s*$/);
    return m ? [m[1] || "", m[2] || ""] : ["", ""];
  };
  // 入力欄から読む。おかしいときは {error:"…"}。
  EvCal.readTime = function(prefix){
    function rd(id){ var h = (document.getElementById(id + "H") || {}).value || ""; if (h === "") return ""; return p2(+h) + ":" + ((document.getElementById(id + "M") || {}).value || "00"); }
    var a = rd(prefix + "S"), b = rd(prefix + "E");
    if (b && !a) return { error: "終了時刻だけでなく、開始時刻も入れてください" };
    if (a && b && b <= a) return { error: "終了時刻は、開始時刻より後にしてください" };
    return { time: a && b ? a + "〜" + b : a };
  };
  // 場所の入力候補（<datalist>）。使った回数が多い順。
  EvCal.placeList = function(id, events, extra){
    var n = {}, order = [];
    (events || []).forEach(function(e){ var p = String(e.place || "").trim(); if (!p) return; if (!n[p]) { n[p] = 0; order.push(p); } n[p]++; });
    (extra || []).forEach(function(p){ if (p && !n[p]) { n[p] = 0; order.push(p); } });
    order.sort(function(a, b){ return n[b] - n[a]; });
    return '<datalist id="' + id + '">' + order.slice(0, 30).map(function(p){ return '<option value="' + esc(p) + '">'; }).join("") + '</datalist>';
  };
  (function(){
    var s = document.createElement("style"); s.id = "evc-css2";
    s.textContent = ".evc-trange{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px}"
      + ".evc-tsel{display:flex;align-items:center;gap:4px;flex:0 1 230px;min-width:170px}"
      + ".evc-tsel select{flex:1;min-width:64px;width:auto}"
      + ".evc-tsel span,.evc-tilde{color:#5a6472;font-weight:700;font-size:14px}";
    (document.head || document.documentElement).appendChild(s);
  })();
})();
