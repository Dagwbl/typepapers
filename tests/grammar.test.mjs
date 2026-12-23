import test from 'node:test'
import assert from 'node:assert/strict'
import {corrections,corrected,sameWord} from '../src/grammar.mjs'
const fix=(text,model)=>{const parts=corrections(text,model);return parts&&corrected(parts)}

test('grammar changes pass',()=>{
  for(const [text,model] of [
    ['The density of the samples were measured.','The density of the samples was measured.'],
    ['The mortar is consist of cement, sand and water.','The mortar consists of cement, sand and water.'],
    ['Although the strength decreased, but the insulation improved.','Although the strength decreased, the insulation improved.'],
    ['The mortar was more weak than the reference.','The mortar was weaker than the reference.'],
    ['The each sample was weighed.','Each sample was weighed.'],
    ['Samples were dried in oven.','The samples were dried in the oven.']
  ])assert.equal(fix(text,model),model)
})
test('technical words, numbers and symbols stay',()=>{
  for(const [text,model] of [
    ['The aggregates’ porosity was high.','The aggregates’ possibility was high.'],
    ['A prestressed beam was used.','A supplied beam was used.'],
    ['The mines of Monidih are deep.','The mines of Mongolia are deep.'],
    ['An in-stope pillar failed.','An in-stop pillar failed.'],
    ['It was cured at 550 °C (dry).','It was cured at 550°C ( dry ).'],
    ['The strength increased by 18%.','The strength increased to 18%.'],
    ['The strength did not increase.','The strength did increase.'],
    ['The strength increases.','The strength decreases.'],
    ['Few studies exist.','A few studies exist.'],
    ['The data were collected.','The data was collected.']
  ])assert.equal(fix(text,model),null,text)
})
test('a good change passes beside a bad one',()=>{
  assert.equal(fix('The porosity of the samples were high.','The possibility of the samples was high.'),'The porosity of the samples was high.')
})
test('a change that is left out gives the old words back',()=>{
  const parts=corrections('The results shows that it start.','The results show that it starts.')
  assert.deepEqual(parts.filter(p=>p.old!=null).map(p=>[p.old,p.now]),[['shows','show'],['start','starts']])
  assert.equal(parts.map(p=>p.old??p.text).join(''),'The results shows that it start.')
})
test('forms of one word',()=>{
  for(const [a,b] of [['study','studied'],['stop','stopped'],['use','using'],['weak','weaker'],['property','properties']])assert.ok(sameWord(a,b),a)
  for(const [a,b] of [['stope','stop'],['affect','effect'],['mortar','more'],['co2','co']])assert.ok(!sameWord(a,b),a)
})
