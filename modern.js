/* Unified mobile-first navigation and dashboard. Existing modules remain the data source. */
(function(g){
'use strict';
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>Number(v)||0;
const brl=v=>n(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const icons={
 'Painel':'⌂','Aves':'♧','Incubação':'◉','Manejo diário':'✓','Gestão':'▦','Berçário':'🐣','Ovos':'🥚','Ovoscopia':'◉','Matrizes':'♧','Postura':'🥚','Nascimento':'🐣','Crescimento':'↗',
 'Saúde':'+','Vacinação':'✚','Alimentação':'◒','Fornecimento':'◒','Manejo':'✓','Vendas':'↗','Compra de alimentos':'▣','Clientes':'♙','Fornecedores':'♙','Estoque':'▣','Financeiro':'$','Orçamento':'$','Desperdício':'−',
 'Calendário':'▤','Lista de compras':'☷','Mortalidade':'♡','Relatórios':'▥','Diário':'▤','Quarentena':'◈','Instalações':'⌂','Ficha veterinária':'✚','Álbum':'▧','Desempenho mensal':'↗','Calculadora de incubação':'▥','Backup':'↓'
};
const sections=[
 ['Reprodução e filhotes',['Matrizes','Postura','Incubação','Ovos','Ovoscopia','Nascimento','Berçário','Crescimento']],
 ['Saúde e manejo',['Saúde','Vacinação','Alimentação','Fornecimento','Manejo','Manejo diário','Mortalidade','Quarentena','Ficha veterinária']],
 ['Compras e financeiro',['Vendas','Compra de alimentos','Clientes','Fornecedores','Estoque','Financeiro','Orçamento','Desperdício','Lista de compras']],
 ['Organização',['Calendário','Relatórios','Diário','Instalações','Álbum','Desempenho mensal','Calculadora de incubação','Backup']]
];
const labels={'Painel':'Início','Aves':'Animais','Manejo diário':'Manejo','Gestão':'Mais','Compra de alimentos':'Compras'};
const navPrimary=['Painel','Aves','Incubação','Manejo diário','Gestão'];
const navExtra=['Berçário','Ovos','Alimentação','Vacinação','Financeiro','Vendas','Calendário'];
const all=[...new Set([...navPrimary,...sections.flatMap(s=>s[1])])];
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function route(hash){let h=String(hash||'').replace(/^#/,'');try{h=decodeURIComponent(h)}catch{return 'Painel'};if(h==='chocadeira')return 'Ovos';if(!h)return 'Painel';return all.find(m=>slug(m)===h)||'Painel'}
function sync(m){const h=m==='Painel'?'':('#'+slug(m));if(location.hash!==h)history.replaceState(null,'',location.pathname+location.search+h)}
function icon(m){return '<span class="modern-icon" aria-hidden="true">'+e(icons[m]||'·')+'</span>'}
function navButton(m,active,extra=false,mobileActive=false){return '<button type="button" class="'+(active?'active ':'')+(mobileActive?'mobile-active ':'')+(extra?'nav-extra':'')+'" data-mod="'+e(m)+'" '+(active?'aria-current="page"':'')+'>'+icon(m)+'<span class="nav-label">'+e(labels[m]||m)+'</span></button>'}
function shell(mod){
 const active=navPrimary.includes(mod)||navExtra.includes(mod)?mod:'Gestão';
 return '<div id="content" class="modern-content" role="main"></div><nav class="bottom modern-nav" aria-label="Navegação principal"><div class="nav-brand"><img src="./quintal-icon.svg" alt=""><span>Quintal do Vitor</span></div><div class="nav-items">'+navPrimary.map(m=>navButton(m,active===m,false,navExtra.includes(mod)&&m===(['Berçário','Ovos'].includes(mod)?'Incubação':'Gestão'))).join('')+'<div class="nav-divider">Atalhos</div>'+navExtra.map(m=>navButton(m,active===m,true)).join('')+'</div><button id="logout" class="logout" type="button"><span aria-hidden="true">↪</span> Sair da conta</button></nav>';
}
function bindNav(c,go){c.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go))}
function management(c,go){
 c.classList.add('modern-management');
 c.innerHTML='<div class="modern-page-heading"><h2>Gestão do quintal</h2><p>Encontre os registros e ferramentas do seu dia a dia.</p></div><label class="modern-search"><span aria-hidden="true">⌕</span><input type="search" aria-label="Buscar ferramenta" placeholder="Buscar ferramenta"></label><div id="modernGroups"></div>';
 const group=c.querySelector('#modernGroups'),search=c.querySelector('input');
 function draw(){let q=norm(search.value).trim();group.innerHTML=sections.map(([t,ms])=>{const matches=ms.filter(m=>!q||norm(m+' '+(labels[m]||'')+' '+t).includes(q));return matches.length?'<section class="modern-group"><h3>'+e(t)+'</h3><div class="management">'+matches.map(m=>'<button data-go="'+e(m)+'">'+icon(m)+'<span>'+e(labels[m]||m)+'</span><span class="modern-chevron" aria-hidden="true">›</span></button>').join('')+'</div></section>':''}).join('')||'<div class="modern-empty">Nenhuma ferramenta encontrada. Tente outro termo.</div>';bindNav(c,go)}
 search.oninput=draw;draw();
}
function dashboard(c,rows,go,eggTotal,getAlerts,db,reload,showAlerts){
 c.classList.add('modern-dashboard');
 const get=m=>rows.filter(r=>r.modulo===m),today=QVSchedule.today(),inc=QVIncubacao.overviewStats(rows),nur=QVBercario.stats(QVBercario.groups(rows)),
 active=get('Aves').filter(r=>r.dados.Situação==='Ativa').length,allAlerts=getAlerts(),next=allAlerts.slice(0,5);
 const dateLabel=new Date(today+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
 const metrics=[['Aves','Animais ativos',active,'green'],['Incubação','Ovos em incubação',inc.incubating,'amber'],['Berçário','Filhotes no berçário',nur.alive,'blue'],['Ovos','Ovos registrados',eggTotal(),'sand']];
 const shortcut=(m,title,sub)=>'<button class="modern-shortcut" data-go="'+e(m)+'">'+icon(m)+'<span><b>'+e(title)+'</b><small>'+e(sub)+'</small></span><span class="modern-chevron" aria-hidden="true">›</span></button>';
 const month=today.slice(0,7),inMonth=r=>String(r.dados.Data||'').startsWith(month),sum=a=>a.reduce((s,r)=>s+n(r.dados.Valor),0),food=sum(get('Compra de alimentos').filter(inMonth)),manual=sum(get('Financeiro').filter(r=>inMonth(r)&&r.dados.Tipo==='Despesa')),limit=n(get('Orçamento').filter(r=>r.dados['Mês']===month).at(-1)?.dados.Limite);
 const cards=QVSchedule.sources(rows).filter(r=>!r.dados.qvEncerrada).map(r=>({r,s:QVSchedule.schedule(r)})).filter(x=>x.s).sort((a,b)=>a.s.hatch.localeCompare(b.s.hatch)).slice(0,3);
 const incubation=cards.map(({r,s})=>{let day=Math.max(0,QVSchedule.days(s.start,today));return '<button class="modern-lot" data-go="'+e(r.modulo)+'"><span class="modern-lot-top"><b>'+e(QVSchedule.title(r))+'</b><span>Dia '+day+'/'+s.duration+'</span></span><progress max="'+s.duration+'" value="'+Math.min(s.duration,day)+'"></progress><small>Previsão de eclosão: '+e(QVIncubacao.fmt(s.hatch))+'</small></button>'}).join('');
 c.innerHTML='<div class="modern-welcome"><div><p class="modern-date">'+e(dateLabel)+'</p><h2>Olá, Vitor!</h2><p>Seu quintal, organizado em um só lugar.</p><button data-go="Manejo diário" class="modern-hero-btn">Ver manejo de hoje <span aria-hidden="true">→</span></button></div><img src="./quintal-icon.svg" alt="" aria-hidden="true"></div>'+
 '<div class="modern-section-head"><h3>Visão geral</h3></div><div class="modern-metrics">'+metrics.map(([m,label,v,color])=>'<button class="modern-metric metric-'+color+'" data-go="'+m+'"><span class="metric-icon">'+icon(m)+'</span><strong>'+e(v)+'</strong><span>'+e(label)+'</span></button>').join('')+'</div>'+
 '<div class="modern-section-head"><h3>Acesso rápido</h3></div><div class="modern-shortcuts">'+shortcut('Berçário','Berçário','Filhotes e compras')+shortcut('Incubação','Incubação','Nascimentos e lotes')+shortcut('Ovos','Registrar ovos','Coleta e destino')+shortcut('Alimentação','Alimentação','Estoque e consumo')+'</div>'+
 '<div class="modern-dashboard-columns"><section class="modern-panel"><div class="modern-section-head"><h3>Próximos avisos</h3><button class="modern-text-btn" data-go="Calendário">Ver todos</button></div>'+(next.length?next.map(a=>'<div class="modern-alert"><span class="alert-dot"></span><div><b>'+e(a.msg)+'</b><small>'+e(QVIncubacao.fmt(a.day))+'</small></div></div>').join(''):'<p class="modern-empty">Nenhum aviso pendente.</p>')+'</section><section class="modern-panel"><div class="modern-section-head"><h3>Incubação em andamento</h3><button class="modern-text-btn" data-go="Incubação">Ver lotes</button></div>'+(incubation||'<p class="modern-empty">Nenhuma incubação em andamento.</p>')+'</section></div>'+
 '<section class="modern-panel"><div class="modern-section-head"><h3>Orçamento do mês</h3><button class="modern-text-btn" data-go="Orçamento">Configurar</button></div><div class="modern-money"><strong>'+brl(food+manual)+'</strong><span>em despesas registradas</span></div><div class="modern-money-row"><span>Alimentação</span><b>'+brl(food)+'</b></div><div class="modern-money-row"><span>Outras despesas</span><b>'+brl(manual)+'</b></div>'+(limit?'<progress max="'+limit+'" value="'+Math.min(limit,food+manual)+'"></progress><div class="modern-money-row"><span>Saldo do orçamento</span><b>'+brl(limit-food-manual)+'</b></div>':'')+'</section>'+
 '<details class="modern-disclosure"><summary>Estatísticas de ovos e eclosão</summary><div class="modern-mini-metrics">'+[['Ovos retirados',eggTotal('Retirado do ninho')],['Choco natural',eggTotal('Deixado no ninho para choco natural')],['Ovos quebrados',eggTotal('Quebrado')],['Na chocadeira',eggTotal('Colocado na chocadeira')],['Nascidos na incubação',inc.born],['Óbitos pós-eclosão',inc.post]].map(([t,v])=>'<div><strong>'+e(v)+'</strong><span>'+e(t)+'</span></div>').join('')+'</div></details>'+
 '<details class="modern-disclosure"><summary>Detalhes da incubação e ovoscopia</summary><div id="modernIncDetails"></div></details><details class="modern-disclosure"><summary>Notificações e configurações de avisos</summary><div id="modernNotifications"></div></details>';
 bindNav(c,go);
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
g.QVModern={route,sync,shell,management,dashboard,polish,sections,slug};
})(globalThis);
