(function(g){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>Number.isSafeInteger(Number(v))&&Number(v)>0?Number(v):0;
const today=()=>QVSchedule.today();
const fmt=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')?s.split('-').reverse().join('/'):'Não informada';
const age=s=>{const d=QVSchedule.days(s,today());return Number.isInteger(d)&&d>=0?(d===0?'Hoje':d+' '+(d===1?'dia':'dias')):'Idade não informada'};
const species=['Galinha','Faisão','Codorna','Pato','Pato-mudo','Ganso','Pavão','Peru','Angola','Outra'];
function groups(rows){
 const hatched=QVSchedule.sources(rows).filter(r=>num(r.dados?.qvResultado?.vivos)+num(r.dados?.qvResultado?.pos)>0).map(r=>{
  const d=r.dados,o=d.qvResultado,t=num(d.qvTransferidos);return {r,kind:'hatch',origin:d.Método==='Natural'||String(d['Destino do ovo']||'').includes('ninho')?'Choco natural':'Chocadeira',name:d['Raça']||d.Espécie||'Filhotes',lot:d.Código||d.Lote||'',date:o.nascimento||'',alive:Math.max(0,num(o.vivos)-t),dead:num(o.pos),total:num(o.vivos)+num(o.pos),transferred:t,deathDate:o.obito||''};
 });
 const manual=rows.filter(r=>r.modulo==='Berçário').map(r=>{
  const d=r.dados,t=num(d.qvTransferidos),dead=num(d.qvObitos);return {r,kind:'manual',origin:d.Origem||'Cadastro anterior',name:d['Raça']||d.Espécie||'Filhotes',lot:d.Lote||'',date:d.Nascimento||'',entry:d.Data||'',alive:Math.max(0,num(d.Vivos)-t),dead,total:num(d.Vivos)+dead,transferred:t};
 });
 return [...hatched,...manual].sort((a,b)=>String(b.date||b.entry||'').localeCompare(String(a.date||a.entry||'')));
}
function stats(items){return items.reduce((a,x)=>({alive:a.alive+x.alive,born:a.born+(x.kind==='hatch'?x.total:0),bought:a.bought+(x.origin==='Compra'?x.total:0),dead:a.dead+x.dead}),{alive:0,born:0,bought:0,dead:0})}
function deathEvents(items){return items.flatMap(x=>{
 const events=(x.r.dados.qvBerEventos||[]).filter(e=>e.tipo==='obito').map(e=>({...e,name:x.name,lot:x.lot,origin:x.origin}));
 const prior=Math.max(0,x.dead-events.reduce((n,e)=>n+num(e.quantidade),0));
 if(prior)events.push({name:x.name,lot:x.lot,origin:x.origin,quantidade:prior,data:x.deathDate||'',nota:'Óbito já registrado na origem'});
 return events;
})}
function births(c,rows,go){
 const groupsBorn=groups(rows).filter(x=>x.kind==='hatch'),old=rows.filter(r=>r.modulo==='Nascimento');
 c.innerHTML='<h2>Nascimentos</h2><section><h3>Registre pela incubação</h3><p>Ao salvar o resultado do lote, os filhotes aparecem automaticamente no berçário.</p><button data-inc>Registrar resultado da incubação</button> <button data-ber>Ver berçário</button></section>'+groupsBorn.map(x=>'<article><b>'+esc(x.name)+(x.lot?' · '+esc(x.lot):'')+'</b><p>'+x.total+' nascidos · '+x.dead+' óbitos pós-nascimento</p><small>'+fmt(x.date)+'</small></article>').join('')+(old.length?'<h3>Registros anteriores (histórico)</h3>'+old.map(r=>'<article>'+Object.entries(r.dados).filter(([k])=>!k.startsWith('qv')).map(([k,v])=>'<p>'+esc(k)+': '+esc(v)+'</p>').join('')+'</article>').join(''):'');
 c.querySelector('[data-inc]').onclick=()=>go('Incubação');c.querySelector('[data-ber]').onclick=()=>go('Berçário');
}
function mortality(c,rows,go){
 const events=deathEvents(groups(rows));const p=document.createElement('section');p.className='ber-mortality';
 p.innerHTML='<h3>Óbitos de filhotes</h3><p>Sincronizados automaticamente com o berçário e a incubação.</p>'+ (events.length?events.map(e=>'<div class="ber-death-row"><b>'+esc(e.name)+(e.lot?' · '+esc(e.lot):'')+'</b><span>'+num(e.quantidade)+' · '+esc(fmt(e.data))+'</span></div>').join(''):'<p>Nenhum óbito de filhote registrado.</p>')+'<button type="button" data-ber-go>Registrar óbito no berçário</button><small>Use o formulário abaixo apenas para outros animais.</small>';
 c.prepend(p);p.querySelector('[data-ber-go]').onclick=go;
}
const options=(values,selected)=>values.map(s=>'<option'+(s===selected?' selected':'')+'>'+esc(s)+'</option>').join('');
const input=(label,name,type='text',value='',attrs='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function render(c,rows,db,reload,go){
 const items=groups(rows),s=stats(items);let filter='all',view=null,busy=false;
 const purchasedId=()=>crypto.randomUUID();
 c.classList.add('ber-screen');
 c.innerHTML='<div class="ber-intro"><div><h2>Berçário</h2><p>Filhotes e grupos</p></div><span aria-hidden="true">'+QVModern.svg('chick')+'</span></div><div class="ber-metrics"><div class="ber-metric primary"><small>Vivos no berçário</small><strong>'+s.alive+'</strong></div><div class="ber-metric"><small>Nascidos</small><strong>'+s.born+'</strong></div><div class="ber-metric"><small>Comprados</small><strong>'+s.bought+'</strong></div><div class="ber-metric loss"><small>Óbitos</small><strong>'+s.dead+'</strong></div></div><button class="ber-main" data-new>+ Registrar filhotes comprados</button><button class="ber-link" data-inc>Ver incubação →</button><div class="ber-body"></div>';
 const body=c.querySelector('.ber-body');
 function close(){view=null;draw()}
 function handleError(err){alert('Não foi possível salvar: '+(err?.message||err));busy=false;body.querySelectorAll('button').forEach(b=>b.disabled=false)}
 async function run(btn,fn){if(busy)return;busy=true;body.querySelectorAll('button').forEach(b=>b.disabled=true);try{const result=await fn();if(result?.error)throw result.error;await reload()}catch(err){handleError(err)}}
 function draw(){
  c.classList.toggle('ber-detail-mode',!!view);
  if(view?.mode==='purchase'){
   const x=view.item,d=x?.r.dados||{},edit=!!x,id=view.id;
   body.innerHTML='<section class="ber-form"><button class="ber-back" data-cancel>‹ Voltar</button><h3>'+(edit?'Editar ficha':'Nova compra')+'</h3><form><label>Espécie<select name="Espécie" required>'+options([...new Set([...species,d.Espécie].filter(Boolean))],d.Espécie||'Galinha')+'</select></label>'+input('Raça (opcional)','Raça','text',d.Raça||'')+(!edit?input('Quantidade de filhotes','Vivos','number',1,'min="1" max="10000" step="1" required inputmode="numeric"'):'')+input('Data da entrada','Data','date',d.Data||today(),'max="'+today()+'" required')+input('Nascimento, se souber','Nascimento','date',d.Nascimento||'','max="'+today()+'"')+input('Idade aproximada na compra (dias)','Idade aproximada','number',d['Idade aproximada']??'','min="0" step="1" inputmode="numeric"')+input('Fornecedor (opcional)','Fornecedor','text',d.Fornecedor||'')+input('Valor total (R$)','Valor','number',d.Valor??'','min="0" step="0.01" inputmode="decimal"')+(!edit?'<label style="display:flex;align-items:center;gap:8px"><input type="checkbox" name="qvFinanceAuto" checked style="width:auto"> Incluir esta compra no resumo financeiro</label>':'')+input('Peso médio (g, opcional)','Peso','number',d.Peso??'','min="0" step="0.1" inputmode="decimal"')+'<label>Observações<textarea name="Observações" rows="2">'+esc(d.Observações||'')+'</textarea></label><button class="ber-main" type="submit">Salvar '+(edit?'ficha':'compra')+'</button></form></section>';
   body.querySelector('[data-cancel]').onclick=close;
   body.querySelector('form').onsubmit=e=>{e.preventDefault();const p=Object.fromEntries(new FormData(e.target));if(p.Nascimento&&p.Nascimento>p.Data)return alert('O nascimento não pode ser posterior à entrada.');if(!p.Nascimento&&p['Idade aproximada']!=='')p.Nascimento=QVSchedule.add(p.Data,-Number(p['Idade aproximada']));const data={...d,...p,Origem:d.Origem||(edit?'Cadastro anterior':'Compra'),...(!edit?{qvFinanceAuto:p.qvFinanceAuto==='on'}:{})};run(e.submitter,()=>edit?db.rpc('qv_bercario_edit',{p_id:x.r.id,p_patch:p}):db.from('registros').insert({id,modulo:'Berçário',dados:data}))};
  }else if(view?.mode==='detail'){
   const x=view.item,d=x.r.dados,events=d.qvBerEventos||[],care=rows.filter(r=>r.modulo==='Berçário manejo'&&r.dados.qvBercarioId===x.r.id).slice().reverse();
   body.innerHTML='<section class="ber-form"><button class="ber-back" data-cancel>‹ Voltar</button><h3>'+esc(x.name)+'</h3><p>'+esc(x.origin)+(x.lot?' · Lote '+esc(x.lot):'')+'</p><div class="ber-detail-stats"><span><b>'+x.alive+'</b> vivos</span><span><b>'+x.dead+'</b> óbitos</span><span><b>'+x.transferred+'</b> transferidos</span></div><p>'+esc(age(x.date))+' · '+esc(x.date?'Nascimento '+fmt(x.date):'Data de nascimento não informada')+'</p>'+(d.Data&&x.kind==='manual'?'<p>Entrada: '+fmt(d.Data)+'</p>':'')+(d.Fornecedor?'<p>Fornecedor: '+esc(d.Fornecedor)+'</p>':'')+(d.Valor!==undefined&&d.Valor!==''?'<p>Valor: '+money(d.Valor)+'</p>':'')+(d.Peso?'<p>Peso médio: '+esc(d.Peso)+' g</p>':'')+(d.Observações?'<p>'+esc(d.Observações)+'</p>':'')+'<div class="ber-actions">'+(x.alive?'<button data-act="care">+ Manejo / peso</button><button data-act="transferencia">Transferir ao plantel</button><button class="ber-danger" data-act="obito">Registrar óbito</button>':'')+(x.kind==='manual'?'<button class="ber-link" data-act="edit">Editar ficha</button>':'<button class="ber-link" data-act="inc">Ver na incubação</button>')+'</div></section><h3>Histórico</h3>'+([...events.map(e=>({data:e.data,text:(e.tipo==='obito'?'Óbito':'Transferência')+' · '+e.quantidade,nota:e.nota})),...care.map(r=>({data:r.dados.Data,text:r.dados.Tipo,nota:r.dados.Detalhes}))].sort((a,b)=>String(b.data).localeCompare(String(a.data))).map(e=>'<article class="ber-history"><b>'+esc(e.text)+'</b><small>'+fmt(e.data)+'</small><p>'+esc(e.nota||'')+'</p></article>').join('')||'<p>Nenhum manejo adicional registrado.</p>');
   body.querySelector('[data-cancel]').onclick=close;body.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{const m=b.dataset.act;if(m==='inc')return go(x.r.modulo);view={mode:m==='edit'?'purchase':m,item:x,id:purchasedId()};draw()});
  }else if(view){
   const x=view.item,mode=view.mode,id=view.id,care=mode==='care';
   body.innerHTML='<section class="ber-form"><button class="ber-back" data-cancel>‹ Voltar</button><h3>'+ (care?'Registrar manejo':mode==='obito'?'Registrar óbito':'Transferir ao plantel')+'</h3><p>'+esc(x.name)+' · '+x.alive+' vivos disponíveis</p><form>'+ (care?'<label>Tipo de manejo<select name="Tipo">'+options(['Pesagem','Alimentação','Vacinação','Observação'],'Pesagem')+'</select></label>':input('Quantidade','Quantidade','number',1,'min="1" max="'+x.alive+'" step="1" required inputmode="numeric"'))+input('Data','Data','date',today(),'max="'+today()+'" required')+'<label>'+(care?'Detalhes (peso em g, alimento, vacina ou observação)':mode==='obito'?'Causa / observações (opcional)':'Observações (opcional)')+'<textarea name="Detalhes" rows="3" '+(care?'required':'')+'></textarea></label><button class="ber-main" type="submit">Confirmar '+(care?'manejo':mode==='obito'?'óbito':'transferência')+'</button></form></section>';
   body.querySelector('[data-cancel]').onclick=()=>{view={mode:'detail',item:x};draw()};
   body.querySelector('form').onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target));if(!care&&!confirm(mode==='obito'?'Registrar este óbito e atualizar os indicadores?':'Cadastrar as aves no plantel e retirá-las do berçário?'))return;run(e.submitter,()=>care?db.from('registros').insert({id,modulo:'Berçário manejo',dados:{...d,qvBercarioId:x.r.id}}):db.rpc('qv_bercario_action',{p_id:x.r.id,p_event:id,p_action:mode,p_count:Number(d.Quantidade),p_day:d.Data,p_note:d.Detalhes,p_expected:x.alive}))};
  }else{
   const visible=items.filter(x=>filter==='all'||(filter==='active'?x.alive>0:filter==='hatch'?x.kind==='hatch':filter==='purchase'?x.origin==='Compra':x.alive===0));
   body.innerHTML='<h3>Seus grupos</h3><div class="ber-filters" role="group" aria-label="Filtrar grupos">'+[['all','Todos'],['active','Vivos'],['hatch','Incubação'],['purchase','Compras'],['history','Histórico']].map(([k,t])=>'<button data-filter="'+k+'" aria-pressed="'+(filter===k)+'">'+t+'</button>').join('')+'</div><div class="ber-list">'+(visible.map(x=>'<button class="ber-group" data-group="'+esc(x.r.id)+'"><span class="ber-avatar" aria-hidden="true">'+QVModern.svg(x.kind==='hatch'?'chick':'bird')+'</span><span class="ber-group-info"><b>'+esc(x.name)+(x.lot?' · '+esc(x.lot):'')+'</b><small>'+esc(x.origin)+' · '+esc(x.date?age(x.date):x.entry?'Entrada '+fmt(x.entry):'Data não informada')+'</small><span class="ber-chip">'+x.alive+' vivos</span>'+(x.dead?'<span class="ber-chip dead">'+x.dead+' óbito'+(x.dead===1?'':'s')+'</span>':'')+(x.transferred?'<span class="ber-chip">'+x.transferred+' transferidos</span>':'')+'</span><span class="ber-chevron">›</span></button>').join('')||'<div class="ber-empty"><b>Nenhum grupo neste filtro</b><p>Registre uma compra ou um nascimento na incubação.</p></div>')+'</div>';
   body.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;draw()});body.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{view={mode:'detail',item:items.find(x=>x.r.id===b.dataset.group)};draw()});
  }
 }
 c.querySelector('[data-new]').onclick=()=>{if(!busy){view={mode:'purchase',id:purchasedId()};draw();body.scrollIntoView({block:'start',behavior:'smooth'})}};
 c.querySelector('[data-inc]').onclick=()=>go('Incubação');draw();
}
g.QVBercario={render,groups,stats,deathEvents,mortality,births};
})(globalThis);
