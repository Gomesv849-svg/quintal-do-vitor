const VAPID_KEY="BGdq3X-zR6bi71z_tfSEWXGS6dSfrkBjEFTKrJRvhrrt5JLWLviSNlf9YGndlICGo0By6kdfffzssnvWwzFxSpo";
const QVPush=(()=>{
  const supported=()=>('serviceWorker'in navigator)&&('PushManager'in window)&&('Notification'in window);
  let registration;
  async function reg(){if(!registration)registration=await navigator.serviceWorker.register('./qv-sw.js');return navigator.serviceWorker.ready;}
  async function enable(db){
    if(!supported())throw Error('No iPhone, adicione o site à Tela de Início pelo Safari e abra o ícone do Quintal para ativar as notificações.');
    // Ask permission directly inside the user gesture.
    const permission=await Notification.requestPermission();if(permission!=='granted')throw Error('Permissão não concedida. Verifique os ajustes de notificações.');
    const r=await reg();let sub=await r.pushManager.getSubscription();
    if(!sub)sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(VAPID_KEY.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-VAPID_KEY.length%4)%4)),c=>c.charCodeAt(0))});
    const z=await db.from('qv_push_devices').upsert({endpoint:sub.endpoint,subscription:sub.toJSON()},{onConflict:'endpoint'});if(z.error){await sub.unsubscribe();throw Error(z.error.message);}
    return true;
  }
  async function disable(db){
    if(!supported())return;const r=await reg(),sub=await r.pushManager.getSubscription();if(!sub)return;
    const z=await db.from('qv_push_devices').delete().eq('endpoint',sub.endpoint);if(z.error)throw Error(z.error.message);await sub.unsubscribe();
  }
  function add(c,db){
    if(c.querySelector('[data-qv-push]'))return;
    const p=document.createElement('section');p.className='qv-cal';p.setAttribute('data-qv-push','');
    p.innerHTML='<h3>Notificações do Quintal</h3><p>Receba avisos de ovoscopia e as categorias configuradas na central de notificações, mesmo com o aplicativo fechado.</p><button type="button">Ativar notificações no celular</button><button type="button" hidden class="qv-secondary">Desativar</button><small aria-live="polite"></small><small>No iPhone: adicione o site à Tela de Início via Safari e abra pelo ícone.</small>';
    const overview=c.querySelector('.qv-overview');if(overview)overview.after(p);else c.prepend(p);const [on,off]=p.querySelectorAll('button'),status=p.querySelector('small');
    const report=msg=>status.textContent=msg;
    on.onclick=async()=>{on.disabled=true;try{await enable(db);report('Notificações ativadas neste dispositivo.');on.hidden=true;off.hidden=false}catch(e){report(e.message)}finally{on.disabled=false}};
    off.onclick=async()=>{off.disabled=true;try{await disable(db);report('Notificações desativadas.');on.hidden=false;off.hidden=true}catch(e){report(e.message)}finally{off.disabled=false}};
    if(supported())reg().then(async r=>{const sub=await r.pushManager.getSubscription();if(!sub)return;const z=await db.from('qv_push_devices').select('endpoint').eq('endpoint',sub.endpoint).maybeSingle();if(z.data){on.hidden=true;off.hidden=false;report('Notificações ativadas neste dispositivo.')}}).catch(()=>{});
  }
  return {enable,disable,add};
})();

