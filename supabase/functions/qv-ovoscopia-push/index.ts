import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import webpush from 'npm:web-push@3.6.7';
import './calendario-incubacao.js';
const Q = (globalThis as any).QVSchedule;
const db=createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
function validSubscription(s:any, endpoint:string){
  try{
    const u=new URL(endpoint);
    const allowed=u.hostname==='fcm.googleapis.com'||u.hostname==='updates.push.services.mozilla.com'||u.hostname.endsWith('.push.apple.com')||u.hostname==='web.push.apple.com'||u.hostname.endsWith('.notify.windows.com');
    return /^(https:)$/.test(u.protocol)&&allowed&&!u.port&&!u.username&&!u.password&&s?.endpoint===endpoint&&typeof s.keys?.auth==='string'&&typeof s.keys?.p256dh==='string';
  }catch{return false}
}
Deno.serve(async req=>{
  if(req.method!=='POST')return json({error:'method'},405);
  const {data:config,error:configError}=await db.from('qv_push_config').select('*').eq('id',1).single();
  if(configError||!config)return json({error:'configuration'},500);
  if(req.headers.get('x-qv-cron-secret')!==config.cron_secret)return json({error:'unauthorized'},401);
  const body=await req.json().catch(()=>({}));
  if(body.dryRun)return json({ok:true,mode:'dry-run',day:Q.today()});
  const today=Q.today(), tomorrow=Q.add(today,1);
  // Run after 08:00 local; the scheduler retries later if a provider is temporarily unavailable.
  const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',hour:'2-digit',hourCycle:'h23'}).format(new Date()));
  if(hour<8)return json({ok:true,skipped:'before 8'});
  webpush.setVapidDetails('https://gomesv849-svg.github.io/quintal-do-vitor/',config.vapid_public,config.vapid_private);
  let devices:any[]=[];
  for(let i=0;;i+=500){const {data,error}=await db.from('qv_push_devices').select('*').order('endpoint').range(i,i+499);if(error)return json({error:'devices'},500);devices.push(...data);if(data.length<500)break;}
  const byUser=new Map<string,any[]>();
  for(const uid of new Set(devices.map(d=>d.usuario))){
    let records:any[]=[];
    for(let i=0;;i+=500){const {data,error}=await db.from('registros').select('id,modulo,dados').eq('usuario',uid).in('modulo',['Incubação','Ovos']).order('id').range(i,i+499);if(error)return json({error:'records'},500);records.push(...data);if(data.length<500)break;}
    byUser.set(uid,Q.events(records,today).filter((e:any)=>e.day===today||e.day===tomorrow));
  }
  let sent=0,failed=0;
  for(const d of devices){
    if(!validSubscription(d.subscription,d.endpoint))continue;
    const pending=(byUser.get(d.usuario)||[]).filter(e=>!d.sent?.[e.id+'-'+e.day+'-'+today]);
    if(!pending.length)continue;
    const msg=pending.map(e=>(e.day===today?'Hoje: ':'Amanhã: ')+e.msg);
    const body=msg.slice(0,4).join('\n')+(msg.length>4?'\n+'+(msg.length-4)+' ovoscopias no aplicativo.':'');
    try{
      await webpush.sendNotification(d.subscription,JSON.stringify({title:'Quintal do Vitor · Ovoscopia',body:body.slice(0,550),tag:'qv-ovoscopia-'+today}),{TTL:21600,timeout:10000});
      const history:Record<string,string>={};for(const [k,v] of Object.entries(d.sent||{}))if(typeof v==='string'&&v>=Q.add(today,-35))history[k]=v;
      for(const e of pending)history[e.id+'-'+e.day+'-'+today]=today;
      const {error}=await db.from('qv_push_devices').update({sent:history}).eq('endpoint',d.endpoint).eq('usuario',d.usuario);
      if(error)failed++;else sent++;
    }catch(err:any){if(err.statusCode===404||err.statusCode===410)await db.from('qv_push_devices').delete().eq('endpoint',d.endpoint).eq('usuario',d.usuario);else failed++;}
  }
  return json({ok:true,devices:devices.length,sent,failed});
});
