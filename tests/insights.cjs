const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
for(const f of ['calendario-incubacao.js','insights.js'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'));
const today='2026-12-29',r=(modulo,dados,id)=>({id,modulo,dados}),rows=[
 r('Ovos',{Data:today,Quantidade:4}),r('Ovos',{Data:'2026-12-02',Quantidade:3}),
 r('Aves',{Chegada:today}),r('Aves',{Nascimento:today}),r('Compra de alimentos',{Data:today,Valor:90}),
 r('Financeiro',{Data:today,Valor:10,Tipo:'Despesa'}),r('Financeiro',{Data:today,Valor:100,Tipo:'Receita'}),
 r('Incubação',{qvEncerrada:true,Quantidade:10,qvResultado:{vivos:6,pos:2,embriao:2},Código:'L'},'l'),
 r('Ovos',{Quantidade:10,'Destino do ovo':'Colocado na chocadeira','Vínculo de incubação':'l'}),
 r('Incubação',{qvEncerrada:true,Quantidade:4,qvResultado:{vivos:2,desconhecidos:2}}),
 r('Incubação',{Quantidade:5,qvResultado:{vivos:4}})
];
const before=JSON.stringify(rows);
assert.equal(QVInsights.series(rows,'eggs',7,today).total,4);
assert.equal(QVInsights.series(rows,'eggs',30,today).total,7);
assert.equal(QVInsights.series(rows,'flock',7,today).total,1);
assert.equal(QVInsights.series(rows,'expenses',7,today).total,100);
assert.deepEqual(QVInsights.hatch(rows),{total:10,born:8,lots:1,omitted:1});
const el={innerHTML:'',querySelectorAll(){return []}};
QVInsights.timeline(el,{alerts:[{day:today,msg:'Vacina pendente'}],today,tasks:['Alimentar'],done:new Set()},()=>{});
assert.ok(el.innerHTML.includes('Vacina pendente'));assert.ok(el.innerHTML.includes('1 atividade pendente'));
assert.equal(JSON.stringify(rows),before);
console.log('PASS: séries 7/30 dias, eclosão sem duplicidade, despesas, entradas, agenda e dados preservados.');
