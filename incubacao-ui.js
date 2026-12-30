/* Ovoscopia cards, per-record results, and notification opt-in. */
const QVIncubacao=(()=>{
  const Q=QVSchedule;
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=s=>s?s.split('-').reverse().join('/'):'—';
  const results=['Desenvolvimento observado','Sem desenvolvimento visível','Desenvolvimento interrompido','Inconclusivo','Resultados variados'];
  const today=()=>Q.today();
  const css=`
  .qv-cal{margin:12px 0;padding:14px;border:1px solid #d6e0d0;border-radius:14px;background:#f7faf5;color:#294b37}
  .qv-cal h3{margin:0 0 8px;font-size:1.05rem}.qv-cal p{margin:6px 0}.qv-cal small{display:block;color:#526753}
  .qv-stage{border-top:1px solid #d6e0d0;display:flex;align-items:center;gap:10px;justify-content:space-between;padding:12px 0}
  .qv-stage b{font-size:.95rem}.qv-stage span{display:block;font-size:.95rem}.qv-stage button{font-size:.85rem;padding:8px 10px;margin:0;flex-shrink:0}
  .qv-status{font-weight:600;color:#875720}.qv-done{color:#3a7048}.qv-past{color:#a34130}.qv-cal progress{width:100%;accent-color:#52794d;height:10px}
  .qv-cal img{max-width:160px;max-height:120px;border-radius:8px;display:block;margin:8px 0}.qv-inline{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.qv-inline input{min-width:0}
  .qv-cal form{border-top:1px solid #d6e0d0;margin-top:8px;padding-top:8px}.qv-cal label{font-size:.9rem}.qv-cal button.qv-secondary{background:#e3ecdf;color:#294b37}.qv-cal button:disabled{opacity:.6}

  .qv-closed-history{border-top:1px solid #d6e0d0;margin-top:14px;padding-top:14px}.qv-closed-history summary{font-weight:650;cursor:pointer;padding:8px 0}.qv-outcome{padding:12px;border:1px solid #cbdac7;background:white;border-radius:12px;margin-top:12px}
  .qv-outcome h4{margin:0 0 8px;font-size:1rem}.qv-outcome-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.qv-outcome-grid div{background:#f0f5ee;border-radius:9px;padding:9px;min-width:0}.qv-outcome-grid strong{display:block;font-size:1.2rem;color:#294b37}.qv-outcome-grid small{font-size:.8rem}.qv-outcome-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.qv-outcome-actions button{margin:0;flex:1;min-height:44px;font-size:.9rem}.qv-outcome-form label{display:block;font-weight:550}.qv-outcome-form input{margin-bottom:9px}.qv-outcome-form .qv-outcome-grid label{font-size:.85rem}.qv-outcome-form .qv-outcome-grid input{margin:5px 0 0}.qv-outcome-form .qv-outcome-grid{margin-bottom:12px}.qv-outcome-form [aria-live]{padding:9px;background:#e3ecdf;border-radius:8px;font-size:.9rem}

  .qv-overview{padding:16px;margin:0 0 14px;background:#fff;border:1px solid #d6e0d0;border-radius:18px;color:#294b37;box-shadow:0 3px 12px #294b370a}
  .qv-overview-title{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:4px;margin-bottom:14px}.qv-overview-title h2{font-size:1.25rem;line-height:1.2;margin:0}.qv-overview-title>span{font-size:.8rem;color:#65776a}
  .qv-overview-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.qv-overview-stat{min-width:0;display:flex;flex-direction:column;gap:4px;background:#f1f5ef;border:1px solid #e2e9df;border-radius:13px;padding:12px}.qv-overview-stat>span{font-weight:650;font-size:.86rem;line-height:1.3}.qv-overview-stat strong{font-size:2rem;line-height:1.1;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.qv-overview-stat small{font-size:.76rem;color:#536c59;line-height:1.35}.qv-overview-active{background:#e3ebd9;border-color:#c9d9bf}.qv-overview-death{background:#f7eeeb;border-color:#eddad4;color:#914b3e}.qv-overview-death small{color:#79574e}
  .qv-overview-detail{margin-top:14px;border-top:1px solid #e2e9df}.qv-overview-detail>div{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #edf0ea;font-size:.88rem}.qv-overview-detail b{font-variant-numeric:tabular-nums}.qv-overview-note{font-size:.8rem;line-height:1.45;color:#65776a;margin:12px 0 0}
  `;
  function setup(){if(!document.getElementById('qv-inc-css')){const s=document.createElement('style');s.id='qv-inc-css';s.textContent=css;document.head.append(s);}}
  function prepare(form, row, kind, rows){
    setup();
    const d=row?.dados||{};
    const sp=form.elements.namedItem('Espécie'),dt=form.elements.namedItem('Data'),duration=form.elements.namedItem('Dias');
    if(!sp||!dt)return;
    if(kind==='Incubação'){
      dt.closest('label').firstChild.textContent='Início da incubação';
      if(!dt.value)dt.value=today();
      duration.min='7';duration.max='100';duration.step='1';
    }
    let panel=document.createElement('section');panel.className='qv-cal';
    panel.innerHTML=`<h3>Calendário de ovoscopia</h3>${kind==='Ovos'?'<label>Início da incubação<input type="date" name="Início da incubação"></label><small>Informe o dia em que colocou os ovos para incubar (não a data da coleta).</small><label>Duração da incubação (dias)<input type="number" min="7" max="100" step="1" name="Dias"></label><label>Vincular a um lote já cadastrado (opcional)<select name="Vínculo de incubação"><option value="">Não vincular</option></select></label>':''}<label><input type="checkbox" name="qvCustom" style="width:auto"> Personalizar dias de ovoscopia</label><div class="qv-inline" hidden><label>1ª<input type="number" name="qvDia1" min="1" max="99" step="1"></label><label>2ª<input type="number" name="qvDia2" min="2" max="99" step="1"></label><label>Última<input type="number" name="qvDia3" min="3" max="99" step="1"></label></div><div class="qv-preview" aria-live="polite"></div>`;
    form.querySelector('button[type=submit],button').before(panel);
    const dField=form.elements.namedItem('Dias'),start=form.elements.namedItem('Início da incubação')||dt,link=form.elements.namedItem('Vínculo de incubação'),custom=form.elements.namedItem('qvCustom'),fields=[1,2,3].map(i=>form.elements.namedItem('qvDia'+i));
    if(start!==dt){start.value=d['Início da incubação']||dt.value;link.append(...rows.filter(r=>r.modulo==='Incubação').map(r=>new Option(Q.title(r)+' · '+fmt(r.dados.Data),r.id)));link.value=d['Vínculo de incubação']||'';}
    if(d.Dias)dField.value=d.Dias;
    custom.checked=Array.isArray(d.qvDiasOvoscopia);
    fields.forEach((f,i)=>f.value=custom.checked?d.qvDiasOvoscopia[i]:'');
    const snapshot=()=>Object.fromEntries(new FormData(form));
    function sync(resetDuration=false){
      const data=snapshot(),active=kind==='Incubação'||Q.eligibleEgg(data);
      panel.hidden=!active;panel.style.display=active?'block':'none';
      if(start!==dt){for(const f of [start,dField,link])f.disabled=!active;start.required=active;}
      custom.disabled=!active;fields.forEach(f=>{f.disabled=!active||!custom.checked;f.required=active&&custom.checked});
      panel.querySelector('.qv-inline').hidden=!(active&&custom.checked);panel.querySelector('.qv-inline').style.display=active&&custom.checked?'grid':'none';
      if(!active)return;
      if(resetDuration||!dField.value){const p=Q.profile({...data,Dias:''});dField.value=p?.duration||'';}
      if(start!==dt)dField.required=true;
      const p=Q.profile(snapshot());
      if(custom.checked&&p)fields.forEach((f,i)=>{if(!f.value)f.value=[p.first,p.second,p.final][i];});
      const values=fields.map(f=>Number(f.value));
      const valid=!custom.checked||p&&values[0]>=1&&values[0]<values[1]&&values[1]<values[2]&&values[2]<=p.stop;
      fields[2].setCustomValidity(valid?'':'Informe três dias crescentes, até o dia de suspensão da rolagem.');
      const s=Q.schedule({dados:{...snapshot(),qvDiasOvoscopia:custom.checked&&valid?values:null}});
      panel.querySelector('.qv-preview').innerHTML=link?.value?'<p>O calendário será acompanhado no lote vinculado.</p>':s&&valid?'<div class="qv-plan">'+s.events.map((e,i)=>'<div><i>'+[1,2,3][i]+'</i><span><b>'+safe(e.label)+'</b><small>Dia '+e.offset+'</small></span><strong>'+fmt(e.day).slice(0,5)+'</strong></div>').join('')+'</div><p class="qv-data-note">Eclosão estimada: <b>'+fmt(s.hatch)+'</b>. Confirme a duração adequada para a espécie/raça.</p>':'<small>Informe a data inicial e a duração para calcular as datas.</small>';
    }
    sp.addEventListener('change',()=>sync(true));
    form.elements.namedItem('Raça')?.addEventListener('change',()=>{if(!row?.dados?.Dias)sync(true)});
    dt.addEventListener('change',()=>{if(start!==dt&&!row?.dados?.['Início da incubação'])start.value=dt.value;sync()});
    form.addEventListener('input',e=>{if(e.target!==sp&&e.target!==dt)sync()});
    form.addEventListener('change',e=>{if(e.target!==sp&&e.target!==dt)sync()});
    sync();
  }
  function clean(d,form,kind){
    if(!form.elements.namedItem('qvCustom'))return;
    const active=kind==='Incubação'||Q.eligibleEgg(d);
    if(active&&form.elements.namedItem('qvCustom').checked)d.qvDiasOvoscopia=[1,2,3].map(i=>Number(form.elements.namedItem('qvDia'+i).value));
    else if(active)delete d.qvDiasOvoscopia;
    for(const k of ['qvCustom','qvDia1','qvDia2','qvDia3'])delete d[k];
    if(active&&kind==='Ovos'&&!d['Vínculo de incubação'])delete d['Vínculo de incubação'];
  }

  const outcomeFields=[['vivos','Nascidos vivos (sobreviventes)'],['pos','Morreram após nascer'],['embriao','Morreram dentro do ovo'],['inferteis','Ovos inférteis'],['perdas','Ovos quebrados ou descartados'],['desconhecidos','Resultado desconhecido']];
  const amount=d=>Math.max(0,Math.floor(Number(d.Quantidade)||0));
  const counted=o=>outcomeFields.reduce((n,[k])=>n+(Number(o?.[k])||0),0);

  // Only count canonical incubation sources. Linked egg records are already represented by their lot.
  function overviewStats(rows){
    const sources=Q.sources(rows);
    const result={total:0,incubating:0,born:0,alive:0,post:0,embryo:0,legacyDead:0,infertile:0,discarded:0,unknown:0,pendingClosed:0,active:0,closed:0,legacyLots:0,withResult:0};
    const n=v=>Number.isSafeInteger(Number(v))&&Number(v)>0?Number(v):0;
    const births=rows.filter(r=>r.modulo==='Nascimento');
    for(const row of sources){
      const d=row.dados||{},total=n(d.Quantidade);let o=d.qvResultado;
      let legacyDead=0;
      // Prefer the newer outcome snapshot; use old Nascimento entries only for uniquely identified lots without a snapshot.
      if(!o&&row.modulo==='Incubação'&&d.Código&&sources.filter(x=>x.modulo==='Incubação'&&String(x.dados?.Código)===String(d.Código)).length===1){
        const hist=births.filter(x=>String(x.dados?.Lote??'')===String(d.Código));
        if(hist.length){o={vivos:hist.reduce((a,x)=>a+n(x.dados?.Vivos),0)};legacyDead=hist.reduce((a,x)=>a+n(x.dados?.['Sem vida']),0);result.legacyLots++;}
      }
      const alive=n(o?.vivos),post=n(o?.pos),embryo=n(o?.embriao),infertile=n(o?.inferteis),discarded=n(o?.perdas),unknown=n(o?.desconhecidos);
      const classified=alive+post+embryo+legacyDead+infertile+discarded+unknown;
      result.total+=total;result.alive+=alive;result.born+=alive+post;result.post+=post;result.embryo+=embryo;result.legacyDead+=legacyDead;result.infertile+=infertile;result.discarded+=discarded;result.unknown+=unknown;
      if(o)result.withResult++;
      const remaining=Math.max(0,total-classified);
      if(d.qvEncerrada){result.closed++;result.pendingClosed+=remaining;}else{result.active++;result.incubating+=remaining;}
    }
    result.deaths=result.post+result.embryo+result.legacyDead;
    return result;
  }
  function outcomeParts(o,total,closed=false){
    const n=k=>Math.max(0,Number.isFinite(Number(o?.[k]))?Number(o[k]):0);
    const items=[
      {key:'alive',label:'Sobreviventes',short:'Vivos',value:n('vivos')},
      {key:'post',label:'Óbito após nascer',short:'Após nascer',value:n('pos')},
      {key:'embryo',label:'Óbito dentro do ovo',short:'Dentro do ovo',value:n('embriao')},
      {key:'infertile',label:'Inférteis',short:'Inférteis',value:n('inferteis')},
      {key:'discarded',label:'Quebrados ou descartados',short:'Perdas',value:n('perdas')},
      {key:'unknown',label:'Desfecho desconhecido',short:'Desconhecido',value:n('desconhecidos')},
      {key:'pending',label:closed?'Sem desfecho registrado':'Aguardando resultado',short:'Sem desfecho',value:Math.max(0,total-counted(o))}
    ];
    return items;
  }
  function renderOverview(c,rows){
    setup();
    const existing=c.querySelector('.qv-overview');if(existing)existing.remove();
    const a=overviewStats(rows),p=document.createElement('section');p.className='qv-overview qv-overview-v2';p.setAttribute('aria-label','Visão geral da incubação');
    const num=x=>x.toLocaleString('pt-BR');
    const parts=[{key:'incubating',label:'Em incubação',value:a.incubating},{key:'alive',label:'Sobreviventes registrados',short:'Vivos',value:a.alive},{key:'post',label:'Óbito após nascer',short:'Após nascer',value:a.post},{key:'embryo',label:'Óbito dentro do ovo',short:'Dentro do ovo',value:a.embryo},{key:'legacy',label:'Sem vida (histórico)',short:'Histórico',value:a.legacyDead},{key:'infertile',label:'Inférteis',value:a.infertile},{key:'discarded',label:'Quebrados ou descartados',short:'Perdas',value:a.discarded},{key:'unknown',label:'Sem desfecho conhecido',short:'Sem desfecho',value:a.unknown+a.pendingClosed}];
    p.innerHTML='<div class="qv-overview-title"><div><h2>Incubação</h2><small>Todos os lotes</small></div><span class="qv-pill qv-pill-green">'+a.active+' '+(a.active===1?'lote ativo':'lotes ativos')+'</span></div><div class="qv-overview-hero"><div><small>Ovos em incubação</small><strong>'+num(a.incubating)+'</strong><span>'+num(a.total)+' ovos no histórico</span></div><div class="qv-overview-pair"><div><small>Eclodiram</small><b>'+num(a.born)+'</b></div><div><small>Óbitos</small><b>'+num(a.deaths)+'</b></div></div></div><div class="qv-chart-title"><h3>Resultado dos ovos</h3><small>Toque em uma categoria</small></div>'+QVVisual.distribution(parts,{centerValue:num(a.total),centerLabel:'Ovos registrados'})+
    '<p class="qv-overview-note">'+(a.withResult?'O gráfico mostra os desfechos registrados, sem contar o mesmo ovo duas vezes. Eclodiram inclui filhotes que morreram após nascer.':'Os gráficos serão preenchidos quando os resultados forem registrados.')+(a.legacyLots?' Registros antigos podem não confirmar a sobrevivência atual.':'')+(QVVisual.distributionData(parts).total>a.total?' Existem quantidades históricas acima do total de ovos; confira os lotes.':'')+'</p>';
    c.prepend(p);QVVisual.bindDistribution(p);
  }
  function outcomeCard(row){
    const d=row.dados||{},o=d.qvResultado,total=amount(d),born=Number(o?.vivos||0)+Number(o?.pos||0);
    const pct=total?((born*100)/total).toFixed(1).replace(/,0$/,'').replace('.0','').replace('.',',')+'%':'—';
    return '<div class="qv-outcome qv-outcome-v2"><div class="qv-chart-title"><h4>Resultado da incubação</h4><span class="qv-pill '+(d.qvEncerrada?'qv-pill-green':'qv-pill-neutral')+'">'+(d.qvEncerrada?'Encerrada':'Em acompanhamento')+'</span></div>'+
      (o?'<div class="qv-result-summary"><div><small>Taxa de eclosão</small><strong>'+pct+'</strong></div><div><small>Ovos com resultado</small><b>'+counted(o)+' <small>de '+total+'</small></b></div></div>'+QVVisual.distribution(outcomeParts(o,total,!!d.qvEncerrada),{centerValue:String(total),centerLabel:'Ovos no lote'})+(counted(o)>total?'<p class="qv-data-note">A soma dos resultados excede o total neste registro. Confira as quantidades.</p>':'')+(o.nascimento||o.obito?'<div class="qv-result-dates">'+(o.nascimento?'<div><small>Nascimento</small><b>'+fmt(o.nascimento)+'</b></div>':'')+(o.obito?'<div><small>Último óbito</small><b>'+fmt(o.obito)+'</b></div>':'')+'</div>':'')+(o.notas?'<p class="qv-data-note">'+safe(o.notas)+'</p>':''):'<p class="qv-data-note">Nenhum resultado registrado. Quando nascerem, informe o resultado para atualizar o berçário.</p>')+
      '<div class="qv-outcome-actions"><button type="button" data-qv-result>'+(o?'Editar resultado':'Registrar resultado')+'</button><button type="button" class="qv-secondary" data-qv-close>'+(d.qvEncerrada?'Reabrir incubação':'Encerrar incubação')+'</button></div></div>';
  }
  function showEditor(editor){if(typeof editor.showModal==='function'){if(!editor.open)editor.showModal()}else{editor.setAttribute('open','');editor.scrollIntoView({behavior:'smooth',block:'nearest'})}}
  function closeEditor(editor){if(typeof editor.close==='function'&&editor.open)editor.close();else editor.removeAttribute('open');editor.replaceChildren()}
  function editOutcome(el,row,db,reload,closing=false){
    const d=row.dados||{},old=d.qvResultado||{},total=amount(d),editor=el.querySelector('[data-qv-editor]');
    editor.innerHTML='<form class="qv-outcome-form"><h3>'+(closing?'Encerrar incubação':'Registrar resultado')+'</h3><p>'+total+' ovos no lote. Informe o resultado de cada grupo; aves que morreram após nascer não entram em sobreviventes. Os nascimentos entram automaticamente no berçário.</p><div class="qv-outcome-grid">'+outcomeFields.map(([k,label])=>'<label>'+label+'<input name="'+k+'" type="number" min="0" max="'+total+'" step="1" inputmode="numeric" required value="'+safe(old[k]??0)+'"></label>').join('')+'</div><p aria-live="polite"></p><label>Data do nascimento (opcional)<input name="nascimento" type="date" max="'+today()+'" value="'+safe(old.nascimento||'')+'"></label><label>Data do último óbito após nascimento (opcional)<input name="obito" type="date" max="'+today()+'" value="'+safe(old.obito||'')+'"></label><label>Observações<textarea name="notas" rows="3" placeholder="Detalhes da eclosão, perdas ou cuidados">'+safe(old.notas||'')+'</textarea></label><div class="qv-outcome-actions">'+(closing?'<button type="submit" value="close">Salvar e encerrar</button>':'<button type="submit" value="save">Salvar resultado</button>'+(!d.qvEncerrada?'<button type="submit" value="close" class="qv-secondary">Salvar e encerrar</button>':''))+'<button type="button" class="qv-secondary" data-cancel>Cancelar</button></div></form>';
    const form=editor.querySelector('form'),read=()=>{const data=Object.fromEntries(new FormData(form));for(const [key] of outcomeFields)data[key]=Number(data[key]||0);return data};
    function update(){const n=counted(read()),p=form.querySelector('[aria-live]');p.textContent=n>total?'Quantidade excede o total em '+(n-total)+' ovo(s).':n+' de '+total+' registrados · '+(total-n)+' sem resultado';p.style.color=n>total?'#a34130':'';}
    form.addEventListener('input',update);update();
    form.querySelector('[data-cancel]').onclick=()=>closeEditor(editor);
    form.onsubmit=async e=>{e.preventDefault();const o=read(),n=counted(o),close=closing||e.submitter?.value==='close'||!!d.qvEncerrada;
      if(!total||!outcomeFields.every(([k])=>Number.isSafeInteger(o[k])&&o[k]>=0)||n>total)return alert('Confira as quantidades: elas não podem ultrapassar os ovos do lote.');
      if(close&&n!==total)return alert('Para encerrar, registre os '+total+' ovos. Use Resultado desconhecido quando não souber o que aconteceu.');
      if(o.obito&&!o.pos)return alert('Informe a quantidade de aves que morreram após nascer ou retire a data de óbito.');
      if(o.obito&&o.nascimento&&o.obito<o.nascimento)return alert('A data do óbito não pode ser anterior ao nascimento.');
      if(o.nascimento&&!o.vivos&&!o.pos)return alert('Informe os nascimentos ou retire a data de nascimento.');
      const btns=form.querySelectorAll('button');btns.forEach(b=>b.disabled=true);
      try{const z=await db.rpc('qv_save_incubation_outcome',{p_id:row.id,p_expected:d.qvResultado??null,p_outcome:{...o,atualizado:today()},p_closed:close});if(z.error)throw z.error;reload()}catch(err){alert('Não foi possível salvar: '+err.message);btns.forEach(b=>b.disabled=false)}
    };
    showEditor(editor);
  }
  function card(row,compact=false){
    const d=row.dados||{},s=Q.schedule(row),now=today();
    if(!s)return '<div class="qv-cal"><b>Calendário de ovoscopia</b><p>Edite o registro e informe a data de início da incubação e a duração.</p></div>';
    const passed=Math.max(0,Math.min(s.duration,Q.days(s.start,now))),pct=Math.round(100*passed/s.duration);
    const done=s.events.filter(e=>e.done).length,late=now>s.hatch&&!d.qvEncerrada;
    const rolling=d.Método!=='Natural'&&(row.modulo!=='Ovos'||['Colocado na chocadeira','Chocadeira'].includes(d['Destino do ovo']));
    const dates='<div class="qv-dates"><div><span>Início</span><b>'+fmt(s.start)+'</b></div>'+(rolling?'<div><span>Parar rolagem</span><b>'+fmt(s.stop)+'</b></div>':'')+'<div><span>Eclosão prevista</span><b>'+fmt(s.hatch)+'</b></div></div>';
    const tiles=s.events.map((e,i)=>{
      const status=e.done?'Realizada':d.qvEncerrada?'Encerrada':e.day<now?'Atrasada':e.day===now?'Hoje':e.day===Q.add(now,1)?'Amanhã':'Prevista';
      const tone=e.done?'done':d.qvEncerrada?'closed':e.day<now?'late':e.day===now?'now':'pending';
      const label=['1ª ovoscopia','2ª ovoscopia','Última'][i];
      const desc=e.done?'Realizada em '+fmt(e.done.date)+' · '+String(e.done.result||'Resultado registrado'):status+' · '+fmt(e.day);
      return '<button type="button" class="qv-ovoscopy-step '+tone+'" data-qv-stage="'+safe(e.key)+'" aria-label="'+safe(e.label+', dia '+e.offset+', '+desc+(e.done?', editar':', registrar'))+'"><div class="qv-step-icon" aria-hidden="true">'+(e.done?'✓':tone==='late'?'!':tone==='closed'?'–':i+1)+'</div><b>'+label+'</b><span>Dia '+e.offset+' · '+fmt(e.day).slice(0,5)+'</span><small class="qv-step-status">'+status+'</small><span class="qv-step-action">'+(e.done?'Ver registro':'Registrar')+' ›</span></button>';
    }).join('');
    const available=!d.qvEncerrada&&s.events.some(e=>!e.done&&e.day>=now);
    return '<div class="qv-cal qv-cal-v2" data-qv-cal="'+safe(row.id)+'"><div class="qv-cal-title"><h3>'+(compact?'Acompanhamento':safe(Q.title(row)))+'</h3><span class="qv-pill '+(d.qvEncerrada?'qv-pill-green':late?'qv-pill-amber':'qv-pill-neutral')+'">'+(d.qvEncerrada?'Encerrada':late?'Prazo previsto passou':'Em andamento')+'</span></div><div class="qv-inc-progress"><div><small>Período previsto</small><strong>Dia '+passed+' <span>de '+s.duration+'</span></strong><small>'+pct+'% do tempo previsto</small></div><div class="qv-inc-ring" style="--p:'+pct+'%" role="img" aria-label="'+pct+' por cento do período previsto"><b>'+pct+'%</b></div>'+QVVisual.progress(passed,s.duration)+'</div>'+dates+'<div class="qv-chart-title"><h4>Ovoscopias</h4><span class="qv-pill qv-pill-neutral">'+done+'/'+s.events.length+' realizadas</span></div><div class="qv-ovoscopy-steps" aria-label="Etapas de ovoscopia">'+tiles+'</div>'+(available?'<button type="button" class="qv-secondary qv-export-new" data-qv-export>＋ &nbsp;Adicionar avisos ao calendário</button>':'')+
    outcomeCard(row)+'<dialog class="qv-inc-editor" data-qv-editor></dialog></div>';
  }
  function exportEvents(row){
    const s=Q.schedule(row);if(!s||row.dados.qvEncerrada)return alert('Esta incubação está encerrada. Reabra para exportar avisos.');
    const clean=v=>String(v).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/[,;]/g,'\\$&');
    const events=s.events.filter(e=>!e.done&&e.day>=today());
    if(!events.length)return alert('Não há ovoscopias futuras pendentes neste registro.');
    const now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Quintal do Vitor//Ovoscopias//PT-BR','CALSCALE:GREGORIAN'];
    for(const e of events){const date=e.day.replace(/-/g,'');lines.push('BEGIN:VEVENT','UID:'+row.id+'-'+e.key+'@quintal-do-vitor','DTSTAMP:'+now,'DTSTART:'+date+'T110000Z','DTEND:'+date+'T111500Z','SUMMARY:'+clean(e.label+' — '+Q.title(row)),'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-P1D','DESCRIPTION:Ovoscopia amanhã','END:VALARM','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:Realizar ovoscopia hoje','END:VALARM','END:VEVENT');}
    lines.push('END:VCALENDAR');const url=URL.createObjectURL(new Blob([lines.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='ovoscopias-quintal.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function photo(file){
    if(!file)return '';
    const url=URL.createObjectURL(file),img=new Image();
    try{img.src=url;await img.decode();const cv=document.createElement('canvas'),scale=Math.min(1,720/Math.max(img.width,img.height));cv.width=Math.max(1,Math.round(img.width*scale));cv.height=Math.max(1,Math.round(img.height*scale));cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',.7);}finally{URL.revokeObjectURL(url);}
  }
  function bind(container,rows,db,reload){
    setup();
    container.querySelectorAll('[data-qv-cal]').forEach(el=>{
      const row=rows.find(x=>String(x.id)===el.dataset.qvCal);if(!row)return;
      const d=row.dados,s=Q.schedule(row);
      const exportBtn=el.querySelector('[data-qv-export]');if(exportBtn)exportBtn.onclick=()=>exportEvents(row);QVVisual.bindDistribution(el);
      el.querySelector('[data-qv-result]').onclick=()=>editOutcome(el,row,db,reload); el.querySelector('[data-qv-close]').onclick=async e=>{if(!d.qvEncerrada){editOutcome(el,row,db,reload,true);return}if(!confirm('Reabrir esta incubação e retomar os avisos?'))return;e.target.disabled=true;try{const z=await db.from('registros').update({dados:{...d,qvEncerrada:false}}).eq('id',row.id);if(z.error)throw z.error;reload()}catch(err){alert(err.message);e.target.disabled=false}};
      el.querySelectorAll('[data-qv-stage]').forEach(b=>b.onclick=()=>{
        const event=s.events.find(x=>x.key===b.dataset.qvStage),old=event.done||{},editor=el.querySelector('[data-qv-editor]');
        editor.innerHTML=`<form><h3>${safe(event.label)}</h3><label>Data realizada<input type="date" name="date" max="${today()}" required value="${safe(old.date||today())}"></label><label>Resultado<select name="result" required><option value="">Selecione</option>${results.map(r=>'<option '+(old.result===r?'selected':'')+'>'+r+'</option>').join('')}</select></label><label>Observações<textarea name="notes" rows="3" placeholder="Quantidade de ovos e resultado de cada um">${safe(old.notes)}</textarea></label>${/^data:image\/jpeg;base64,/.test(old.photo||'')?`<img class="qv-ovoscopy-photo" src="${safe(old.photo)}" alt="Foto registrada na ovoscopia">`:''}<label>Foto (opcional)<input type="file" accept="image/*" name="photo"></label><button type="submit">Salvar ovoscopia</button><button type="button" data-cancel>Cancelar</button>${event.done?'<button type="button" data-undo>Marcar pendente</button>':''}</form>`;
        const form=editor.querySelector('form');
        form.querySelector('[data-cancel]').onclick=()=>closeEditor(editor);
        const save=async(checks)=>{const z=await db.from('registros').update({dados:{...d,qvOvoscopias:checks}}).eq('id',row.id);if(z.error)throw new Error(z.error.message);reload()};
        form.querySelector('[data-undo]')?.addEventListener('click',async()=>{if(!confirm('Restaurar o status pendente?'))return;try{const checks={...d.qvOvoscopias};delete checks[event.key];await save(checks)}catch(e){alert(e.message)}});
        form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector('button[type=submit]');btn.disabled=true;try{const vals=Object.fromEntries(new FormData(form));vals.photo=vals.photo?.size?await photo(vals.photo):old.photo||'';await save({...d.qvOvoscopias,[event.key]:vals})}catch(e){alert('Não foi possível salvar: '+e.message);btn.disabled=false}};
        showEditor(editor);
      });
    });
  }
  function renderList(c,rows,db,reload){setup();const all=Q.sources(rows),active=all.filter(r=>!r.dados.qvEncerrada),closed=all.filter(r=>r.dados.qvEncerrada);const p=document.createElement('section');p.className='qv-cal-list';p.innerHTML='<h2>Incubação e ovoscopia</h2>'+active.map(r=>card(r)).join('')+(!active.length?'<p>Nenhuma incubação em andamento.</p>':'')+(closed.length?'<details class="qv-closed-history"><summary>Incubações encerradas ('+closed.length+')</summary>'+closed.map(r=>card(r)).join('')+'</details>':'');c.prepend(p);bind(p,rows,db,reload);renderOverview(c,rows);}
  return {prepare,clean,card,bind,renderList,renderOverview,overviewStats,outcomeParts,fmt};
})();

