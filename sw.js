/* RL_FRESH_START — 2026-10-19 全家族「離線要有，但不能擋更新」（母版：04_管理工具\PWA新鮮度\rl_fresh_sw.js，用 apply.py 重新套用，不要在這裡手改）
   問題：原本 fetch 對網頁本身也是 cache-first → 重整先畫舊畫面、發新版要開兩次才看得到。
   做法：這段排在 sw.js 最前面、最先註冊 fetch：網頁／程式／樣式／資料（.html .js .mjs .css .json 與導覽）一律先拿線上最新的，
   4 秒沒回應或離線才用快取；成功時存一份到 rl-fresh 快取，離線也有最新版可用。
   圖片、字型、地圖圖磚等其他檔案不攔，交給原本的 handler（照舊 cache-first）。
   攔下的請求呼叫 stopImmediatePropagation()，原本的 fetch handler 不會再處理同一個請求。 */
(function(){
  var FRESH = 'rl-fresh';
  var CODE = /\.(?:html?|m?js|css|json|webmanifest)$/i;
  function fromCache(req){
    return caches.match(req).then(function(r){
      if (r) return r;
      return caches.match(req, { ignoreSearch: true }).then(function(r2){
        if (r2 || req.mode !== 'navigate') return r2;
        return caches.match('./').then(function(r3){ return r3 || caches.match('./index.html') || caches.match('index.html'); });
      });
    });
  }
  function fresh(e, req){
    var net = fetch(req).then(function(res){
      if (res && res.ok && res.type === 'basic'){
        var copy = res.clone();
        e.waitUntil(caches.open(FRESH).then(function(c){ return c.put(req, copy); }).catch(function(){}));
      }
      return res;
    });
    var timer = new Promise(function(resolve){ setTimeout(function(){ resolve(null); }, 4000); });
    return Promise.race([net.catch(function(){ return null; }), timer]).then(function(res){
      if (res && (res.ok || res.status === 304 || res.type === 'opaqueredirect')) return res;
      return fromCache(req).then(function(c){
        if (c) return c;
        return net.catch(function(){ return Response.error(); });   /* 快取也沒有：再等網路（可能只是慢） */
      });
    });
  }
  self.addEventListener('fetch', function(e){
    var req = e.request;
    if (req.method !== 'GET') return;
    var url; try { url = new URL(req.url); } catch (x) { return; }
    if (url.origin !== self.location.origin) return;
    if (url.pathname.indexOf('/api/') === 0) return;          /* 有自己 API 的 App（Worker）交給原本邏輯 */
    var isDoc = req.mode === 'navigate' || url.pathname.slice(-1) === '/' || CODE.test(url.pathname);
    if (!isDoc) return;
    if (url.pathname.slice(-6) === '/sw.js' || url.pathname === '/sw.js') return;
    e.stopImmediatePropagation();
    e.respondWith(fresh(e, req));
  });
})();
/* RL_FRESH_END */
/* 2026-12-02 背景音樂（assets/bgm/*.mp3）：先拿快取，沒有才連網並存起來；<audio> 送來的 Range 請求要回 206 片段，
   不然部分瀏覽器（尤其 Safari）拿到整檔 200 會播不出來。要排在下面通用 fetch handler 之前註冊。 */
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET') return;
  let u; try{u=new URL(req.url);}catch(x){return;}
  if(u.origin!==self.location.origin||!/\.mp3$/i.test(u.pathname)) return;
  e.stopImmediatePropagation();
  e.respondWith((async()=>{
    let r=await caches.match(u.href,{ignoreSearch:true});
    if(!r){
      let net; try{ net=await fetch(u.href); }catch(x){ return Response.error(); }
      if(!net.ok||net.status!==200) return net;
      try{ const c=await caches.open(C); await c.put(u.href,net.clone()); }catch(x){}
      r=net;
    }
    const range=req.headers.get('range'); if(!range) return r;
    const buf=await r.arrayBuffer(), len=buf.byteLength, m=/bytes=(\d*)-(\d*)/.exec(range);
    let a=0,b=len-1;
    if(m){ if(m[1]===''&&m[2]!==''){a=Math.max(0,len-(+m[2]));} else { a=+m[1]||0; if(m[2]!=='') b=Math.min(len-1,+m[2]); } }
    if(a>=len) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+len}});
    return new Response(buf.slice(a,b+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+a+'-'+b+'/'+len,'Content-Length':String(b-a+1),'Accept-Ranges':'bytes'}});
  })());
});
const C='grammarquest-v48';
const A=['./','index.html','rv2-core.js','manifest.json','favicon.svg','icon-192.png','icon-512.png','icon-maskable-512.png','icon.svg',
 'sprites/player_knight.png','sprites/player_sage.png','sprites/player_rogue.png','sprites/player_barbarian.png',
 'sprites/mon_slime.png','sprites/mon_ghost.png','sprites/mon_mimic.png','sprites/mon_skull.png',
 'sprites/mon_traveler.png','sprites/mon_boss.png','sprites/deco_chest_closed.png','sprites/deco_chest_open.png',
 'sprites/deco_torch.png','sprites/item_herb.png','sprites/item_water.png', 'splash-art.webp', 'game-bgm.js','assets/bgm/town.mp3','assets/bgm/field.mp3','assets/bgm/battle.mp3','assets/bgm/boss.mp3', "./lively-core.css", "./lively-engine.css", "./lively-theme.css", "./lively-pre.js", "./lively.js", "./vendor/canvas-confetti/confetti.browser.js", "./vendor/nunito/nunito-latin-800-normal.woff2", "./vendor/nunito/nunito-latin-900-normal.woff2", "./vendor/andika/andika-latin-400-normal.woff2", "./vendor/andika/andika-latin-700-normal.woff2", "./vendor/fluent-emoji/airplane_flat.svg", "./vendor/fluent-emoji/bar_chart_flat.svg", "./vendor/fluent-emoji/basketball_flat.svg", "./vendor/fluent-emoji/books_flat.svg", "./vendor/fluent-emoji/brick_flat.svg", "./vendor/fluent-emoji/bullseye_flat.svg", "./vendor/fluent-emoji/bust_in_silhouette_flat.svg", "./vendor/fluent-emoji/calendar_flat.svg", "./vendor/fluent-emoji/card_index_dividers_flat.svg", "./vendor/fluent-emoji/card_index_flat.svg", "./vendor/fluent-emoji/check_mark_button_flat.svg", "./vendor/fluent-emoji/child_flat.svg", "./vendor/fluent-emoji/clipboard_flat.svg", "./vendor/fluent-emoji/closed_book_flat.svg", "./vendor/fluent-emoji/fire_flat.svg", "./vendor/fluent-emoji/floppy_disk_flat.svg", "./vendor/fluent-emoji/gear_flat.svg", "./vendor/fluent-emoji/glowing_star_flat.svg", "./vendor/fluent-emoji/graduation_cap_flat.svg", "./vendor/fluent-emoji/headphone_flat.svg", "./vendor/fluent-emoji/high_voltage_flat.svg", "./vendor/fluent-emoji/house_flat.svg", "./vendor/fluent-emoji/inbox_tray_flat.svg", "./vendor/fluent-emoji/input_latin_letters_flat.svg", "./vendor/fluent-emoji/key_flat.svg", "./vendor/fluent-emoji/ledger_flat.svg", "./vendor/fluent-emoji/light_bulb_flat.svg", "./vendor/fluent-emoji/link_flat.svg", "./vendor/fluent-emoji/magnifying_glass_tilted_left_flat.svg", "./vendor/fluent-emoji/magnifying_glass_tilted_right_flat.svg", "./vendor/fluent-emoji/memo_flat.svg", "./vendor/fluent-emoji/microphone_flat.svg", "./vendor/fluent-emoji/open_book_flat.svg", "./vendor/fluent-emoji/outbox_tray_flat.svg", "./vendor/fluent-emoji/party_popper_flat.svg", "./vendor/fluent-emoji/performing_arts_flat.svg", "./vendor/fluent-emoji/puzzle_piece_flat.svg", "./vendor/fluent-emoji/red_heart_flat.svg", "./vendor/fluent-emoji/repeat_button_flat.svg", "./vendor/fluent-emoji/rocket_flat.svg", "./vendor/fluent-emoji/seedling_flat.svg", "./vendor/fluent-emoji/shield_flat.svg", "./vendor/fluent-emoji/sos_button_flat.svg", "./vendor/fluent-emoji/sparkles_flat.svg", "./vendor/fluent-emoji/speaker_high_volume_flat.svg", "./vendor/fluent-emoji/speech_balloon_flat.svg", "./vendor/fluent-emoji/star_flat.svg", "./vendor/fluent-emoji/sun_flat.svg", "./vendor/fluent-emoji/tomato_flat.svg", "./vendor/fluent-emoji/trophy_flat.svg", "./vendor/fluent-emoji/video_game_flat.svg", "./vendor/fluent-emoji/wrench_flat.svg", "./vendor/fluent-emoji/writing_hand_flat.svg"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A).catch(()=>{})))});
/* 2026-12-22：只清本 App 自己的舊版快取（grammarquest-vN）。同網域其他 App 的快取與家族共用的 rl-fresh 一律不動（以前會整個網域清掉）。 */
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&/^(grammarquest-v\d)/.test(x)).map(x=>caches.delete(x)))))});
// 2026-10-13 UIUX1013：離線重新整理白畫面——導覽請求是「/grammar-quest/」（常帶 ?hub=），快取只有 index.html 對不上。
// 補快取 './'，導覽請求忽略查詢字串，再對不上就退回快取的 index.html。
self.addEventListener('fetch',e=>{const nav=e.request.mode==='navigate';e.respondWith(caches.match(e.request,{ignoreSearch:nav}).then(r=>r||fetch(e.request).catch(err=>{if(nav)return caches.match('index.html').then(x=>x||Promise.reject(err));throw err;})))});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING'||e.data==='skipWaiting'||(e.data&&e.data.type==='SKIP_WAITING'))self.skipWaiting()});
