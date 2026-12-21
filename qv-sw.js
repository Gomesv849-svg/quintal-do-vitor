self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
  let payload={title:'Quintal do Vitor',body:'Você tem ovoscopias pendentes.'};
  try{payload={...payload,...event.data.json()}}catch{}
  event.waitUntil(self.registration.showNotification(payload.title,{body:payload.body,tag:payload.tag||'qv-ovoscopia',icon:'./quintal-icon.svg',data:{url:'./v4.html#ovoscopia'}}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const url=new URL('./v4.html#ovoscopia',self.registration.scope).href;
  event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const tab=windows.find(c=>c.url.startsWith(self.registration.scope));if(tab){await tab.navigate(url);return tab.focus()}return self.clients.openWindow(url)})());
});
