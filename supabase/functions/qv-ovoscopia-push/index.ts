import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import webpush from 'npm:web-push@3.6.7';
import './calendario-incubacao.js';
const Q = globalThis.QVSchedule;
const db=createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false}});
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
function validSubscription(s, endpoint){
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
  const time=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
  webpush.setVapidDetails('https://gomesv849-svg.github.io/quintal-do-vitor/',config.vapid_public,config.vapid_private);
  let devices=[];
  for(let i=0;;i+=500){const {data,error}=await db.from('qv_push_devices').select('*').order('endpoint').range(i,i+499);if(error)return json({error:'devices'},500);devices.push(...data);if(data.length<500)break;}
  const byUser=new Map();
  const date=(v)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
  const clock=(v,fallback)=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:fallback;
  const recurrence=(d,day)=>{const start=d.Adiado||d.Data;if(!date(start)||day<start)return false;const elapsed=Q.days(start,day);return d.Frequência==='Diária'||(d.Frequência==='Semanal'&&elapsed%7===0)||(d.Frequência==='Mensal'&&start.slice(8)===day.slice(8))||start===day;};
  for(const uid of new Set(devices.map(d=>d.usuario))){
    let records=[];
    for(let i=0;;i+=500){const {data,error}=await db.from('registros').select('id,modulo,dados,criado').eq('usuario',uid).in('modulo',['Incubação','Ovos','Aves','Manejo','Rotina personalizada','Saúde','Vacinação','Estoque','Lembretes','Preferências de avisos']).order('id').range(i,i+499);if(error)return json({error:'records'},500);records.push(...data);if(data.length<500)break;}
    const settings=records.filter(r=>r.modulo==='Preferências de avisos').sort((a,b)=>String(a.criado).localeCompare(String(b.criado))).at(-1)?.dados;
    const cats=Array.isArray(settings?.Categorias)?settings.Categorias:['incubacao'];
    const scheduled=clock(settings?.Horário,'08:00'), events=[];
    const push=(e,category,at=scheduled)=>{if(cats.includes(category)&&time>=at)events.push({...e,category});};
    for(const e of Q.events(records,today).filter((e)=>e.day===today||e.day===tomorrow))push(e,'incubacao');
    if(settings){
      for(const r of Q.sources(records)){const d=r.dados||{},s=Q.schedule(r);if(!s||d.qvEncerrada)continue;
        if(s.stop===today)push({id:r.id+'-stop',day:today,msg:'Verificar suspensão da rolagem — '+Q.title(r)},'incubacao');
        if(s.hatch===today||s.hatch===tomorrow)push({id:r.id+'-hatch',day:s.hatch,msg:'Previsão de nascimento — '+Q.title(r)},'incubacao');
        if(s.hatch<today)push({id:r.id+'-late',day:today,msg:'Verificar eclosão pendente — '+Q.title(r)},'incubacao');
      }
      for(const r of records){const d=r.dados||{};
        if(r.modulo==='Lembretes'&&d.Situação!=='Concluído'&&d['Última conclusão']!==today&&(recurrence(d,today)||((!d.Frequência||d.Frequência==='Única')&&date(d.Adiado||d.Data)&&(d.Adiado||d.Data)<today)))push({id:r.id+'-reminder',day:today,msg:String(d.Título||'Lembrete')},'lembrete',clock(d.Horário,scheduled));
        if(['Saúde','Vacinação'].includes(r.modulo)&&date(d.Retorno)&&d.Retorno<=today)push({id:r.id+'-health',day:today,msg:'Retorno sanitário — '+[d.Produto,d.Ave].filter(Boolean).join(' · ')},'saude');
        if(r.modulo==='Estoque'&&d['Estoque mínimo']!==''&&d['Estoque mínimo']!==undefined&&Number(d.Quantidade)<=Number(d['Estoque mínimo']))push({id:r.id+'-stock',day:today,msg:'Estoque baixo — '+String(d.Produto||'Item')},'estoque');
        if(r.modulo==='Estoque'&&date(d.Validade)&&d.Validade<=today)push({id:r.id+'-expiry',day:today,msg:'Verificar validade — '+String(d.Produto||'Item')},'estoque');
      }
      const species=[...new Set(records.filter(r=>r.modulo==='Aves'&&r.dados.Situação==='Ativa').map(r=>r.dados.Espécie).filter(Boolean))];
      const custom=records.filter(r=>r.modulo==='Rotina personalizada'&&recurrence(r.dados,today));
      const done=new Set(records.filter(r=>r.modulo==='Manejo'&&r.dados.Data===today).map(r=>r.dados.Atividade));
      const tasks=[...new Set([...species.flatMap(s=>['Trocar água','Alimentar','Verificar saúde',...(['Galinha','Faisão','Codorna','Pato'].includes(s)?['Recolher ovos']:[])].map(t=>s+' — '+t)),...custom.map(r=>r.dados.Grupo+' — '+r.dados.Atividade)])].filter(t=>!done.has(t));
      if(tasks.length)push({id:'daily-summary',day:today,msg:tasks.length+' atividade(s) pendente(s) no Meu Dia'},'rotina');
      for(const r of custom){const d=r.dados,t=d.Grupo+' — '+d.Atividade;if(d.Horário&&!done.has(t))push({id:r.id+'-routine',day:today,msg:t},'rotina',clock(d.Horário,scheduled))}
    }
    if(cats.includes('rotina')){
      // Do not send delegated task details to lock screens.
      const {data:delegated,error:delegationError}=await db.from('qv_shared_tasks').select('id,due_on,done').eq('assistant',uid).eq('done',false).lte('due_on',today);
      if(!delegationError&&delegated?.length)push({id:'shared-due-'+delegated.map(r=>r.id).sort().join('-').slice(0,200),day:today,msg:'Você tem atividade compartilhada pendente no Modo ausência'},'rotina');
    }
    byUser.set(uid,events);
  }
  let sent=0,failed=0;
  for(const d of devices){
    if(!validSubscription(d.subscription,d.endpoint))continue;
    const pending=(byUser.get(d.usuario)||[]).filter(e=>!d.sent?.[e.id+'-'+e.day+'-'+today]);
    if(!pending.length)continue;
    const msg=pending.map(e=>(e.day===today?'Hoje: ':'Amanhã: ')+e.msg);
    const body=msg.slice(0,4).join('\n')+(msg.length>4?'\n+'+(msg.length-4)+' avisos no aplicativo.':'');
    try{
      await webpush.sendNotification(d.subscription,JSON.stringify({title:'Quintal do Vitor · Avisos',body:body.slice(0,550),tag:'qv-avisos-'+today}),{TTL:21600,timeout:10000});
      const history={};for(const [k,v] of Object.entries(d.sent||{}))if(typeof v==='string'&&v>=Q.add(today,-35))history[k]=v;
      for(const e of pending)history[e.id+'-'+e.day+'-'+today]=today;
      const {error}=await db.from('qv_push_devices').update({sent:history}).eq('endpoint',d.endpoint).eq('usuario',d.usuario);
      if(error)failed++;else sent++;
    }catch(err){if(err.statusCode===404||err.statusCode===410)await db.from('qv_push_devices').delete().eq('endpoint',d.endpoint).eq('usuario',d.usuario);else failed++;}
  }
  return json({ok:true,devices:devices.length,sent,failed});
});

