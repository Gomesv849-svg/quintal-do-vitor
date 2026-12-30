const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const path=require('node:path');
(async()=>{
 const server=spawn('python',['-m','http.server','8765','--bind','127.0.0.1'],{cwd:path.resolve(__dirname,'..'),stdio:'ignore'});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 // The real persistent database RPCs are tested separately with an isolated rollback.
 await page.route('https://cdn.jsdelivr.net/**',route=>route.fulfill({contentType:'application/javascript',body:`
 const data=[{id:'lot',modulo:'Incubação',dados:{Código:'002',Espécie:'Galinha',Método:'Chocadeira',Data:'2026-12-07',Dias:'21',Quantidade:'2',qvResultado:{vivos:1,pos:1,nascimento:'2026-12-26',obito:'2026-12-27'},qvEncerrada:true}},{id:'newlot',modulo:'Incubação',dados:{Código:'003',Espécie:'Galinha',Método:'Chocadeira',Data:'2026-12-19',Dias:'21',Quantidade:'2'}}];
 window.fixture=data;
 const result=()=>({data:structuredClone(data),error:null});
 const db={auth:{getSession:async()=>({data:{session:{user:{id:'test'}}}})},from(){return {select(){return {order:async()=>result()}},insert:async x=>{data.push({...x,id:x.id||crypto.randomUUID()});return {error:null}},update(x){return {eq(k,v){return {eq:async()=>{Object.assign(data.find(r=>r.id===v),x);return {error:null}}}}}}}},rpc:async (name,p)=>{const r=data.find(x=>x.id===p.p_id);if(name==='qv_save_incubation_outcome'){r.dados.qvResultado=p.p_outcome;r.dados.qvEncerrada=p.p_closed;return {error:null}}const d=r.dados;d.qvBerEventos||=[];if(d.qvBerEventos.some(e=>e.id===p.p_event))return {error:null};if(p.p_action==='obito'){if(d.qvResultado){d.qvResultado.vivos-=p.p_count;d.qvResultado.pos+=p.p_count}else{d.Vivos=Number(d.Vivos)-p.p_count;d.qvObitos=(d.qvObitos||0)+p.p_count}}else {d.qvTransferidos=(d.qvTransferidos||0)+p.p_count;for(let i=0;i<p.p_count;i++)data.push({id:crypto.randomUUID(),modulo:'Aves',dados:{Espécie:d.Espécie,Situação:'Ativa'}})}d.qvBerEventos.push({id:p.p_event,tipo:p.p_action,quantidade:p.p_count,data:p.p_day,nota:p.p_note});return {error:null}}};
 window.supabase={createClient:()=>db};`}));
 await new Promise(r=>setTimeout(r,400));
 await page.goto('http://127.0.0.1:8765/v4.html#bercario');
 await page.getByRole('heading',{name:'Berçário',exact:true}).waitFor();
 // Exercise the actual app CSS (including legacy inline CSS), not just the preview.
 for(const width of [320,375,390,430]){
  await page.setViewportSize({width,height:844});
  const nav=await page.locator('.modern-nav .nav-items button:not(.nav-extra)').evaluateAll(buttons=>buttons.map(b=>{
   const l=b.querySelector('.nav-label'),a=b.getBoundingClientRect(),r=l.getBoundingClientRect();
   return {name:l.textContent,font:parseFloat(getComputedStyle(l).fontSize),fits:r.left>=a.left-.5&&r.right<=a.right+.5&&l.scrollWidth<=l.clientWidth+1,buttonWidth:a.width,buttonHeight:a.height}
  }));
  assert.equal(nav.length,5);for(const item of nav){assert.ok(item.fits, width+'px: '+JSON.stringify(item));assert.ok(item.font<=11);assert.ok(item.buttonWidth>=44&&item.buttonHeight>=44)}
 }
 await page.setViewportSize({width:390,height:844});
 console.log('PASS: actual app navigation, all five labels fit at 320/375/390/430px.');

 const metrics=()=>page.locator('.ber-metric strong').allTextContents();
 assert.deepEqual(await metrics(),['1','2','0','1']);
 await page.getByRole('button',{name:'Registrar filhotes comprados'}).click();
 await page.locator('[name="Raça"]').fill('Caipira');
 await page.locator('[name="Vivos"]').fill('4');
 await page.locator('[name="Data"]').fill('2026-12-28');
 await page.locator('[name="Fornecedor"]').fill('Fornecedor teste');
 await page.getByRole('button',{name:'Salvar compra'}).click();
 await page.getByRole('button',{name:/Caipira/}).waitFor();
 assert.deepEqual(await metrics(),['5','2','4','1']);
 await page.screenshot({path:'/tmp/quintal-bercario-mobile.png',fullPage:true});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.getByRole('button',{name:/Caipira/}).click();
 await page.getByRole('button',{name:'Registrar óbito'}).click();
 await page.getByRole('button',{name:'Confirmar óbito'}).click();
 await page.getByRole('button',{name:/Caipira/}).waitFor();
 assert.deepEqual(await metrics(),['4','2','4','2']);
 await page.getByRole('button',{name:/Galinha · 002/}).click();
 await page.getByRole('button',{name:'Registrar óbito'}).click();
 await page.getByRole('button',{name:'Confirmar óbito'}).click();
 await page.getByRole('button',{name:/Caipira/}).waitFor();
 assert.deepEqual(await metrics(),['3','2','4','3']);
 await page.getByRole('button',{name:/Caipira/}).click();
 await page.getByRole('button',{name:'Manejo / peso'}).click();
 await page.locator('[name="Detalhes"]').fill('Peso médio 55 g');
 await page.getByRole('button',{name:'Confirmar manejo'}).click();
 await page.getByRole('button',{name:/Caipira/}).waitFor();
 await page.getByRole('button',{name:/Caipira/}).click();
 await page.getByText('Peso médio 55 g',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Transferir ao plantel'}).click();
 await page.getByRole('button',{name:'Confirmar transferência'}).click();
 await page.getByRole('button',{name:/Caipira/}).waitFor();
 assert.deepEqual(await metrics(),['2','2','4','3']);
 await page.getByRole('button',{name:'Ver incubação'}).click();
 await page.locator('[data-qv-result]').last().click();
 await page.locator('[name=vivos]').fill('2');
 await page.locator('[name=nascimento]').fill('2026-12-29');
 await page.getByRole('button',{name:'Salvar resultado',exact:true}).click();
 await page.locator('[data-mod="Gestão"]').click();
 await page.locator('[data-go="Berçário"]').click();
 await page.getByRole('button',{name:/Galinha · 003/}).waitFor();
 assert.deepEqual(await metrics(),['4','4','4','3']);
 assert.deepEqual(errors,[]);
 console.log('PASS: 390px mobile; purchase, incubation, death, care, transfer, layout, navigation.');
 }finally{await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exit(1)});
