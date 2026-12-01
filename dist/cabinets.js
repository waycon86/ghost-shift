(function(root,factory){
  if(typeof module==='object' && module.exports) module.exports=factory();
  else root.GhostShiftCabinets=factory();
})(globalThis,function(){
  'use strict';
  const slots=[
    ['Airway','example-airway-adult-oxygen-mask','Adult high-concentration oxygen mask',4,2,'airway'],
    ['Trauma','example-trauma-1','Tourniquet',4,2,'trauma'],
    ['Pediatrics','example-airway-2','Pediatric BVM',3,1,'airway'],
    ['Medications','practice-medication-1','Oral glucose (practice)',4,2,'medication'],
    ['IV / IO','sensor-iv','IV supply kit',4,2,'truck'],
    ['Cardiac','sensor-cardiac','ECG electrodes (pack)',4,2,'truck'],
    ['General supplies','sensor-ppe','Gloves (box)',4,2,'truck']
  ].map(([cabinet,id,name,capacity,minimum,bag])=>({cabinet,id,name,capacity,minimum,bag}));
  function initialize(profile){
    if(profile.practiceTag!=='fictional-medic-1-v1') throw Error('Practice truck only.');
    for(const slot of slots){
      let item=profile.items.find(i=>i.id===slot.id);
      if(!item){item={id:slot.id,name:slot.name,group:slot.cabinet,bag:slot.bag,kind:slot.bag==='medication'?'medication':'equipment',note:'Fictional simulated slot',status:'unchecked'};profile.items.push(item);}
      if(!Number.isSafeInteger(item.onHand)||item.onHand<0) item.onHand=slot.capacity;
      if(!Number.isSafeInteger(item.minimum)||item.minimum<0) item.minimum=slot.minimum;
    }
    if(!Array.isArray(profile.sensorEvents)) profile.sensorEvents=[];
  }
  function pulse(profile,id,direction,now=new Date()){
    if(profile.practiceTag!=='fictional-medic-1-v1') throw Error('Practice truck only.');
    const slot=slots.find(s=>s.id===id), item=profile.items.find(i=>i.id===id);
    if(!slot||!item||!['remove','return'].includes(direction)) throw Error('Invalid sensor event.');
    const before=item.onHand, after=before+(direction==='remove'?-1:1);
    if(!Number.isSafeInteger(before)||before<0||after<0||(direction==='return'&&after>slot.capacity)) throw Error('Slot count outside simulated limits.');
    item.onHand=after;
    item.status='unchecked';
    const event={id,direction,before,after,at:now.toISOString(),cabinet:slot.cabinet};
    profile.sensorEvents=[event,...(profile.sensorEvents||[])].slice(0,100);
    return event;
  }
  function recordScan(profile, slotId, label, readings, now) {
    if (label?.truck !== profile.id || label?.item !== slotId) {
      throw Error('Scan the item label for this truck and cabinet.');
    }
    const sequence = readings.join(',');
    const direction = {'0,1,3,2,0':'remove', '0,2,3,1,0':'return'}[sequence];
    if (!direction) throw Error('Finish the beam crossing before updating the count.');
    return pulse(profile, slotId, direction, now);
  }
  return {slots,initialize,pulse,recordScan};
});
