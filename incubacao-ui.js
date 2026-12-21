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
      panel.querySelector('.qv-preview').innerHTML=link?.value?'<p>O calendário será acompanhado no lote vinculado.</p>':s&&valid?s.events.map(e=>'<p><b>'+safe(e.label)+'</b> · '+fmt(e.day)+' ('+e.offset+'º dia)</p>').join('')+'<small>Eclosão estimada: '+fmt(s.hatch)+'. Confirme a duração adequada para a espécie/raça.</small>':'<small>Informe a data inicial e a duração para calcular as datas.</small>';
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
  function card(row,compact=false){
    const d=row.dados||{},s=Q.schedule(row),now=today();
    if(!s)return `<div class="qv-cal"><b>Calendário de ovoscopia</b><p>Edite o registro e informe a data de início da incubação e a duração.</p></div>`;
    const passed=Math.max(0,Math.min(s.duration,Q.days(s.start,now)));
    return `<div class="qv-cal" data-qv-cal="${safe(row.id)}"><h3>${compact?'Ovoscopias':safe(Q.title(row))}</h3><p>Início: <b>${fmt(s.start)}</b> · Dia ${passed} de ${s.duration}</p><progress max="${s.duration}" value="${passed}"></progress>
    ${s.events.map(e=>{let status=e.done?'Realizada em '+fmt(e.done.date):d.qvEncerrada?'Encerrada':e.day<now?'Pendente · data já passou':e.day===now?'Realizar hoje':e.day===Q.add(now,1)?'Amanhã':'Programada';return `<div class="qv-stage"><div><b>${e.label}</b><span>${fmt(e.day)} · ${e.offset}º dia</span><small class="${e.done?'qv-done':e.day<now?'qv-past':'qv-status'}">${status}</small>${e.done?`<small>${safe(e.done.result)}${e.done.notes?' · '+safe(e.done.notes):''}</small>${/^data:image\/jpeg;base64,/.test(e.done.photo||'')?`<img alt="Foto da ovoscopia" src="${safe(e.done.photo)}">`:''}`:''}</div><button type="button" data-qv-stage="${e.key}">${e.done?'Editar': 'Registrar'}</button></div>`}).join('')}
    <small>Eclosão prevista: ${fmt(s.hatch)}${d.Método==='Natural'||(row.modulo==='Ovos'&&!['Colocado na chocadeira','Chocadeira'].includes(d['Destino do ovo']))?'':' · Suspensão da rolagem: '+fmt(s.stop)}</small>
    <p><button type="button" class="qv-secondary" data-qv-export>Calendário do celular</button><button type="button" class="qv-secondary" data-qv-close>${d.qvEncerrada?'Reabrir incubação':'Encerrar incubação'}</button></p><div data-qv-editor></div></div>`;
  }
  function exportEvents(row){
    const s=Q.schedule(row);if(!s)return;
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
      el.querySelector('[data-qv-export]').onclick=()=>exportEvents(row);
      el.querySelector('[data-qv-close]').onclick=async e=>{if(!confirm(d.qvEncerrada?'Reabrir esta incubação?':'Encerrar esta incubação e suspender seus avisos?'))return;e.target.disabled=true;const z=await db.from('registros').update({dados:{...d,qvEncerrada:!d.qvEncerrada}}).eq('id',row.id);if(z.error){alert(z.error.message);e.target.disabled=false}else reload()};
      el.querySelectorAll('[data-qv-stage]').forEach(b=>b.onclick=()=>{
        const event=s.events.find(x=>x.key===b.dataset.qvStage),old=event.done||{},editor=el.querySelector('[data-qv-editor]');
        editor.innerHTML=`<form><h3>${safe(event.label)}</h3><label>Data realizada<input type="date" name="date" max="${today()}" required value="${safe(old.date||today())}"></label><label>Resultado<select name="result" required><option value="">Selecione</option>${results.map(r=>'<option '+(old.result===r?'selected':'')+'>'+r+'</option>').join('')}</select></label><label>Observações<textarea name="notes" rows="3" placeholder="Quantidade de ovos e resultado de cada um">${safe(old.notes)}</textarea></label><label>Foto (opcional)<input type="file" accept="image/*" name="photo"></label><button type="submit">Salvar ovoscopia</button><button type="button" data-cancel>Cancelar</button>${event.done?'<button type="button" data-undo>Marcar pendente</button>':''}</form>`;
        const form=editor.querySelector('form');
        form.querySelector('[data-cancel]').onclick=()=>editor.replaceChildren();
        const save=async(checks)=>{const z=await db.from('registros').update({dados:{...d,qvOvoscopias:checks}}).eq('id',row.id);if(z.error)throw new Error(z.error.message);reload()};
        form.querySelector('[data-undo]')?.addEventListener('click',async()=>{if(!confirm('Restaurar o status pendente?'))return;try{const checks={...d.qvOvoscopias};delete checks[event.key];await save(checks)}catch(e){alert(e.message)}});
        form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector('button[type=submit]');btn.disabled=true;try{const vals=Object.fromEntries(new FormData(form));vals.photo=vals.photo?.size?await photo(vals.photo):old.photo||'';await save({...d.qvOvoscopias,[event.key]:vals})}catch(e){alert('Não foi possível salvar: '+e.message);btn.disabled=false}};
        editor.scrollIntoView({behavior:'smooth',block:'nearest'});
      });
    });
  }
  function renderList(c,rows,db,reload){setup();const all=Q.sources(rows);const p=document.createElement('section');p.className='qv-cal-list';p.innerHTML='<h2>Calendário de ovoscopia</h2><p>As datas são calculadas pelo início de cada incubação. Registre cada etapa para interromper os respectivos avisos.</p>'+all.map(r=>card(r)).join('');if(!all.length)p.innerHTML+='<p>Nenhuma incubação cadastrada.</p>';c.prepend(p);bind(p,rows,db,reload);}
  return {prepare,clean,card,bind,renderList,fmt};
})();
