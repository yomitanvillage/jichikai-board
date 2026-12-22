/* 地域ボード 共通：Firebase への接続
   - 本番（yomitanvillage.github.io）では本番の Firebase に接続する
   - localhost / 127.0.0.1 で開いたときは、練習用 Firebase（dev/dev-config.js）にだけ接続する
     → 手元の確認で本番の DB に書き込んでしまうことを防ぐ
   使い方：boardFirebase(function(db, info){ ... })   info.env は "prod" / "dev"、info.app と info.config も渡す */
(function(){
  var PROD_CONFIG = {
    apiKey: "AIzaSyBuqb9l1sNOC8rV5bnbsB0IGQY02mm7NOk",
    authDomain: "yomitan-jichikai-board.firebaseapp.com",
    projectId: "yomitan-jichikai-board",
    storageBucket: "yomitan-jichikai-board.firebasestorage.app"
  };
  var IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

  function start(config, env, cb){
    try{
      var app = firebase.apps.length ? firebase.app() : firebase.initializeApp(config);
      cb(app.firestore(), {env: env, projectId: config.projectId, app: app, config: config});
    }catch(e){
      cb(null, {env: env, error: "init", detail: String(e)});
    }
  }

  window.boardFirebase = function(cb){
    if(!IS_LOCAL){ start(PROD_CONFIG, "prod", cb); return; }
    var s = document.createElement("script");
    s.src = "dev/dev-config.js?" + Date.now();
    s.onload = function(){
      var c = window.DEV_FIREBASE_CONFIG;
      if(!c || !c.projectId || /ここに/.test(c.projectId)){ cb(null, {env: "dev", error: "noconfig"}); return; }
      if(c.projectId === PROD_CONFIG.projectId){ cb(null, {env: "dev", error: "isprod"}); return; }
      start(c, "dev", cb);
    };
    s.onerror = function(){ cb(null, {env: "dev", error: "noconfig"}); };
    document.head.appendChild(s);
  };
})();
