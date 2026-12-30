/* Unified mobile-first navigation and dashboard. Existing modules remain the data source. */
(function(g){
'use strict';
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>Number(v)||0;
const brl=v=>n(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
// Consistent 24px outline icons for functional controls, no external icon dependency.
const glyphs={
 home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
 bird:'<path d="M16 7a4 4 0 0 1 5 4l-3 1a7 7 0 0 1-7 7H4l4-4-5-5 8 1 1-4a3 3 0 0 1 4-2z"/><path d="M14 16v5m-3 0h6"/><circle cx="17" cy="8" r=".8" fill="currentColor" stroke="none"/>',
 egg:'<path d="M20 14a8 8 0 0 1-16 0C4 8 8 3 12 3s8 5 8 11z"/>',
 chick:'<path d="M5 13h14l-2 3 2 2-3 3H8l-3-3 2-2z"/><path d="M8 12a4 4 0 1 1 8 0M13 8l2 1"/><path d="M9 3l1 2m5-2-1 2"/>',
 check:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2m-6 8 2 2 4-4m-6 7h6"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 heart:'<path d="M20.8 8.5c0 4-4 6.9-8.8 11.5C7.2 15.4 3.2 12.5 3.2 8.5a4.5 4.5 0 0 1 8.8-1.2 4.5 4.5 0 0 1 8.8 1.2z"/>',
 cross:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 7v10m-5-5h10"/>',
 food:'<path d="M3 13h18a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7zM7 10c0-2 1-4 3-6m2 6c0-2 1-4 3-6m2 6 3-3"/>',
 bag:'<path d="M5 8h14l1 13H4L5 8zM9 8V6a3 3 0 0 1 6 0v2"/>',
 users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m2-15a3 3 0 0 1 0 6m0 3a5 5 0 0 1 4 5v1"/>',
 box:'<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4m-9 4v10m-4-16 9 4"/>',
 wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 8l15-5v2m3 6h-5a2.5 2.5 0 0 0 0 5h5"/><circle cx="16" cy="13.5" r=".6" fill="currentColor"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2m-8 3h2"/>',
 chart:'<path d="M3 3v18h18m-13-5v-4m5 4V8m5 8V5"/>',
 book:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M9 3v18m3-13h5m-5 4h5m-5 4h3"/>',
 image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 6"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 chevron:'<path d="m9 5 7 7-7 7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 logout:'<path d="M11 4H4v16h7m4-13 5 5-5 5m5-5H9"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 dots:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
};
const icons={'Painel':'home','Aves':'bird','Incubação':'egg','Manejo diário':'check','Gestão':'grid','Berçário':'chick','Ovos':'egg','Ovoscopia':'egg','Matrizes':'bird','Postura':'egg','Nascimento':'chick','Crescimento':'chart','Saúde':'heart','Vacinação':'cross','Alimentação':'food','Fornecimento':'food','Manejo':'check','Vendas':'wallet','Compra de alimentos':'bag','Clientes':'users','Fornecedores':'users','Estoque':'box','Financeiro':'wallet','Contabilidade':'book','Orçamento':'wallet','Desperdício':'box','Calendário':'calendar','Lista de compras':'check','Mortalidade':'heart','Relatórios':'chart','Diário':'book','Quarentena':'cross','Instalações':'home','Ficha veterinária':'cross','Álbum':'image','Desempenho mensal':'chart','Calculadora de incubação':'egg','Backup':'download','Pesquisa':'search','Linha do tempo':'book','Central de atenção':'bell','Lembretes':'clock','Configurações de avisos':'bell','Desempenho':'chart','Monitoramento ambiental':'chart','Metas':'check','Assistente':'search','Galeria':'image','Retrospectiva':'chart','Rastreabilidade':'egg','Modo ausência':'users','Sincronização':'download','Comparar compras':'bag'};
function svg(key){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(glyphs[key]||glyphs.grid)+'</svg>'}
const sections=[
 ['Reprodução e filhotes',['Matrizes','Postura','Incubação','Ovos','Ovoscopia','Nascimento','Berçário','Crescimento']],
 ['Saúde e manejo',['Saúde','Vacinação','Alimentação','Fornecimento','Manejo','Manejo diário','Mortalidade','Quarentena','Ficha veterinária']],
 ['Compras e financeiro',['Contabilidade','Vendas','Compra de alimentos','Clientes','Fornecedores','Estoque','Financeiro','Orçamento','Desperdício','Lista de compras','Comparar compras']],
 ['Organização',['Calendário','Relatórios','Diário','Instalações','Álbum','Desempenho mensal','Desempenho','Calculadora de incubação','Backup','Pesquisa','Linha do tempo','Central de atenção','Lembretes','Configurações de avisos','Monitoramento ambiental','Metas','Assistente','Galeria','Retrospectiva','Rastreabilidade','Modo ausência','Sincronização']]
];
const labels={'Painel':'Início','Aves':'Animais','Manejo diário':'Manejo','Gestão':'Mais','Compra de alimentos':'Compras'};
const navPrimary=['Painel','Aves','Incubação','Berçário','Gestão'];
const navExtra=['Manejo diário','Ovos','Alimentação','Vacinação','Financeiro','Vendas','Calendário'];
const all=[...new Set([...navPrimary,...sections.flatMap(s=>s[1])])];
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function route(hash){let h=String(hash||'').replace(/^#/,'');try{h=decodeURIComponent(h)}catch{return 'Painel'};if(h==='chocadeira')return 'Ovos';if(/^animal-[0-9a-f-]{36}$/i.test(h))return 'Aves';if(/^(lote-[0-9a-f-]{36}|ovo-[0-9a-f-]{36}-[0-9]+)$/i.test(h))return 'Rastreabilidade';if(/^recinto-[0-9a-f-]{36}$/i.test(h))return 'Instalações';if(!h)return 'Painel';return all.find(m=>slug(m)===h)||'Painel'}
function sync(m){const h=m==='Painel'?'':('#'+slug(m));if(location.hash!==h)history.replaceState(null,'',location.pathname+location.search+h)}
function icon(m){return '<span class="modern-icon" aria-hidden="true">'+svg(icons[m]||m)+'</span>'}
function navButton(m,active,extra=false,mobileActive=false){return '<button type="button" class="'+(active?'active ':'')+(mobileActive?'mobile-active ':'')+(extra?'nav-extra':'')+'" data-mod="'+e(m)+'" '+(active?'aria-current="page"':'')+'>'+icon(m)+'<span class="nav-label">'+e(labels[m]||m)+'</span></button>'}
function shell(mod){
 const active=navPrimary.includes(mod)||navExtra.includes(mod)?mod:'Gestão';
 return '<div class="app-tools"><button type="button" id="quickAdd" aria-label="Novo registro">'+svg('plus')+'<span>Novo</span></button><details class="account-menu"><summary aria-label="Conta de Vitor">V</summary><div class="account-panel"><b>Vitor</b><button id="themeToggle" type="button" aria-pressed="false">Modo escuro</button><button id="logout" type="button">'+svg('logout')+' Sair da conta</button></div></details></div><div id="content" class="modern-content" role="main"></div><nav class="bottom modern-nav" aria-label="Navegação principal"><div class="nav-items">'+navPrimary.map(m=>navButton(m,active===m,false,navExtra.includes(mod)&&m===(mod==='Ovos'?'Incubação':'Gestão'))).join('')+'<div class="nav-divider">Gerenciamento</div>'+navExtra.map(m=>navButton(m,active===m,true)).join('')+'</div></nav><dialog id="quickDialog" class="quick-dialog"><div class="sheet-grip"></div><div class="sheet-title"><h2>Novo registro</h2><button type="button" id="closeQuick" aria-label="Fechar">'+svg('close')+'</button></div><div class="quick-options">'+[['Ovos','Coletar ovos'],['Incubação','Nova incubação'],['Berçário','Comprar filhotes'],['Aves','Cadastrar animal'],['Fornecimento','Registrar alimentação'],['Vacinação','Registrar vacina'],['Manejo diário','Nova atividade'],['Financeiro','Receita ou despesa']].map(([m,t])=>'<button data-create="'+e(m)+'">'+icon(m)+'<span>'+e(t)+'</span>'+svg('chevron')+'</button>').join('')+'</div></dialog>';
}
function create(m,go){
 go(m);
 requestAnimationFrame(()=>{
   const c=document.querySelector('#content');if(!c)return;
   const btn=c.querySelector(m==='Aves'?'#addAnimal':m==='Berçário'?'[data-new]':m==='Manejo diário'?'#newTask':'.no-quick-button');
   if(btn){btn.click();return}
   const form=c.querySelector('#entry');
   if(form){for(let p=form.parentElement;p&&p!==c;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;form.scrollIntoView({block:'start',behavior:'smooth'})}
 });
}
function bindShell(app,go){
 const theme=app.querySelector('#themeToggle');
 if(theme){
  const apply=()=>{const dark=document.documentElement.dataset.theme==='dark';theme.textContent=dark?'☀ Modo claro':'☾ Modo escuro';theme.setAttribute('aria-pressed',String(dark));document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#17231d':'#ffffff')};
  theme.onclick=()=>{const value=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=value;try{localStorage.setItem('qv-theme',value)}catch{}apply()};apply();
 }
 const dialog=app.querySelector('#quickDialog');if(!dialog)return;
 app.querySelector('#quickAdd').onclick=()=>{if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','')};
 app.querySelector('#closeQuick').onclick=()=>dialog.close?dialog.close():dialog.removeAttribute('open');
 dialog.addEventListener('click',ev=>{if(ev.target===dialog&&dialog.close)dialog.close()});
 dialog.querySelectorAll('[data-create]').forEach(b=>b.onclick=()=>{const m=b.dataset.create;if(dialog.close)dialog.close();create(m,go)});
}
function bindNav(c,go){c.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));c.querySelectorAll('[data-create]').forEach(b=>b.onclick=()=>create(b.dataset.create,go))}
function management(c,go){
 c.classList.add('modern-management');
 let selected='all';
 c.innerHTML='<div class="modern-page-heading"><h2>Gestão</h2></div><label class="modern-search">'+svg('search')+'<input type="search" aria-label="Buscar ferramenta" placeholder="Buscar no Quintal"></label><div class="management-filters" role="group" aria-label="Categorias">'+[['all','Tudo'],['0','Reprodução'],['1','Cuidados'],['2','Financeiro'],['3','Organização']].map(([k,t])=>'<button data-category="'+k+'" aria-pressed="'+(k===selected)+'">'+e(t)+'</button>').join('')+'</div><div id="modernGroups"></div>';
 const group=c.querySelector('#modernGroups'),search=c.querySelector('input');
 function draw(){let q=norm(search.value).trim();group.innerHTML=sections.map(([t,ms],i)=>{if(!q&&selected!=='all'&&selected!==String(i))return '';const matches=ms.filter(m=>!q||norm(m+' '+(labels[m]||'')+' '+t).includes(q));return matches.length?'<section class="modern-group"><h3>'+e(t)+'</h3><div class="management">'+matches.map(m=>'<button data-go="'+e(m)+'">'+icon(m)+'<span>'+e(labels[m]||m)+'</span>'+svg('chevron')+'</button>').join('')+'</div></section>':''}).join('')||'<div class="modern-empty">Nenhuma ferramenta encontrada.</div>';bindNav(c,go);c.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===selected)))}
 search.oninput=draw;c.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{selected=b.dataset.category;draw()});draw();
}
function dashboard(c,rows,go,eggTotal,getAlerts,db,reload,showAlerts){
 c.classList.add('modern-dashboard');
 const get=m=>rows.filter(r=>r.modulo===m),today=QVSchedule.today(),inc=QVIncubacao.overviewStats(rows),nur=QVBercario.stats(QVBercario.groups(rows));
 const active=get('Aves').filter(r=>r.dados.Situação==='Ativa').length,allAlerts=getAlerts(),next=allAlerts.slice(0,5);
 const dateLabel=new Date(today+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
 const species=[...new Set(get('Aves').filter(x=>x.dados.Situação==='Ativa').map(x=>x.dados.Espécie))],custom=get('Rotina personalizada').filter(x=>x.dados.Frequência==='Diária'||x.dados.Data===today);
 const tasks=[...new Set([...species.flatMap(s=>['Trocar água','Alimentar','Verificar saúde',...(['Galinha','Faisão','Codorna','Pato'].includes(s)?['Recolher ovos']:[])].map(t=>s+' — '+t)),...custom.map(x=>x.dados.Grupo+' — '+x.dados.Atividade)])],done=new Set(get('Manejo').filter(x=>x.dados.Data===today).map(x=>x.dados.Atividade)),completed=tasks.filter(t=>done.has(t)).length,percent=tasks.length?Math.round(completed/tasks.length*100):0;
 const metrics=[['Aves','Animais ativos',active,'green'],['Incubação','Ovos em incubação',inc.incubating,'amber'],['Berçário','Filhotes no berçário',nur.alive,'blue'],['Ovos','Ovos registrados',eggTotal(),'sand']];
 const shortcut=(m,title)=>'<button class="modern-shortcut" data-create="'+e(m)+'"><span class="shortcut-icon">'+icon(m)+'</span><span>'+e(title)+'</span></button>';
 const month=today.slice(0,7),inMonth=r=>String(r.dados.Data||'').startsWith(month),sum=a=>a.reduce((s,r)=>s+n(r.dados.Valor),0),food=sum(get('Compra de alimentos').filter(inMonth)),manual=sum(get('Financeiro').filter(r=>inMonth(r)&&r.dados.Tipo==='Despesa'))+sum(get('Berçário').filter(r=>inMonth(r)&&r.dados.Origem==='Compra'&&r.dados.qvFinanceAuto===true)),limit=n(get('Orçamento').filter(r=>r.dados['Mês']===month).at(-1)?.dados.Limite);
 const cards=QVSchedule.sources(rows).filter(r=>!r.dados.qvEncerrada).map(r=>({r,s:QVSchedule.schedule(r)})).filter(x=>x.s).sort((a,b)=>a.s.hatch.localeCompare(b.s.hatch)).slice(0,3);
 const incubation=cards.map(({r,s})=>{let day=Math.max(0,QVSchedule.days(s.start,today));return '<button class="modern-lot" data-go="'+e(r.modulo)+'"><span class="lot-icon">'+icon('Incubação')+'</span><span class="lot-main"><span class="modern-lot-top"><b>'+e(QVSchedule.title(r))+'</b><span>Dia '+day+'/'+s.duration+'</span></span><progress max="'+s.duration+'" value="'+Math.min(s.duration,day)+'"></progress><small>Eclosão prevista: '+e(QVIncubacao.fmt(s.hatch))+'</small></span>'+svg('chevron')+'</button>'}).join('');
 c.innerHTML='<div class="dashboard-greeting"><div><p>'+e(dateLabel)+'</p><h2>Olá, Vitor<span>.</span></h2></div><button class="dash-alert-btn" data-go="Calendário" aria-label="Ver '+allAlerts.length+' avisos">'+svg('bell')+(allAlerts.length?'<span>'+allAlerts.length+'</span>':'')+'</button></div>'+
 '<button class="today-card" data-go="Manejo diário"><div class="today-copy"><span class="today-label">'+svg('check')+' Manejo de hoje</span><strong>'+completed+' de '+tasks.length+' concluídas</strong><span class="today-action">Ver atividades '+svg('arrow')+'</span></div><div class="today-ring" style="--completion:'+percent+'%" aria-label="'+percent+' por cento concluído"><div><strong>'+percent+'%</strong></div></div></button>'+
 '<div class="modern-section-head"><h3>Seu quintal</h3></div><div class="modern-metrics">'+metrics.map(([m,label,v,color])=>'<button class="modern-metric metric-'+color+'" data-go="'+m+'"><span class="metric-top"><span class="metric-icon">'+icon(m)+'</span>'+svg('chevron')+'</span><strong>'+e(v)+'</strong><span>'+e(label)+'</span></button>').join('')+'</div>'+
 '<div class="modern-section-head"><h3>Registrar</h3></div><div class="modern-shortcuts">'+shortcut('Ovos','Ovos')+shortcut('Incubação','Incubação')+shortcut('Berçário','Filhotes')+shortcut('Fornecimento','Alimentação')+'</div>'+
 '<div class="modern-dashboard-columns"><section class="modern-panel" id="modernTimeline"></section><section class="modern-panel"><div class="modern-section-head"><h3>Incubação em andamento</h3><button class="modern-text-btn" data-go="Incubação">Ver lotes '+svg('chevron')+'</button></div>'+(incubation||'<p class="modern-empty">Nenhuma incubação em andamento.</p>')+'</section></div>'+
 '<section class="modern-panel insights-panel" id="modernInsights"></section>'+
 '<section class="modern-panel budget-card"><div class="modern-section-head"><h3>Despesas do mês</h3><button class="modern-text-btn" data-go="Orçamento">Orçamento '+svg('chevron')+'</button></div><div class="modern-money"><strong>'+brl(food+manual)+'</strong></div><div class="modern-money-row"><span>Alimentação</span><b>'+brl(food)+'</b></div><div class="modern-money-row"><span>Outras despesas</span><b>'+brl(manual)+'</b></div>'+(limit?'<progress max="'+limit+'" value="'+Math.min(limit,food+manual)+'"></progress><div class="modern-money-row"><span>Saldo do orçamento</span><b>'+brl(limit-food-manual)+'</b></div>':'')+'</section>'+
 '<details class="modern-disclosure"><summary>Estatísticas de ovos e eclosão</summary><div class="modern-mini-metrics">'+[['Ovos retirados',eggTotal('Retirado do ninho')],['Choco natural',eggTotal('Deixado no ninho para choco natural')],['Ovos quebrados',eggTotal('Quebrado')],['Na chocadeira',eggTotal('Colocado na chocadeira')],['Nascidos na incubação',inc.born],['Óbitos pós-eclosão',inc.post]].map(([t,v])=>'<div><strong>'+e(v)+'</strong><span>'+e(t)+'</span></div>').join('')+'</div></details>'+
 '<details class="modern-disclosure"><summary>Detalhes da incubação e ovoscopia</summary><div id="modernIncDetails"></div></details><details class="modern-disclosure"><summary>Notificações e configurações de avisos</summary><div id="modernNotifications"></div></details>';
 bindNav(c,go);
 if(typeof QVInsights!=='undefined'){QVInsights.timeline(c.querySelector('#modernTimeline'),{alerts:allAlerts,today,tasks,done},go);QVInsights.chart(c.querySelector('#modernInsights'),rows,today)}
 const holder=c.querySelector('#modernIncDetails');QVIncubacao.renderList(holder,rows,db,reload);
 const nt=c.querySelector('#modernNotifications');QVPush.add(nt,db);showAlerts(nt);
}
function polish(c,mod,editing){
 if(!['Ovos','Aves'].includes(mod)){
   for(const article of Array.from(c.children).filter(el=>el.tagName==='ARTICLE')){
     if(article.classList.contains('purchase-card')||!article.querySelector('[data-edit]'))continue;
     const fields=Array.from(article.children).filter(el=>el.tagName==='DIV'&&!el.children.length&&el.textContent.includes(':'));
     if(!fields.length)continue;
     article.classList.add('modern-record');
     const grid=document.createElement('div');grid.className='modern-record-fields';
     fields[0].before(grid);
     for(const el of fields){
       const text=el.textContent,i=text.indexOf(':'),key=text.slice(0,i),value=text.slice(i+1).trim();
       if(!value){el.hidden=true;continue}
       el.className='modern-record-field';el.textContent='';
       const label=document.createElement('small'),val=document.createElement('span');
       label.textContent=key+':';val.textContent=value;el.append(label,val);grid.append(el);
     }
     const actions=document.createElement('div');actions.className='modern-record-actions';
     const buttons=Array.from(article.children).filter(el=>el.matches('[data-edit],[data-del]'));
     if(buttons.length){buttons[0].before(actions);actions.append(...buttons)}
   }
 }
 const form=c.querySelector('#entry');if(!form||['Ovos','Aves','Incubação','Ovoscopia'].includes(mod))return;
 const parent=form.parentElement;
 if(!parent||parent.tagName!=='SECTION'||parent.closest('details'))return;
 const d=document.createElement('details');d.className='modern-record-form';d.open=!!editing||!c.querySelector('article');
 const s=document.createElement('summary');s.textContent=editing?'Editar registro':'+ Novo registro';
 form.before(d);d.append(s,form);if(editing)requestAnimationFrame(()=>d.scrollIntoView({block:'nearest'}));
}
g.QVModern={route,sync,shell,bindShell,management,dashboard,polish,sections,slug,icon,svg};
})(globalThis);
