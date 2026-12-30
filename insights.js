/* Dashboard insights use existing records only; no writes or synthetic history. */
(function(g){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)?s:null;
const short=s=>s.slice(8,10)+'/'+s.slice(5,7);
const fmt=(v,m)=>m==='expenses'?v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):v.toLocaleString('pt-BR');
const info={eggs:['Ovos','Ovos registrados','Ovos do módulo Ovos, por data de coleta.'],hatch:['Eclosão','Taxa de eclosão','Lotes encerrados com resultado completo, em todo o histórico.'],flock:['Plantel','Entradas de animais','Animais cadastrados com data de chegada; não representa o saldo histórico.'],expenses:['Despesas','Despesas registradas','Compras registradas, filhotes com integração ativada e despesas manuais.']};
function series(rows,mode,days,today){
 const entries=rows.flatMap(r=>{
  let d=r.dados||{},v=0,day=date(d.Data);
  if(mode==='eggs'&&r.modulo==='Ovos')v=num(d.Quantidade||1);
  else if(mode==='flock'&&r.modulo==='Aves'){day=date(d.Chegada);v=1;}
  else if(mode==='expenses'&&(r.modulo==='Compra de alimentos'||(r.modulo==='Berçário'&&d.Origem==='Compra'&&d.qvFinanceAuto===true)||(r.modulo==='Financeiro'&&d.Tipo==='Despesa')))v=num(d.Valor);
  else return [];
  return day?[{day,v}]:[];
 });
 const first=QVSchedule.add(today,1-days),step=days===30?5:1;
 const buckets=Array.from({length:days/step},(_,i)=>{
  const start=QVSchedule.add(first,i*step),end=QVSchedule.add(start,step-1),a=entries.filter(e=>e.day>=start&&e.day<=end);
  return {start,end,value:a.reduce((s,e)=>s+e.v,0),count:a.length};
 });
 return {buckets,total:buckets.reduce((s,b)=>s+b.value,0),count:buckets.reduce((s,b)=>s+b.count,0)};
}
function hatch(rows){
 const all=QVSchedule.sources(rows).filter(r=>r.dados?.qvEncerrada);
 let total=0,born=0,lots=0;
 for(const r of all){
  const d=r.dados,o=d.qvResultado,q=num(d.Quantidade);
  if(!o||!q)continue;
  const b=num(o.vivos)+num(o.pos),classified=b+num(o.embriao)+num(o.inferteis)+num(o.perdas);
  if(classified!==q||num(o.desconhecidos)>0)continue;
  total+=q;born+=b;lots++;
 }
 return {total,born,lots,omitted:all.length-lots};
}
function chart(el,rows,today){
 if(!el)return;
 let mode='eggs',days=7,selected=-1;
 function render(){
  const h=info[mode],data=mode==='hatch'?hatch(rows):series(rows,mode,days,today);
  el.innerHTML='<div class="modern-section-head"><h3>Desempenho</h3>'+(mode==='hatch'?' <small>Histórico</small>':'<div class="insight-period" aria-label="Período">'+[7,30].map(d=>'<button data-days="'+d+'" aria-pressed="'+(days===d)+'">'+d+' dias</button>').join('')+'</div>')+'</div><div class="insight-tabs" role="group" aria-label="Indicador">'+Object.entries(info).map(([k,v])=>'<button data-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+v[0]+'</button>').join('')+'</div>';
  const body=document.createElement('div');body.className='insight-body';
  if(mode==='hatch'){
   const p=data.total?Math.round(100*data.born/data.total):0;
   body.innerHTML='<div class="insight-value"><span>'+h[1]+'</span><strong>'+(data.total?p+'%':'—')+'</strong></div>'+(data.total?QVVisual.distribution([{key:'born',label:'Eclodiram',value:data.born},{key:'notborn',label:'Não eclodiram',value:data.total-data.born}],{centerLabel:'Eclosão',centerValue:p+'%'})+'<small>'+data.lots+' lote(s) com resultado completo.</small>':'<p class="modern-empty">Ainda não há lotes encerrados com resultado completo.</p>')+(data.omitted?'<small>'+data.omitted+' lote(s) sem resultado completo não entram no cálculo.</small>':'');
  }else{
   const raw=Math.max(1,...data.buckets.map(b=>b.value)),step=Math.pow(10,Math.floor(Math.log10(raw)))/2,max=Math.max(3,Math.ceil(raw/(step*3))*step*3);const tick=v=>v.toLocaleString("pt-BR",{notation:"compact",maximumFractionDigits:1});
   const item=data.buckets[selected];
   body.innerHTML='<div class="insight-value"><span>'+h[1]+'</span><strong>'+fmt(data.total,mode)+'</strong></div><div class="insight-selection" aria-live="polite">'+(item?short(item.start)+(item.start!==item.end?' – '+short(item.end):'')+' · '+fmt(item.value,mode):'Toque em uma barra para ver o valor')+'</div><div class="insight-plot"><div class="insight-axis" aria-hidden="true">'+[max,max*2/3,max/3,0].map(v=>'<span>'+tick(v)+'</span>').join('')+'</div><div class="insight-chart" role="group" aria-label="Valores por período">'+data.buckets.map((b,i)=>'<button data-point="'+i+'" aria-pressed="'+(i===selected)+'" aria-label="'+short(b.start)+(b.start!==b.end?' a '+short(b.end):'')+': '+fmt(b.value,mode)+'"><span class="insight-bar-area"><span style="--bar:'+Math.max(3,100*b.value/max)+'%" class="'+(b.value===0?'zero':'')+'"></span></span><small>'+short(b.start)+'</small></button>').join('')+'</div></div>'+(data.count?'':'<p class="insight-empty">Nenhum registro nesse período.</p>');
  }
  el.append(body);if(g.QVVisual)QVVisual.bindDistribution(body);const note=document.createElement('small');note.className='insight-note';note.textContent=h[2];el.append(note);
  el.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;selected=-1;render()});
  el.querySelectorAll('[data-days]').forEach(b=>b.onclick=()=>{days=Number(b.dataset.days);selected=-1;render()});
  el.querySelectorAll('[data-point]').forEach(b=>b.onclick=()=>{selected=Number(b.dataset.point);render();el.querySelector('[data-point="'+selected+'"]')?.focus()});
 }
 render();
}
function timeline(el,{alerts,today,tasks,done},go){
 if(!el)return;
 let scope='today';
 const pending=tasks.filter(t=>!done.has(t));
 const now=alerts.filter(a=>a.day<=today),later=alerts.filter(a=>a.day>today);
 function render(){
 const items=scope==='today'?now:later;
 const activity=scope==='today'&&pending.length?'<button class="timeline-task" data-target="Manejo diário"><span class="timeline-dot task"></span><span><b>'+pending.length+' '+(pending.length===1?'atividade pendente':'atividades pendentes')+'</b><small>Manejo diário</small></span><span class="timeline-arrow">›</span></button>':'';
 el.innerHTML='<div class="modern-section-head"><h3>Hoje no quintal</h3><button class="modern-text-btn" data-target="Calendário">Calendário ›</button></div><div class="insight-tabs timeline-tabs"><button data-scope="today" aria-pressed="'+(scope==='today')+'">Hoje'+(now.length+(pending.length?1:0)?' · '+(now.length+(pending.length?1:0)):'')+'</button><button data-scope="later" aria-pressed="'+(scope==='later')+'">Próximos dias'+(later.length?' · '+later.length:'')+'</button></div><div class="timeline-list">'+activity+items.slice(0,5).map(a=>'<button class="timeline-task" data-target="'+(a.sourceId?'Incubação':'Calendário')+'"><span class="timeline-dot '+(a.day<today?'late':'')+'"></span><span><b>'+esc(a.msg)+'</b><small>'+esc(a.day<today?'Pendente · '+short(a.day):a.day===today?'Hoje':a.day===QVSchedule.add(today,1)?'Amanhã':short(a.day))+'</small></span><span class="timeline-arrow">›</span></button>').join('')+(!activity&&!items.length?'<p class="modern-empty">'+(scope==='today'?'Tudo em dia por aqui.':'Nenhum aviso nos próximos dias.')+'</p>':'')+(items.length>5?'<button class="modern-text-btn" data-target="Calendário">Ver mais '+(items.length-5)+' avisos ›</button>':'')+'</div>';
 el.querySelectorAll('[data-scope]').forEach(b=>b.onclick=()=>{scope=b.dataset.scope;render()});
 el.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>go(b.dataset.target));
 }
 render();
}
g.QVInsights={series,hatch,chart,timeline};
})(globalThis);
