/* Quintal: coordinated routines, global discovery and device-local offline inserts.
   Existing records remain canonical. Never infer that a real-world event occurred. */
(function(g){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const label=d=>{const a=[d.Nome,d.Código,d.Raça,d.Espécie].filter(Boolean);return a.join(' · ')||d.Atividade||d.Produto||d.Descrição||d.Lote||d.Ave||d.Título||'Registro'};
const format=d=>validDate(d)?d.split('-').reverse().join('/'):'Sem data';
const number=v=>Number.isFinite(Number(v))?Number(v):0;
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v));return true}catch{return false}};
let scope=null,client=null,flushing=null;
function init(db,userId){client=db;scope=userId?'qv-v6-'+userId:null;}
function cache(rows){if(scope)write(scope+'-records',rows)}
function queue(){return scope?read(scope+'-queue',[]):[]}
function cached(){return scope?read(scope+'-records',null):null}
function merge(rows){const map=new Map(rows.map(r=>[r.id,r]));for(const r of queue())if(!map.has(r.id))map.set(r.id,r);for(const r of editQueue())if(map.has(r.id)&&!r.blocked)map.set(r.id,{...map.get(r.id),dados:r.dados});return [...map.values()]}
function editQueue(){return scope?read(scope+'-edits',[]):[]}
function pending(){return queue().length+editQueue().length}
function accountKey(){return scope}
const critical=new Set(['Incubação','Ovos','Berçário','Nascimento','Mortalidade','Ovoscopia','Berçário manejo','Manejo','Preferências de avisos']);
async function edit(row,dados){
 if(!scope||!client||!row||critical.has(row.modulo))throw Error('Esta alteração exige conexão e o fluxo original.');
 const entries=queue(),idx=entries.findIndex(r=>r.id===row.id);
 if(idx>=0){entries[idx]={...entries[idx],dados};if(!write(scope+'-queue',entries))throw Error('Sem espaço neste dispositivo.')}
 else {const edits=editQueue(),previous=edits.find(r=>r.id===row.id);if(previous?.blocked)throw Error('Resolva o conflito de sincronização antes de editar.');const next={id:row.id,modulo:row.modulo,base:previous?.base||row.dados,dados};if(!write(scope+'-edits',[...edits.filter(r=>r.id!==row.id),next]))throw Error('Sem espaço neste dispositivo.')}
 await flush();
}
function syncView(c,go,reload){
 const list=editQueue(),newRows=queue();
 c.innerHTML='<h2>Sincronização</h2><p>'+pending()+' alteração(ões) local(is). Os seus dados ficam neste dispositivo até a confirmação do servidor.</p><button id="retrySync">Tentar sincronizar</button><button id="exportPending">Exportar pendências</button>'+list.map(r=>'<section class="complete-card"><b>'+esc(r.modulo)+'</b><p>'+(r.blocked?'Conflito com a versão do servidor.':'Aguardando conexão')+'</p>'+(r.blocked?'<button data-server="'+esc(r.id)+'">Usar versão do servidor</button>':'')+'</section>').join('');
 c.querySelector('#retrySync').onclick=async()=>{await flush();reload()};
 c.querySelector('#exportPending').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({newRows,edits:list},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='quintal-pendencias.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
 c.querySelectorAll('[data-server]').forEach(b=>b.onclick=async()=>{if(!navigator.onLine)return alert('Conecte à internet.');if(!confirm('Descartar esta edição local e manter o registro no servidor?'))return;const z=await client.from('registros').select('id,dados').eq('id',b.dataset.server).maybeSingle();if(z.error)return alert('Não foi possível consultar o servidor.');write(scope+'-edits',editQueue().filter(r=>r.id!==b.dataset.server));reload()});
}
function clear(){if(scope){localStorage.removeItem(scope+'-records');localStorage.removeItem(scope+'-queue');localStorage.removeItem(scope+'-edits')}scope=null;client=null;}
async function stableId(key){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(scope+'|'+key));const b=new Uint8Array(digest).slice(0,16);b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const s=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join('-')}
async function flush(){
 if(!client||!scope||!navigator.onLine)return; if(flushing)return flushing;
 const activeScope=scope,activeClient=client;
 flushing=(async()=>{const entries=queue();for(const r of entries){
   if(scope!==activeScope)break;
   try{const {error}=await activeClient.from('registros').upsert({id:r.id,modulo:r.modulo,dados:r.dados,criado:r.criado},{onConflict:'id',ignoreDuplicates:true});if(error)break;
   const rest=read(activeScope+'-queue',[]).filter(x=>x.id!==r.id);if(!write(activeScope+'-queue',rest))break;
   }catch{break}
 }
 for(const r of editQueue()){if(scope!==activeScope)break;if(r.blocked)continue;
 try{const {data,error}=await activeClient.rpc('qv_edit_record_if_unchanged',{p_id:r.id,p_expected:r.base,p_dados:r.dados});if(error)break;
 const rest=read(activeScope+'-edits',[]);const next=rest.find(v=>v.id===r.id);
 if(!next)continue;
 if(data===true){if(JSON.stringify(next.dados)===JSON.stringify(r.dados))write(activeScope+'-edits',rest.filter(x=>x.id!==r.id));else write(activeScope+'-edits',rest.map(x=>x.id===r.id?{...x,base:r.dados}:x));}
 else write(activeScope+'-edits',rest.map(x=>x.id===r.id?{...x,blocked:true}:x));
 }catch{break}
 }
 } )().finally(()=>{flushing=null});return flushing;
}
async function add(records,{daily=false}={}){
 if(!scope||!client)throw Error('Sessão não disponível. Entre na sua conta.');
 const out=[];for(const r of records){
  const id=r.id||(daily?await stableId('manejo|'+r.dados.Data+'|'+r.dados.Atividade):crypto.randomUUID());
  out.push({...r,id,criado:new Date().toISOString()});
 }
 // Save before attempting transport; reuse the id across reconnects. Never queue edits/deletes.
 const before=queue(),byId=new Map(before.map(r=>[r.id,r]));for(const r of out)byId.set(r.id,r);
 if(!write(scope+'-queue',[...byId.values()]))throw Error('Não há espaço no dispositivo para guardar o registro.');
 const saved=merge(cached()||[]);cache(saved);
 await flush();return {records:out,pending:pending()};
}
function preference(){return scope?read(scope+'-preferences',{time:'08:00',categories:['rotina','incubacao','saude','estoque','lembrete'],favorites:[]}):{time:'08:00',categories:[],favorites:[]}}
function applyServerPrefs(rows){const r=rows.filter(x=>x.modulo==='Preferências de avisos').at(-1);if(r&&scope){const d=r.dados||{};write(scope+'-preferences',{...preference(),time:d.Horário||'08:00',categories:Array.isArray(d.Categorias)?d.Categorias:[],server:true})}}
async function saveNoticePreferences(time,categories){
 if(!scope||!client||!navigator.onLine)throw Error('Conecte-se à internet para sincronizar as preferências de avisos.');
 const id=await stableId('preferencias-avisos');const {error}=await client.from('registros').upsert({id,modulo:'Preferências de avisos',dados:{Horário:time,Categorias:categories}},{onConflict:'id'});if(error)throw Error(error.message);setPreference({time,categories,server:true});
}
function setPreference(v){if(scope&&!write(scope+'-preferences',{...preference(),...v}))throw Error('Não foi possível salvar a preferência.')}
function tasks(rows,today){
 const species=[...new Set(rows.filter(x=>x.modulo==='Aves'&&x.dados.Situação==='Ativa').map(x=>x.dados.Espécie).filter(Boolean))];
 const custom=rows.filter(r=>r.modulo==='Rotina personalizada'&&recurs(r.dados,today));
 const list=[...new Set([...species.flatMap(s=>['Trocar água','Alimentar','Verificar saúde',...(['Galinha','Faisão','Codorna','Pato'].includes(s)?['Recolher ovos']:[])].map(t=>s+' — '+t)),...custom.map(x=>x.dados.Grupo+' — '+x.dados.Atividade)])];
 const done=new Set(rows.filter(x=>x.modulo==='Manejo'&&x.dados.Data===today).map(x=>x.dados.Atividade));
 return {list,done,custom,pending:list.filter(t=>!done.has(t)),species};
}
function recurs(d,day){
 const start=d.Data;if(!validDate(start)||day<start)return false;
 if(d.Frequência==='Diária')return true;
 const elapsed=QVSchedule.days(start,day);
 if(d.Frequência==='Semanal')return elapsed%7===0;
 if(d.Frequência==='Mensal')return day.slice(8)===start.slice(8);
 return start===day;
}
function reminderEvents(rows,today,days=7){
 const out=[];
 for(const row of rows.filter(r=>r.modulo==='Lembretes')){
   const d=row.dados;if(d.Situação==='Concluído')continue;
   const date=d.Adiado||d.Data;const recur={...d,Data:date};
   if(validDate(date)&&date<today&&(!d.Frequência||d.Frequência==='Única')&&d['Última conclusão']!==date)out.push({day:date,msg:d.Título||'Lembrete',time:d.Horário,category:'lembrete',reminderId:row.id});
   for(let i=0;i<=days;i++){const day=QVSchedule.add(today,i);if(recurs(recur,day)&&d['Última conclusão']!==day)out.push({day,msg:d.Título||'Lembrete',time:d.Horário,category:'lembrete',reminderId:row.id})}
 }
 return out;
}
function attention(rows,today,base=[]){
 const alerts=[...base.filter(a=>!/^Previsão de nascimento|^Verificar suspensão da rolagem/.test(a.msg)).map(a=>({...a,category:a.sourceId?'incubacao':/comprar|estoque|validade/i.test(a.msg)?'estoque':/sanit|vacina/i.test(a.msg)?'saude':'incubacao'})),...reminderEvents(rows,today)];
 for(const r of QVSchedule.sources(rows)){const s=QVSchedule.schedule(r);if(!s||r.dados.qvEncerrada)continue;
  if(s.hatch<today)alerts.push({day:s.hatch,msg:'Verificar eclosão prevista — '+QVSchedule.title(r),category:'incubacao',sourceId:r.id});
  else if(s.hatch<=QVSchedule.add(today,7))alerts.push({day:s.hatch,msg:'Previsão de nascimento — '+QVSchedule.title(r),category:'incubacao',sourceId:r.id});if(s.stop>=today&&s.stop<=QVSchedule.add(today,7))alerts.push({day:s.stop,msg:'Verificar suspensão da rolagem — '+QVSchedule.title(r),category:'incubacao',sourceId:r.id});
 }
 const seen=new Set();return alerts.filter(a=>{const k=a.day+'|'+a.msg;if(seen.has(k))return false;seen.add(k);return true}).sort((a,b)=>a.day.localeCompare(b.day)||String(a.time||'').localeCompare(String(b.time||'')));
}
function timeline(rows){
 const out=[],sources=new Set(QVSchedule.sources(rows).map(r=>r.id));
 for(const r of rows){const d=r.dados||{},date=d.Data||d.Chegada||d.Nascimento||r.criado?.slice(0,10),base={id:r.id,mod:r.modulo,day:date};
  if(['Aves','Ovos','Compra de alimentos','Nascimento','Saúde','Vacinação','Diário','Álbum','Crescimento','Mortalidade','Alimentação','Manejo','Quarentena','Ficha veterinária'].includes(r.modulo)&&validDate(date))out.push({...base,title:r.modulo==='Aves'?'Novo animal: '+label(d):r.modulo==='Manejo'?d.Atividade+' concluído':r.modulo+' · '+label(d),photo:d['Foto URL']});
  if(r.modulo==='Berçário'&&d.Origem==='Compra'&&validDate(d.Data))out.push({...base,title:'Chegada de filhotes · '+label(d),day:d.Data});
  if(sources.has(r.id)&&(r.modulo==='Incubação'||r.modulo==='Ovos')){
   const o=d.qvResultado;if(o&&validDate(o.nascimento)&&number(o.vivos)+number(o.pos)>0)out.push({...base,day:o.nascimento,title:(number(o.vivos)+number(o.pos))+' nascimento(s) · '+QVSchedule.title(r)});
  }
  if(Array.isArray(d.qvBerEventos))for(const event of d.qvBerEventos)if(validDate(event.data))out.push({...base,day:event.data,title:(event.tipo==='obito'?'Óbito':event.tipo==='transferencia'?'Transferência':'Manejo')+' · '+label(d)});
 }
 return out.sort((a,b)=>b.day.localeCompare(a.day));
}
function search(rows,q,modules){
 const tokens=norm(q).trim().split(/\s+/).filter(Boolean);
 if(!tokens.length)return [];
 const results=[];
 for(const m of modules)if(tokens.every(t=>norm(m).includes(t)))results.push({type:'tool',title:m,mod:m});
 const commands=[['Registrar nascimento','Incubação'],['Registrar alimentação','Fornecimento'],['Comprar filhotes','Berçário'],['Cadastrar animal','Aves'],['Registrar ovos','Ovos'],['Concluir atividades','Manejo diário'],['Criar lembrete','Lembretes']];
 for(const [title,mod] of commands)if(tokens.every(t=>norm(title).includes(t)))results.push({type:'action',title,mod});
 for(const r of rows){if(r.modulo==='Preferências de avisos')continue;const d=r.dados||{},fields=Object.entries(d).filter(([k,v])=>!k.startsWith('qv')&&!/foto/i.test(k)&&typeof v!=='object').map(([k,v])=>k+' '+v).join(' ');if(tokens.every(t=>norm(r.modulo+' '+fields).includes(t)))results.push({type:'record',title:label(d),mod:r.modulo,id:r.id,detail:d.Data||d.Chegada||d.Nascimento||''})}
 return results.slice(0,50);
}
const tools=()=>[...new Set(['Aves','Manejo diário','Incubação','Berçário','Gestão','Lembretes','Linha do tempo','Central de atenção','Pesquisa','Desempenho',...QVModern.sections.flatMap(s=>s[1])])];
const icon=m=>QVModern.icon(m),svg=m=>QVModern.svg(m);
function answer(rows,q){const text=norm(q),today=QVSchedule.today();
 if(/quant|total|numero/.test(text)&&/pintinho|filhote|bercario/.test(text))return QVBercario.stats(QVBercario.groups(rows)).alive+' filhotes vivos no berçário.';
 if(/quant|total|numero/.test(text)&&/animai|plantel/.test(text))return rows.filter(r=>r.modulo==='Aves'&&r.dados.Situação==='Ativa').length+' animais ativos no plantel.';
 if(/proxim|quando/.test(text)&&/nasc|eclos/.test(text)){const list=QVSchedule.sources(rows).filter(r=>!r.dados.qvEncerrada).map(r=>({r,s:QVSchedule.schedule(r)})).filter(x=>x.s&&x.s.hatch>=today).sort((a,b)=>a.s.hatch.localeCompare(b.s.hatch));return list.length?'Próxima eclosão prevista: '+format(list[0].s.hatch)+' · '+QVSchedule.title(list[0].r):'Nenhuma previsão futura registrada.'}
 if(/gast|despes/.test(text)&&/mes|mensal/.test(text)){const total=rows.filter(r=>String(r.dados.Data||'').startsWith(today.slice(0,7))&&(r.modulo==='Compra de alimentos'||(r.modulo==='Financeiro'&&r.dados.Tipo==='Despesa')||(r.modulo==='Berçário'&&r.dados.Origem==='Compra'&&r.dados.qvFinanceAuto===true))).reduce((sum,r)=>sum+number(r.dados.Valor),0);return 'Despesas registradas neste mês: '+total.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});}
 if(/vacina/.test(text)&&/penden|atras/.test(text)){const due=rows.filter(r=>r.modulo==='Vacinação'&&validDate(r.dados.Retorno)&&r.dados.Retorno<=today);return due.length?due.length+' retorno(s) de vacinação com data prevista até hoje.':'Nenhum retorno de vacinação vencido registrado.'}
 return '';
}
function searchView(c,rows,go,openRecord,reload){
 c.innerHTML='<div class="next-page"><h2>Pesquisa</h2><label class="next-search">'+svg('search')+'<input id="nextQuery" type="search" placeholder="Animal, atividade ou registro" aria-label="Pesquisar no quintal" autocomplete="off"></label><div id="nextResults"></div></div>';
 const field=c.querySelector('#nextQuery'),results=c.querySelector('#nextResults');const Speech=g.SpeechRecognition||g.webkitSpeechRecognition;if(Speech){const mic=document.createElement('button');mic.type='button';mic.className='next-secondary';mic.textContent='Falar pesquisa';mic.onclick=()=>{try{const r=new Speech();r.lang='pt-BR';r.onresult=e=>{field.value=e.results[0][0].transcript;render()};r.onerror=()=>alert('Não foi possível usar o microfone. Digite ou use o ditado do teclado.');r.start()}catch{alert('Use o ditado do teclado para falar sua pesquisa.')}};field.closest('label').after(mic)}
 function render(){const q=field.value;let found=search(rows,q,tools());const reply=q.trim()?answer(rows,q):'';results.innerHTML=q.trim()?found.map((r,i)=>'<button class="next-list" data-result="'+i+'">'+icon(r.mod)+'<span><b>'+esc(r.title)+'</b><small>'+esc(r.type==='tool'?'Ferramenta':r.type==='action'?'Ação rápida':r.mod+(r.detail?' · '+format(r.detail):''))+'</small></span>'+svg('chevron')+'</button>').join('')||(reply?'':'<p>Nenhum resultado encontrado.</p>'):'<h3>Acessos rápidos</h3>'+['Manejo diário','Incubação','Berçário','Lembretes','Linha do tempo'].map(m=>'<button class="next-list" data-tool="'+esc(m)+'">'+icon(m)+'<span>'+esc(m)+'</span>'+svg('chevron')+'</button>').join('');
 if(reply){const p=document.createElement('section');p.innerHTML='<b>Resumo dos seus registros</b><p>'+esc(reply)+'</p>';results.prepend(p)}
 if(/alimentei|dei comida|coloquei comida/.test(norm(q))&&reload){const b=document.createElement('button');b.textContent='Confirmar alimentação dos grupos';b.onclick=()=>quickRoutine(c,rows,go,reload);results.prepend(b)}
 results.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>go(b.dataset.tool));results.querySelectorAll('[data-result]').forEach(b=>b.onclick=()=>{let r=found[Number(b.dataset.result)];if(r.type==='record'&&openRecord)openRecord(r);else{go(r.mod);if(r.type==='action'&&['Fornecimento','Ovos','Berçário','Aves'].includes(r.mod))requestAnimationFrame(()=>document.querySelector('#entry,[data-new],#addAnimal')?.scrollIntoView({block:'center'}))}})}
 field.oninput=render;render();field.focus();
}
function listTimeline(c,rows,go,openRecord){
 const events=timeline(rows);c.innerHTML='<div class="next-page"><h2>Linha do tempo</h2><button class="next-primary" data-go="Diário">+ Adicionar ao diário</button><label class="next-search">'+svg('search')+'<input type="search" placeholder="Pesquisar acontecimentos" aria-label="Pesquisar acontecimentos"></label><div id="history"></div></div>';
 const draw=()=>{const q=norm(c.querySelector('input').value),list=events.filter(e=>norm(e.title+' '+e.mod).includes(q));c.querySelector('#history').innerHTML=list.map((e,i)=>'<button class="next-list" data-event="'+i+'">'+icon(e.mod)+'<span><b>'+esc(e.title)+'</b><small>'+format(e.day)+'</small></span>'+(/^(https:\/\/|data:image\/jpeg;base64,)/.test(e.photo||'')?'<img class="next-thumb" src="'+esc(e.photo)+'" alt="">':svg('chevron'))+'</button>').join('')||'<p>Nenhum acontecimento encontrado.</p>';c.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>{const e=list[Number(b.dataset.event)];openRecord?openRecord({id:e.id,mod:e.mod}):go(e.mod)})};c.querySelector('input').oninput=draw;c.querySelector('[data-go]').onclick=()=>go('Diário');draw();
}
function reminderView(c,rows,db,reload){
 const list=rows.filter(r=>r.modulo==='Lembretes').sort((a,b)=>String(a.dados.Data).localeCompare(String(b.dados.Data)));
 c.innerHTML='<div class="next-page"><h2>Lembretes</h2><section><h3>Novo lembrete</h3><form id="reminderForm"><label>Título<input name="Título" required placeholder="Ex.: Verificar ração"></label><label>Data<input name="Data" type="date" required value="'+QVSchedule.today()+'"></label><label>Horário<input name="Horário" type="time" value="'+esc(preference().time)+'"></label><label>Repetição<select name="Frequência"><option>Única</option><option>Diária</option><option>Semanal</option><option>Mensal</option></select></label><button>Salvar lembrete</button></form></section><h3>Meus lembretes</h3>'+list.map(r=>'<article><b>'+esc(r.dados.Título)+'</b><p>'+format(r.dados.Adiado||r.dados.Data)+' · '+esc(r.dados.Horário||'Sem horário')+' · '+esc(r.dados.Frequência||'Única')+'</p><small>'+esc(r.dados.Situação||'Ativo')+'</small>'+ (r.dados.Situação==='Concluído'?'':'<div class="next-row"><button data-complete="'+esc(r.id)+'">Concluir hoje</button><button class="next-secondary" data-postpone="'+esc(r.id)+'">Adiar para amanhã</button></div>')+'</article>').join('')+'</div>';
 c.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{await add([{modulo:'Lembretes',dados:{...Object.fromEntries(new FormData(e.target)),Situação:'Ativo'}}]);await reload()}catch(err){alert(err.message);b.disabled=false}};
 async function change(id,kind){let row=list.find(r=>r.id===id);if(!row||!navigator.onLine){alert('Conecte-se à internet para alterar o lembrete.');return}let d={...row.dados};if(kind==='complete'){d['Última conclusão']=QVSchedule.today();delete d.Adiado;if(d.Frequência==='Única'||!d.Frequência)d.Situação='Concluído'}else{d.Adiado=QVSchedule.add(QVSchedule.today(),1);delete d['Última conclusão']}const {error}=await db.from('registros').update({dados:d}).eq('id',id);if(error)alert(error.message);else reload()}
 c.querySelectorAll('[data-complete]').forEach(b=>b.onclick=()=>change(b.dataset.complete,'complete'));c.querySelectorAll('[data-postpone]').forEach(b=>b.onclick=()=>change(b.dataset.postpone,'postpone'));
}
function settings(c,db){
 const p=preference(),cats=[['rotina','Manejo e rotina'],['incubacao','Incubação e eclosão'],['saude','Saúde e vacinação'],['estoque','Estoque e compras'],['lembrete','Lembretes personalizados']];
 c.innerHTML='<div class="next-page"><h2>Notificações</h2><section><form><label>Horário preferido do resumo<input type="time" name="time" value="'+esc(p.time)+'" required></label><h3>O que deseja receber?</h3>'+cats.map(([k,t])=>'<label class="next-check"><input type="checkbox" name="category" value="'+k+'" '+(p.categories.includes(k)?'checked':'')+'>'+t+'</label>').join('')+'<button>Salvar preferências</button><small id="prefStatus" aria-live="polite"></small></form><p>As preferências de horário e categoria são compartilhadas com a sua conta. Ative as notificações no dispositivo abaixo para receber os avisos mesmo com o app fechado. O envio é periódico e pode sofrer atrasos pelo navegador ou pelo sistema.</p></section><div id="pushSettings"></div></div>';
 c.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),b=e.target.querySelector('button');b.disabled=true;try{await saveNoticePreferences(f.get('time'),f.getAll('category'));c.querySelector('#prefStatus').textContent='Preferências sincronizadas com sua conta.'}catch(err){c.querySelector('#prefStatus').textContent=err.message}finally{b.disabled=false}};QVPush.add(c.querySelector('#pushSettings'),db);
}
function notificationTick(rows,base){if(!scope||preference().server||!('Notification'in g)||Notification.permission!=='granted')return;const t=QVSchedule.today(),time=new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),p=preference(),items=attention(rows,t,base);if(p.categories.includes('rotina')&&time>=p.time&&tasks(rows,t).pending.length)items.push({day:t,msg:tasks(rows,t).pending.length+' atividades pendentes hoje',category:'rotina',time:p.time});
 for(const a of items.filter(x=>x.day<=t&&p.categories.includes(x.category)&&time>=(x.time||p.time))){const key=scope+'-notify-'+t+'-'+a.msg;if(!read(key,false)){try{new Notification('Quintal do Vitor',{body:a.msg});write(key,true)}catch{}}}
}
function attentionView(c,rows,getAlerts,go){const today=QVSchedule.today(),list=attention(rows,today,getAlerts());c.innerHTML='<div class="next-page"><h2>Central de atenção</h2><p>'+list.filter(a=>a.day<=today).length+' para verificar agora</p>'+list.map(a=>'<button class="next-list" data-go="'+(a.category==='lembrete'?'Lembretes':a.sourceId?'Incubação':'Calendário')+'">'+icon(a.category==='lembrete'?'Lembretes':'Calendário')+'<span><b>'+esc(a.msg)+'</b><small>'+esc(a.day<today?'Pendente · ':a.day===today?'Hoje · ':'Previsto · ')+format(a.day)+(a.time?' · '+esc(a.time):'')+'</small></span>'+svg('chevron')+'</button>').join('')+(list.length?'':'<p>Tudo em dia!</p>')+'<button class="next-secondary" data-go="Configurações de avisos">Configurar notificações</button></div>';c.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go))}
function dashboard(c,rows,go,eggTotal,getAlerts,db,reload){
 const today=QVSchedule.today(),state=tasks(rows,today),alerts=attention(rows,today,getAlerts()),now=alerts.filter(a=>a.day<=today),inc=QVIncubacao.overviewStats(rows),nur=QVBercario.stats(QVBercario.groups(rows)),recent=timeline(rows).filter(e=>e.mod!=='Manejo').slice(0,3),p=preference(),fav=p.favorites||[],pct=state.list.length?Math.round(100*(state.list.length-state.pending.length)/state.list.length):0;
 const next=alerts[0],dateLabel=new Date(today+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
 const stats=[['Aves','Animais',rows.filter(r=>r.modulo==='Aves'&&r.dados.Situação==='Ativa').length],['Incubação','Incubando',inc.incubating],['Berçário','Filhotes',nur.alive]];
 c.className='modern-content next-home';c.innerHTML='<div class="next-greeting"><div><small>'+esc(dateLabel)+'</small><h2>Olá, Vitor.</h2></div><button class="next-icon-btn" data-go="Central de atenção" aria-label="Central de atenção">'+svg('bell')+(now.length?'<i>'+now.length+'</i>':'')+'</button></div><button class="next-search home-search" data-go="Pesquisa">'+svg('search')+'<span>Buscar no quintal</span>'+svg('chevron')+'</button>'+
 (pending()?'<div class="next-offline" role="status">'+pending()+' registro(s) aguardando sincronização <button data-go="Sincronização" type="button">Ver pendências</button></div>':!navigator.onLine?'<div class="next-offline">Modo offline · registros salvos neste dispositivo</div>':'')+
 '<button class="complete-assistant-home" data-go="Assistente"><span>'+svg('search')+'</span><div><b>Pergunte ao Quintal</b><small>Consulte seus registros ou registre uma atividade por voz</small></div>'+svg('chevron')+'</button><section class="next-day"><div class="next-day-head"><div><small>Meu dia</small><strong>'+state.pending.length+' '+(state.pending.length===1?'atividade pendente':'atividades pendentes')+'</strong></div><span class="next-ring" style="--p:'+pct+'%"><b>'+pct+'%</b></span></div><div class="next-day-actions"><button data-go="Manejo diário">Ver meu dia '+svg('arrow')+'</button><button id="quickRoutine" '+(!state.pending.length?'disabled':'')+'>Concluir atividade</button></div></section>'+
 '<div class="next-heading"><h3>Seu quintal</h3><button data-go="Desempenho">Ver resumo '+svg('chevron')+'</button></div><div class="next-stats">'+stats.map(([m,t,v])=>'<button data-go="'+m+'">'+icon(m)+'<b>'+esc(v)+'</b><small>'+t+'</small></button>').join('')+'</div>'+
 '<div class="next-heading"><h3>Precisa de atenção</h3><button data-go="Central de atenção">Ver tudo '+svg('chevron')+'</button></div>'+(next?'<button class="next-attention" data-go="Central de atenção"><span>'+svg('clock')+'</span><div><b>'+esc(next.msg)+'</b><small>'+esc(next.day<today?'Pendente':next.day===today?'Hoje':format(next.day))+(now.length>1?' · '+now.length+' avisos para conferir':'')+'</small></div>'+svg('chevron')+'</button>':'<div class="next-attention"><span>'+svg('check')+'</span><div><b>Tudo em dia</b><small>Nenhum aviso pendente.</small></div></div>')+
 '<div class="next-heading"><h3>Acessos rápidos</h3><button id="manageFavorites">Personalizar '+svg('chevron')+'</button></div><div class="next-quick">'+(fav.length?fav:['Ovos','Berçário','Fornecimento','Lembretes']).slice(0,4).map(m=>'<button data-go="'+esc(m)+'">'+icon(m)+'<small>'+esc(m==='Fornecimento'?'Alimentação':m==='Berçário'?'Filhotes':m)+'</small></button>').join('')+'</div>'+
 '<div class="next-heading"><h3>Últimos acontecimentos</h3><button data-go="Linha do tempo">Diário '+svg('chevron')+'</button></div><div class="next-history">'+(recent.length?recent.map(e=>'<button class="next-list" data-go="'+esc(e.mod)+'">'+icon(e.mod)+'<span><b>'+esc(e.title)+'</b><small>'+format(e.day)+'</small></span>'+svg('chevron')+'</button>').join(''):'<p>Os acontecimentos registrados aparecerão aqui.</p>')+'</div>'+
 '<div class="next-heading"><h3>Explore seu quintal</h3></div><div class="complete-explore">'+[['Rastreabilidade','egg','Do ovo ao animal'],['Galeria','image','Memórias'],['Retrospectiva','chart','Seu mês'],['Modo ausência','users','Cuidar à distância']].map(([m,ic,t])=>'<button data-go="'+m+'">'+svg(ic)+'<b>'+t+'</b>'+svg('chevron')+'</button>').join('')+'</div><button class="next-settings" data-go="Configurações de avisos">'+svg('bell')+' Configurar lembretes e notificações '+svg('chevron')+'</button>';
 c.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));c.querySelector('#syncNow')?.addEventListener('click',async()=>{if(!navigator.onLine)return alert('Você está sem internet. Os registros continuam salvos neste dispositivo.');await flush();if(pending())alert('Alguns registros ainda não sincronizaram. Eles foram mantidos no dispositivo.');reload()});c.querySelector('#quickRoutine').onclick=()=>quickRoutine(c,rows,go,reload);c.querySelector('#manageFavorites').onclick=()=>favoritesDialog(c,reload);
}
function dialog(c,title,body){const d=document.createElement('dialog');d.className='next-dialog';d.innerHTML='<div class="next-heading"><h3>'+title+'</h3><button type="button" data-close aria-label="Fechar">'+svg('close')+'</button></div>'+body;c.append(d);d.querySelector('[data-close]').onclick=()=>d.close();d.addEventListener('close',()=>d.remove());d.showModal();return d}
function favoritesDialog(c,reload){const selected=preference().favorites||[],list=['Ovos','Berçário','Fornecimento','Manejo diário','Lembretes','Incubação','Calendário','Álbum','Financeiro','Linha do tempo','Central de atenção','Aves'];const d=dialog(c,'Seus atalhos','<p>Escolha até quatro.</p><form>'+list.map(m=>'<label class="next-check"><input name="fav" type="checkbox" value="'+esc(m)+'" '+(selected.includes(m)?'checked':'')+'>'+esc(m)+'</label>').join('')+'<button>Salvar atalhos</button></form>');d.querySelector('form').onsubmit=e=>{e.preventDefault();const a=new FormData(e.target).getAll('fav');if(a.length>4)return alert('Escolha até quatro atalhos.');setPreference({favorites:a});d.close();reload()}}
function quickRoutine(c,rows,go,reload,requested){const today=QVSchedule.today(),s=tasks(rows,today),actions=['Alimentar','Trocar água','Verificar saúde','Recolher ovos'],d=dialog(c,'Concluir em grupo','<form><label>Atividade<select name="task">'+actions.map(a=>'<option>'+a+'</option>').join('')+'</select></label><div id="nextGroups"></div><button>Confirmar conclusão</button><button type="button" class="next-secondary" id="fullDaily">Ver todas as atividades</button></form>');const form=d.querySelector('form'),display=()=>{const task=form.elements.task.value,items=s.pending.filter(t=>t.endsWith(' — '+task));d.querySelector('#nextGroups').innerHTML=items.length?'<label class="next-check"><input type="checkbox" id="allGroups" checked>Todos os grupos pendentes</label>'+items.map(t=>'<label class="next-check"><input type="checkbox" name="groups" value="'+esc(t)+'" checked>'+esc(t.split(' — ')[0])+'</label>').join(''):'<p>Nenhum grupo pendente para esta atividade.</p>';const all=d.querySelector('#allGroups');if(all)all.onchange=()=>d.querySelectorAll('[name=groups]').forEach(x=>x.checked=all.checked)};if(actions.includes(requested))form.elements.task.value=requested;form.elements.task.onchange=display;display();d.querySelector('#fullDaily').onclick=()=>{d.close();go('Manejo diário')};form.onsubmit=async e=>{e.preventDefault();const values=new FormData(form).getAll('groups');if(!values.length)return alert('Selecione ao menos um grupo.');const b=form.querySelector('button');b.disabled=true;try{await add(values.map(t=>({modulo:'Manejo',dados:{Data:today,Atividade:t}})),{daily:true});d.close();reload()}catch(err){alert(err.message);b.disabled=false}}}
function showQR(c,row){
 const link=new URL(location.pathname,location.origin);link.hash='animal-'+String(row.id);
 const d=dialog(c,'QR Code da ficha','<p>Escaneie para abrir a ficha do animal. É necessário entrar na conta autorizada.</p><div class="next-qr"><canvas width="260" height="260" aria-label="QR Code da ficha"></canvas></div><button id="copyAnimalLink" type="button">Copiar link da ficha</button>');
 const canvas=d.querySelector('canvas'),ctx=canvas.getContext('2d');try{const qr=new QVQR(-1,1);qr.addData(link.href);qr.make();const n=qr.getModuleCount(),scale=Math.floor(260/(n+8)),size=(n+8)*scale;canvas.width=canvas.height=size;ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);ctx.fillStyle='#14271b';for(let r=0;r<n;r++)for(let col=0;col<n;col++)if(qr.isDark(r,col))ctx.fillRect((col+4)*scale,(r+4)*scale,scale,scale)}catch(e){canvas.hidden=true;}
 d.querySelector('#copyAnimalLink').onclick=async()=>{try{await navigator.clipboard.writeText(link.href);d.querySelector('#copyAnimalLink').textContent='Link copiado'}catch{alert(link.href)}};
}
function performance(c,rows,go,eggTotal,getAlerts,db,reload,showAlerts){QVModern.dashboard(c,rows,go,eggTotal,getAlerts,db,reload,showAlerts);c.classList.add('next-performance');const g=c.querySelector('.dashboard-greeting');if(g)g.innerHTML='<div><h2>Desempenho</h2></div>';for(const el of [c.querySelector('.today-card'),c.querySelector('.modern-shortcuts')])if(el)el.hidden=true;for(const head of c.querySelectorAll('.modern-section-head'))if(head.textContent==='Registrar')head.hidden=true}
g.QVNext={edit,accountKey,syncView,showQR,answer,init,applyServerPrefs,cache,cached,queue,merge,flush,add,pending,clear,preference,setPreference,tasks,recurs,reminderEvents,attention,timeline,search,searchView,listTimeline,reminderView,settings,attentionView,dashboard,quickRoutine,performance,notificationTick};
})(globalThis);
