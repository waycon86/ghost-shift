const test=require('node:test');
const assert=require('node:assert/strict');
const model=require('../dist/cabinets.js');
const profile=()=>({practiceTag:'fictional-medic-1-v1',items:[]});
test('initializes seven slots without resetting existing counts',()=>{const p=profile();model.initialize(p);assert.equal(p.items.length,7);model.pulse(p,'example-trauma-1','remove');model.initialize(p);assert.equal(p.items.find(i=>i.id==='example-trauma-1').onHand,3);});
test('removal and return update inventory and require verification',()=>{const p=profile();model.initialize(p);const e=model.pulse(p,'example-trauma-1','remove',new Date('2026-11-30T00:00:00Z'));assert.equal(e.after,3);assert.equal(p.items.find(i=>i.id===e.id).status,'unchecked');assert.equal(model.pulse(p,e.id,'return').after,4);assert.equal(p.sensorEvents.length,2);assert.throws(()=>model.pulse(p,e.id,'return'));});
test('prevents negative counts and nonpractice changes',()=>{const p=profile();model.initialize(p);for(let i=0;i<4;i++)model.pulse(p,'example-trauma-1','remove');assert.throws(()=>model.pulse(p,'example-trauma-1','remove'));assert.throws(()=>model.initialize({items:[]}));assert.throws(()=>model.pulse({items:[]},'example-trauma-1','remove'));});

test('simulated scanning rejects wrong labels and incomplete beam crossings', () => {
  const p = {...profile(), id:'medic-1'};
  model.initialize(p);
  const id = 'example-trauma-1';
  const label = {truck:p.id, item:id};
  assert.throws(() => model.recordScan(p, id, {...label, truck:'other'}, [0,1,3,2,0]));
  assert.throws(() => model.recordScan(p, id, {...label, item:'other'}, [0,1,3,2,0]));
  assert.throws(() => model.recordScan(p, id, label, [0,1,0]));
  assert.equal(p.sensorEvents.length, 0);
  assert.equal(model.recordScan(p, id, label, [0,1,3,2,0]).after, 3);
  assert.equal(model.recordScan(p, id, label, [0,2,3,1,0]).after, 4);
});
