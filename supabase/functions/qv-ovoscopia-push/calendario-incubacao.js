/* Shared schedule logic: date-only arithmetic avoids timezone / DST drift. */
(function(global){
  const profiles = {
    'galinha':[21,7,14,18], 'faisao':[24,7,14,21], 'codorna':[17,5,10,14],
    'pato':[28,7,14,25], 'pato-mudo':[35,7,18,31], 'ganso':[33,7,14,25],
    'pavao':[28,7,14,25], 'peru':[28,7,14,25], 'angola':[28,7,14,25],
    'galinha-d\'angola':[28,7,14,25]
  };
  const norm = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const date = s => {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(s||'')) return null;
    const n = Date.parse(s+'T00:00:00Z');
    return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n:null;
  };
  function add(s,n){const t=date(s);return t===null||!Number.isInteger(n)?'':new Date(t+n*86400000).toISOString().slice(0,10);}
  function days(a,b){return date(a)===null||date(b)===null?NaN:Math.round((date(b)-date(a))/86400000);}
  function today(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
  function profile(d){
    const sp=norm(d.Especie||d['Espécie']),breed=norm(d['Raça']);
    const key=sp==='pato'&&(/mudo|moscov|muscovy/.test(breed))?'pato-mudo':sp;
    const p=profiles[key];
    const supplied=Number(d.Dias);
    const duration=Number.isInteger(supplied)&&supplied>=7&&supplied<=100?supplied:p?.[0];
    if(!duration)return null;
    const final=Math.min(duration-2,p?.[3]??duration-3);
    const second=Math.min(p?.[2]??14,final-1);
    const first=Math.min(p?.[1]??7,second-1);
    return {duration,first,second,final,stop:final,estimated:!p||(!d.Dias&&['pato','faisao','ganso','pavao','codorna'].includes(sp))};
  }
  const labels=['Primeira ovoscopia','Segunda ovoscopia','Última ovoscopia'];
  const eligibleEgg=d=>['Colocado na chocadeira','Chocadeira','Deixado no ninho para choco natural','Deixado no ninho'].includes(d['Destino do ovo']);
  function schedule(row){
    const d=row.dados||{}, p=profile(d);
    const start=d['Início da incubação']||d.Data;
    if(!p||date(start)===null)return null;
    const custom=d.qvDiasOvoscopia;
    const values=Array.isArray(custom)&&custom.length===3&&custom.every(Number.isInteger)&&custom[0]>=1&&custom[0]<custom[1]&&custom[1]<custom[2]&&custom[2]<p.duration?custom:[p.first,p.second,p.final];
    const checks=d.qvOvoscopias||{};
    return {start,duration:p.duration,stop:add(start,p.stop),hatch:add(start,p.duration),estimated:p.estimated,events:labels.map((label,i)=>({key:String(i+1),label,offset:values[i],day:add(start,values[i]),done:checks[i+1]||null}))};
  }
  function sources(rows){
    const lots=rows.filter(x=>x.modulo==='Incubação');
    const eggs=rows.filter(x=>x.modulo==='Ovos'&&eligibleEgg(x.dados||{})&&!lots.some(l=>x.dados['Vínculo de incubação']===l.id||(x.dados.Lote&&lots.filter(z=>z.dados.Código===x.dados.Lote).length===1&&l.dados.Código===x.dados.Lote)));
    return [...lots,...eggs];
  }
  function title(row){let d=row.dados||{};return [row.modulo==='Incubação'?d.Código:d['Raça'],d['Espécie'],d['Marca da chocadeira'],d.Quantidade?d.Quantidade+' ovos':null].filter(Boolean).join(' · ')||'Incubação';}
  function events(rows,day=today()){
    return sources(rows).flatMap(row=>{
      const s=schedule(row);if(!s||row.dados.qvEncerrada||day>add(s.hatch,2))return [];
      return s.events.filter(e=>!e.done).map(e=>({...e,id:row.id+'-'+e.key,msg:e.label+' — '+title(row),sourceId:row.id}));
    }).sort((a,b)=>a.day.localeCompare(b.day)||a.msg.localeCompare(b.msg));
  }
  global.QVSchedule={profiles,add,days,today,profile,schedule,sources,title,events,eligibleEgg,labels};
})(globalThis);

