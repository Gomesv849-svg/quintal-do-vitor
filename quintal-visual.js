/* Accessible, source-driven visual components shared by incubation and analytics. */
(function(g){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors={alive:'#438868',incubating:'#b89555',post:'#ba7270',embryo:'#956b9a',infertile:'#d3a577',discarded:'#837e79',unknown:'#aab5ac',legacy:'#826360',pending:'#c5c9c3',born:'#438868',notborn:'#bd985d'};
const number=v=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
const fmt=v=>number(v).toLocaleString('pt-BR',{maximumFractionDigits:1});
function parts(items){return items.map((x,i)=>({key:Object.hasOwn(colors,x.key)?x.key:'unknown',color:colors[x.key]||colors.unknown,label:String(x.label||'Registro'),short:String(x.short||x.label||'Registro'),value:number(x.value),index:i}));}
function distributionData(items){const list=parts(items),total=list.reduce((n,x)=>n+x.value,0);let p=0;const stops=list.filter(x=>x.value>0).map(x=>{const start=p;p+=100*x.value/total;return x.color+' '+start.toFixed(4)+'% '+Math.min(100,p).toFixed(4)+'%'});return {list,total,gradient:stops.length?'conic-gradient('+stops.join(',')+')':'var(--q-line,#e1e7e0)'}}
function distribution(items,opts={}){
 const d=distributionData(items),label=opts.centerLabel||'Total',value=opts.centerValue??fmt(d.total),positive=d.list.filter(x=>x.value>0),zero=d.list.filter(x=>x.value===0);
 const row=x=>'<button type="button" class="qv-graph-key" data-chart-item="'+x.index+'" data-chart-value="'+esc(fmt(x.value))+'" data-chart-label="'+esc(x.short)+'" aria-pressed="false" style="--item-color:'+x.color+'"><i aria-hidden="true"></i><span>'+esc(x.label)+'</span><b>'+esc(fmt(x.value))+'</b></button>';
 const allLabel=d.list.map(x=>x.label+': '+fmt(x.value)).join('; ');
 return '<div class="qv-distribution" data-qv-distribution data-default-label="'+esc(label)+'" data-default-value="'+esc(value)+'"><div class="qv-donut-wrap"><div class="qv-donut" style="--segments:'+d.gradient+'" role="group" aria-label="'+esc(allLabel)+'"><button class="qv-donut-center" type="button" data-chart-reset aria-label="Restaurar visão geral"><strong data-chart-main aria-live="polite">'+esc(value)+'</strong><small data-chart-caption>'+esc(label)+'</small></button></div></div><div class="qv-graph-legend">'+(positive.length?positive.map(row).join(''):'<p class="qv-chart-empty">Ainda não há resultados registrados.</p>')+(zero.length?'<details class="qv-graph-zero"><summary>'+zero.length+' '+(zero.length===1?'categoria sem registro':'categorias sem registro')+'</summary>'+zero.map(row).join('')+'</details>':'')+'</div></div>';
}
function bindDistribution(root){if(!root)return;root.querySelectorAll('[data-qv-distribution]').forEach(panel=>{
 const main=panel.querySelector('[data-chart-main]'),caption=panel.querySelector('[data-chart-caption]');
 function select(b){panel.querySelectorAll('[data-chart-item]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));main.textContent=b?b.dataset.chartValue:panel.dataset.defaultValue;caption.textContent=b?b.dataset.chartLabel:panel.dataset.defaultLabel;}
 panel.querySelectorAll('[data-chart-item]').forEach(b=>b.onclick=()=>select(b.getAttribute('aria-pressed')==='true'?null:b));panel.querySelector('[data-chart-reset]').onclick=()=>select(null);
 });}
function progress(value,max){const m=Math.max(1,number(max)),v=Math.min(m,number(value)),segments=Math.min(28,Math.ceil(m)),r=v/m*segments;return '<div class="qv-segment-progress" role="progressbar" aria-valuemin="0" aria-valuemax="'+m+'" aria-valuenow="'+v+'" aria-label="Dias decorridos do período previsto">'+Array.from({length:segments},(_,i)=>'<span style="--fill:'+Math.round(Math.max(0,Math.min(1,r-i))*100)+'%"></span>').join('')+'</div>';}
g.QVVisual={distributionData,distribution,bindDistribution,progress};
})(globalThis);
