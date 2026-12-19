const assert = require('node:assert/strict');
const fs = require('node:fs');
const flow = JSON.parse(fs.readFileSync(__dirname + '/workflow.json', 'utf8'));
const code = flow.nodes.find(n => n.name === 'Validar salida').parameters.jsCode;
const validate = new Function('$json', '$', code);
const draft = {id:'draft-test',message:{id:'message-test',labelIds:['DRAFT']}};
const input = action => ({output:JSON.stringify({reply:'Resultado de prueba',priority:'NORMAL',action})});
const run = (data, nodeData) => validate(data, name => ({all:() => {
  if(!nodeData || !nodeData[name]) throw new Error('No se ejecutó el subnodo');
  return nodeData[name];
}}));
const proof = observation => [{action:{tool:'Crear_borrador_Gmail'},observation}];
let passed = 0;
function test(name, fn){fn(); passed++; console.log('OK ' + name);}
test('respuesta normal sin herramientas', () => assert.equal(run(input('respuesta'))[0].json.action,'respuesta'));
test('borrador real en observación JSON', () => assert.equal(run({...input('borrador'),intermediateSteps:proof(JSON.stringify([draft]))})[0].json.action,'borrador'));
test('envoltura response del ejecutor', () => assert.equal(run({...input('borrador'),intermediateSteps:proof({response:[draft]})})[0].json.action,'borrador'));
test('salida directa del subnodo', () => assert.equal(run(input('borrador'),{'Crear borrador Gmail':[{json:draft}]})[0].json.action,'borrador'));
test('rechaza éxito inventado sin llamada', () => assert.throws(()=>run(input('borrador')),/no confirmo/));
test('rechaza identificador sin etiqueta DRAFT', () => assert.throws(()=>run({...input('borrador'),intermediateSteps:proof({id:'x',message:{id:'m'}})}),/no confirmo/));
test('rechaza error aunque haya un identificador', () => assert.throws(()=>run({...input('borrador'),intermediateSteps:proof({...draft,error:'revoked'})}),/no confirmo/));
test('rechaza observación no JSON', () => assert.throws(()=>run({...input('borrador'),intermediateSteps:proof('No se pudo autenticar')}),/no confirmo/));
test('no acepta evidencia de otra herramienta', () => assert.throws(()=>run({...input('borrador'),intermediateSteps:[{action:{tool:'Otra'},observation:draft}]}),/no confirmo/));
test('rechaza JSON inválido', () => assert.throws(()=>run({output:'fallo'}),/no es JSON/));
test('rechaza acciones fuera del esquema', () => assert.throws(()=>run(input('enviar')),/esquema/));
test('normaliza cercas Markdown JSON', () => assert.equal(run({output:'```json\n'+input('respuesta').output+'\n```'})[0].json.action,'respuesta'));
test('acepta Slack confirmado en registro', () => assert.equal(run({...input('slack'),intermediateSteps:[{action:{tool:'Avisar_equipo_Slack'},observation:JSON.stringify({ok:true,ts:'1.2'})}]})[0].json.action,'slack'));
test('rechaza Slack sin timestamp', () => assert.throws(()=>run({...input('slack'),intermediateSteps:[{action:{tool:'Avisar_equipo_Slack'},observation:{ok:true}}]}),/no confirmo/));
console.log(passed+' pruebas aprobadas');
