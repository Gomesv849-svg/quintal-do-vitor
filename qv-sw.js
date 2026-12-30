const SHELL='quintal-shell-v10';
const ASSETS=['./v4.html','./index.html','./quintal-icon.svg','./manifest.webmanifest','./ovos.css?v=1','./ovos.js?v=2','./calendario-incubacao.js?v=1','./quintal-visual.js?v=1','./incubacao-ui.js?v=8','./bercario.css?v=1','./bercario.js?v=3','./push-ui.js?v=3','./modern.css?v=4','./modern.js?v=7','./insights.css?v=1','./insights.js?v=3','./quintal-next.js?v=3','./quintal-next.css?v=3','./assets/quintal-hero.jpg','./vendor/qrcode.js?v=1','./quintal-complete.js?v=1','./quintal-complete.css?v=1','./quintal-finish.css?v=1','./quintal-visual.css?v=1','./quintal-contabil.css?v=1','./quintal-contabil.js?v=1'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(SHELL);await Promise.allSettled(ASSETS.map(p=>cache.add(p)));try{const req=new Request('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',{mode:'no-cors'});await cache.put(req,await fetch(req))}catch{}await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('quintal-shell-')&&k!==SHELL)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||(url.origin!==self.location.origin&&url.href!=='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'))return;
 if(url.origin===self.location.origin&&!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
 event.respondWith((async()=>{const cache=await caches.open(SHELL);try{const response=await fetch(req);if(response.ok||response.type==='opaque'){if(req.mode==='navigate'||['script','style','image','manifest'].includes(req.destination))await cache.put(req,response.clone())}return response}catch(e){const cached=await cache.match(req);if(cached)return cached;if(req.mode==='navigate'){const shell=await cache.match('./v4.html');if(shell)return shell}throw e}})())
});
self.addEventListener('push',event=>{
  let payload={title:'Quintal do Vitor',body:'Você tem ovoscopias pendentes.'};
  try{payload={...payload,...event.data.json()}}catch{}
  event.waitUntil(self.registration.showNotification(payload.title,{body:payload.body,tag:payload.tag||'qv-ovoscopia',icon:'./quintal-icon.svg',actions:[{action:'routine',title:'Meu dia'},{action:'alerts',title:'Ver avisos'}],data:{url:'./v4.html#central-de-atencao'}}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const url=new URL(event.action==='routine'?'./v4.html#manejo-diario':'./v4.html#central-de-atencao',self.registration.scope).href;
  event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const tab=windows.find(c=>c.url.startsWith(self.registration.scope));if(tab){await tab.navigate(url);return tab.focus()}return self.clients.openWindow(url)})());
});

