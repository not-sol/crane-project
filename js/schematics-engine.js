/* ==========================================================================
   Live Electrical Schematic Engine, OEM Relay/Brake Logic & E-Stop Sequence
   ========================================================================== */

// script[7] id="nmfSchematicLiveEngine"
(function(){
 const $=id=>document.getElementById(id);
 const paths=[
 'h-pot-feed','h-pot-track','h-pot-return','h-pot-wiper','h-ai','h-enable-feed','h-enable-wire-a','h-up-wire','h-down-wire','h-fast-wire','h-up-feed','h-down-feed','h-fast-feed','h-fast-coil-feed','h-up-return','h-down-return','h-fast-return',
 'j-pot-feed','j-pot-track','j-pot-return','j-pot-wiper','j-ai','j-up-wire','j-down-wire','j-up-feed','j-down-feed','j-up-return','j-down-return',
 's-pot-feed','s-pot-track','s-pot-return','s-pot-wiper','s-ai','s-left-wire','s-right-wire','s-left-feed','s-right-feed','s-left-return','s-right-return'
 ];
 function clear(){paths.forEach(id=>{let e=$(id);if(e)e.classList.remove('energized','blocked')});
  ['lane-hoist','lane-jib','lane-slew'].forEach(id=>$(id)?.classList.remove('laneActive'));
  ['h-controller','h-do-module','j-controller','j-do-module','s-controller','s-do-module'].forEach(id=>$(id)?.classList.remove('deviceOn'));
  document.querySelectorAll('#dbControl .coil').forEach(e=>e.classList.remove('coilOn'));
 }
 function active(){
  try{return typeof activeMotion==='function'?activeMotion():null}catch(e){return null}
 }
 function refresh(){
  if(!$('dbControl'))return;
  clear();
  const k=active();
  const S0=window.S||{};
  const powered=!!(S0.power&&!S0.es&&S0.start<=0&&!window.elecStopped);
  const limit=!!(S0.block&&String(S0.block).toLowerCase().includes('limit'));
  const permitted=powered&&!limit;
  let lane='hoist', input=[], output=[], coil=null, name='NEUTRAL · NO DIRECTIONAL OUTPUT';
  if(k==='hu'||k==='hf'){lane='hoist';input=['h-pot-feed','h-pot-track','h-pot-wiper','h-ai','h-enable-feed','h-enable-wire-a'];output=['h-up-wire','h-up-feed','h-up-return'];coil='h-up-coil';name=k==='hf'?'FAST HOIST UP · HEBEN + SCHNELLGANG':'HOIST UP · HEBEN';}
  if(k==='hd'){lane='hoist';input=['h-pot-feed','h-pot-track','h-pot-wiper','h-ai','h-enable-feed','h-enable-wire-a'];output=['h-down-wire','h-down-feed','h-down-return'];coil='h-down-coil';name='HOIST DOWN · SENKEN';}
  if(k==='ju'){lane='jib';input=['j-pot-feed','j-pot-track','j-pot-wiper','j-ai'];output=['j-up-wire','j-up-feed','j-up-return'];coil='j-up-coil';name='JIB UP · AUFTOPPEN';}
  if(k==='jd'){lane='jib';input=['j-pot-feed','j-pot-track','j-pot-wiper','j-ai'];output=['j-down-wire','j-down-feed','j-down-return'];coil='j-down-coil';name='JIB DOWN · ABTOPPEN';}
  if(k==='sl'){lane='slew';input=['s-pot-feed','s-pot-track','s-pot-wiper','s-ai'];output=['s-left-wire','s-left-feed','s-left-return'];coil='s-left-coil';name='SLEW LEFT · LINKS DREHEN';}
  if(k==='sr'){lane='slew';input=['s-pot-feed','s-pot-track','s-pot-wiper','s-ai'];output=['s-right-wire','s-right-feed','s-right-return'];coil='s-right-coil';name='SLEW RIGHT · RECHTS DREHEN';}
  if(k){
   $('lane-'+lane)?.classList.add('laneActive');
   input.forEach(id=>$(id)?.classList.add('energized'));
   const prefix=lane==='hoist'?'h':lane==='jib'?'j':'s';
   $(prefix+'-controller')?.classList.add('deviceOn');
   if(permitted){
    output.forEach(id=>$(id)?.classList.add('energized'));
    if(coil){const g=$(coil);g?.querySelector('.coil')?.classList.add('coilOn');}
    $(prefix+'-do-module')?.classList.add('deviceOn');
   }else{
    output.forEach(id=>$(id)?.classList.add('blocked'));
   }
   if(k==='hf'){
    ['h-fast-wire','h-fast-feed','h-fast-coil-feed','h-fast-return'].forEach(id=>$(id)?.classList.add(permitted?'energized':'blocked'));
    $('h-fast-branch')?.querySelector('.coil')?.classList.toggle('coilOn',permitted);
   }
  }
  $('dbCircuitName').textContent=lane==='hoist'?'HOIST / HOISTING · 1A33.1':lane==='jib'?'JIB / BOOM CONTROLLER · 1A34.1':'SLEWING CONTROLLER · 1A35.1';
  $('dbMotionLabel').textContent=name+(k?(permitted?' · OUTPUT ENERGIZED':limit?' · LIMIT INHIBIT':' · DRIVE NOT ENABLED'):'');
  $('dbSupplyLabel').textContent='24 V DC CONTROL · '+(powered?'SUPPLY ENABLED':'DRIVE STOPPED')+(limit?' · LIMIT ACTIVE':'');
  // Keep tab highlighting under the main showTab() handler; do not force Control active.
 }
 // Update while the levers are being moved; do not modify the simulator's own control logic.
 setInterval(refresh,80);
 refresh();
})();

// script[8] id="v10OEMRelayLogic"
(function(){
 const $=id=>document.getElementById(id);
 const setWire=(id,state)=>{const e=$(id);if(e)e.setAttribute('class','or-wire'+(state?' live':''));};
 const setDevice=(id,state)=>{const e=$(id);if(e)e.setAttribute('class','or-device'+(state==='on'?' on':state==='trip'?' trip':''));};
 const setContact=(id,closed)=>{const e=$(id);if(!e)return;e.setAttribute('class','or-contact '+(closed?'closed':'open'));const b=e.querySelector('.or-blade');if(b){const d=b.getAttribute('data-closed')||b.getAttribute('d');if(!b.hasAttribute('data-closed'))b.setAttribute('data-closed',d);const start=d.match(/M([\d.]+) ([\d.]+)/);const end=d.match(/([\d.]+) ([\d.]+)$/);if(start&&end){const x1=+start[1],y1=+start[2],x2=+end[1],y2=+end[2];b.setAttribute('d',closed?`M${x1} ${y1} L${x2} ${y2}`:`M${x1} ${y1} L${x2} ${y2-23}`);}}};
 function render(){
  if(typeof safetyModel==='undefined'||typeof S==='undefined')return;
  const f=safetyModel.fault,meta=f&&safetyFaults[f],estop=!!(meta&&meta.type==='estop');
  const relayHealthy=!estop&&!safetyModel.relayLatched;
  const run=!!(S.power&&!S.es&&S.start<=0&&safetyCanStart());
  const starting=!!(S.power&&!S.es&&S.start>0&&safetyCanStart());
  const k=(typeof activeMotion==='function')?activeMotion():null;
  const hoist=run&&['hu','hd','hf'].includes(k),jib=run&&['ju','jd'].includes(k),slew=run&&['sl','sr'].includes(k);
  const anyFault=!!f;
  // Safety loop: 2S4.1, 1S4.2, 1S4.3 and the 1K4.1 deck-stop relay contact.
  ['or-c-panel','or-c-ladder','or-c-switchboard','or-c-deck'].forEach(id=>setContact(id,!estop));
  ['or-es-feed','or-es-to-relay','or-es-return'].forEach(id=>setWire(id,!estop));
  setDevice('or-safety-relay',relayHealthy?'on':estop?'trip':'');
  // Safety relay outputs 13-14 / 23-24 move together when 1A4.1 is energized.
  setContact('or-13-contact',relayHealthy);setContact('or-23-contact',relayHealthy);
  setWire('or-13-wire',relayHealthy);setWire('or-23-wire',relayHealthy);
  setDevice('or-plc-off',relayHealthy?'on':'');
  const readyRelay=relayHealthy&&safetyModel.craneOn&&!anyFault;
  setDevice('or-ready-relay',readyRelay?'on':anyFault?'trip':'');
  // PLC main motor / star-delta outputs, sheet 8. Startup delay shown as star, then delta.
  setDevice('or-main-contactor',run||starting?'on':anyFault?'trip':'');
  setDevice('or-star-contactor',starting?'on':'');
  setDevice('or-delta-contactor',run?'on':'');
  setDevice('or-ready-output',readyRelay?'on':anyFault?'trip':'');
  // Brake-control branches from sheet 31. Release requests are a simulator teaching model,
  // because the OEM drawing does not include the PLC program/timing that commands these relays.
  setWire('or-brake-bus',run);
  setDevice('or-brake-bypass',run?'on':anyFault?'trip':'');
  setDevice('or-brake-jib',jib?'on':anyFault?'trip':'');
  setDevice('or-brake-slew',slew?'on':anyFault?'trip':'');
  setDevice('or-brake-hoist',hoist?'on':anyFault?'trip':'');
  setDevice('or-brake-035',hoist&&S.hs?'on':'');
  const state=$('oemRelayState');if(state){state.className='oem-state '+(anyFault?'trip':readyRelay?'ready':'');state.textContent=anyFault?'FAULT / INHIBITED':readyRelay?(run?'MOTOR RUNNING':'READY FOR START'):safetyModel.latched?'RESET REQUIRED':'SELECT CRANE ON';}
  const rows=[
   ['1A4.1 safety relay',relayHealthy?'ENERGIZED':'DROPPED OUT',relayHealthy],
   ['1A4.1 13–14 / 23–24',relayHealthy?'CLOSED':'OPEN',relayHealthy],
   ['1K5.7 ready relay',readyRelay?'ENERGIZED':'DE-ENERGIZED',readyRelay],
   ['1K8.1 main motor',run||starting?'ON':'OFF',run||starting],
   ['1K8.3 star / 1K8.2 delta',starting?'STAR':'DELTA',starting||run],
   ['Brake release request',hoist?'HOIST':jib?'JIB':slew?'SLEW':'NONE',hoist||jib||slew],
   ['Safety latch',safetyModel.latched?'RESET REQUIRED':'RESET COMPLETE',!safetyModel.latched],
   ['Crane selector 2S7.2',safetyModel.craneOn?'ON':'OFF',safetyModel.craneOn]
  ];
  const box=$('oemLiveReadout');if(box)box.innerHTML=rows.map(r=>`<div><b>${r[0]}</b><br><span class="${r[2]?'good':'bad'}">${r[1]}</span></div>`).join('');
 }
 const old=window.updateSafetyUi;
 if(typeof updateSafetyUi==='function'&&!window.__v10Wrapped){
  const prior=updateSafetyUi;
  updateSafetyUi=function(){prior();render()};
  window.__v10Wrapped=true;
 }
 document.addEventListener('click',e=>{if(e.target.closest('#safetyReset,#safetyRestore,#craneSelector,[data-safety-fault],#bPow,#bEs,#bRst'))setTimeout(render,0)});
 setInterval(render,120);
 setTimeout(render,500);
})();

// script[9] id="v11EnglishLabels"
(function(){
 const pairs=[
  [/Sicherheitskreis/gi,'Safety circuit'],[/Sicherheitskette/gi,'Safety chain'],[/Leistungskreis/gi,'Power circuit'],[/Steuerstromkreis/gi,'Control circuit'],
  [/Slewing/gi,'Slewing'],[/Hubwerk/gi,'Hoisting gear'],[/Ausleger/gi,'Jib'],[/Schleifring/gi,'Slip ring'],[/Bremse/gi,'Brake'],[/Bremssteuerung/gi,'Brake control'],
  [/Not Aus Deck/gi,'Deck emergency stop'],[/Not Aus Relais/gi,'Emergency-stop relay'],[/Not Aus Steuerpult/gi,'Control-panel emergency stop'],[/Not Aus Aufstieg/gi,'Access-ladder emergency stop'],[/Not Aus Schaltschrank/gi,'Switchboard emergency stop'],
  [/Druckkontakt/gi,'Pressure switch'],[/Endschalter/gi,'Limit switch'],[/Schleichgang/gi,'Slow speed'],[/Schnellgang/gi,'Fast speed'],[/Betriebsbereit/gi,'Ready for operation'],
  [/Startfreigabe/gi,'Start permissive'],[/Kran Aus/gi,'Crane OFF'],[/Kran Ein/gi,'Crane ON'],[/Rückstellen/gi,'Reset'],[/Prüfung/gi,'Test'],[/Neigung/gi,'Heeling'],[/Druck Hubwerk/gi,'Hoist pressure'],
  [/Getriebeölkühler/gi,'Gear oil cooler'],[/Ölkühler/gi,'Oil cooler'],[/Scheinwerfer/gi,'Floodlight'],[/Wischer/gi,'Wiper'],[/Lüfter Kabine/gi,'Cabin fan'],[/Hauptmotor/gi,'Main motor'],[/Stern/gi,'Star'],[/Dreieck/gi,'Delta'],
  [/Heben/gi,'Hoist up'],[/Senken/gi,'Hoist down'],[/Links drehen/gi,'Slew left'],[/Rechts drehen/gi,'Slew right'],[/Auftoppen/gi,'Jib up'],[/Abtoppen/gi,'Jib down']
 ];
 const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const nodes=[];while(walk.nextNode()){const n=walk.currentNode;if(!n.parentElement?.closest('script,style'))nodes.push(n)}
 nodes.forEach(n=>{let s=n.nodeValue;for(const [re,to] of pairs)s=s.replace(re,to);n.nodeValue=s});
})();

// script[10] id="v11EmergencySequenceAndPowerLogic"
(function(){
 const $=id=>document.getElementById(id);
 let seqStep=0;
 const seqText=[
  'Begin with all emergency stops released. Set the crane selector ON and reset the safety relay.',
  'The safety chain is healthy. Start the main motor using the simulator Start motor control.',
  'Motor is running. Trigger the control-panel emergency stop 2S4.1.',
  'Confirm the shutdown: 1A4.1 drops out, 13–14 and 23–24 open, ready relay 1K5.7 drops and motor starter outputs de-energize.',
  'Release the panel emergency stop. The E-stop contacts close again, but the safety relay remains latched until reset.',
  'Press Safety reset 1S7.4. Verify 1A4.1 re-energizes and the safety permissive returns.',
  'Restart the main motor. Confirm the starter sequence is available again.'
 ];
 function paintSeq(msg){
  $('seqBadge').textContent='STEP '+seqStep+' / 7';$('seqProgress').style.width=(seqStep/7*100)+'%';
  $('seqInstruction').textContent=seqText[Math.min(seqStep,6)];if(seqStep===7)$('seqInstruction').textContent='Emergency-stop sequence completed. The crane has restarted after fault release and safety reset.';
  $('seqFeedback').textContent=msg||'Follow each step in order. The sequence operates the same controls used by the simulator.';
  ['seqPrepare','seqStart','seqTrip','seqVerify','seqRestore','seqReset','seqRestart'].forEach((id,i)=>{const b=$(id);if(b)b.disabled=i!==seqStep});
 }
 $('seqPrepare')?.addEventListener('click',()=>{
  if(safetyModel.fault){$('seqFeedback').textContent='Cannot prepare: restore the active fault first.';return}
  if(!safetyModel.craneOn)toggleCraneSelector();
  if(safetyModel.latched)resetSafety();
  if(safetyCanStart()){seqStep=1;paintSeq('Selector ON (2S7.2). Safety reset accepted (1S7.4). Ready for motor start.')}else paintSeq('Preparation incomplete. Check the safety status and selector.');
 });
 $('seqStart')?.addEventListener('click',()=>{
  if(seqStep!==1)return;$('bPow')?.click();
  if(S.power){seqStep=2;paintSeq('Main motor started. The start sequence energizes the main contactor and shows the star-to-delta transition.')}else paintSeq('Start was blocked. Read the safety status before continuing.');
 });
 $('seqTrip')?.addEventListener('click',()=>{if(seqStep!==2)return;triggerSafetyFault('estop-panel');seqStep=3;paintSeq('Panel E-stop 2S4.1 actuated. The safety relay latch is set and crane movement is inhibited.');});
 $('seqVerify')?.addEventListener('click',()=>{
  if(seqStep!==3)return;
  const ok=!S.power&&!!safetyModel.relayLatched;
  if(ok){seqStep=4;paintSeq('Verified: motor is stopped, 1A4.1 is dropped, safety outputs are open, and motor/brake-release outputs are de-energized.');}
  else paintSeq('Verification failed: inspect the live relay and starter schematic.');
 });
 $('seqRestore')?.addEventListener('click',()=>{if(seqStep!==4)return;restoreSafetyFault();seqStep=5;paintSeq('2S4.1 has been released. The input loop is healthy again, but 1A4.1 remains latched out pending reset.');});
 $('seqReset')?.addEventListener('click',()=>{if(seqStep!==5)return;resetSafety();if(!safetyModel.latched&&!safetyModel.relayLatched){seqStep=6;paintSeq('Safety reset accepted. 1A4.1 has re-energized; its auxiliary outputs are now available.');}else paintSeq('Reset is still inhibited. Check that all E-stops are released.');});
 $('seqRestart')?.addEventListener('click',()=>{if(seqStep!==6)return;$('bPow')?.click();if(S.power){seqStep=7;paintSeq('Main motor restarted. Emergency-stop sequence complete.');}else paintSeq('Restart blocked. Check selector, safety reset and fault status.');});
 paintSeq('Start here: prepare the crane, run the motor, then actuate the emergency stop.');

 // Power-sheet live animation: branch topology and contact designations are based on OEM sheet 31.
 const wire=(id,state)=>{const e=$(id);if(e)e.setAttribute('class','pw-wire'+(state==='live'?' live':state==='inhibit'?' inhibit':''));};
 const contact=(id,closed)=>{const e=$(id);if(!e)return;e.setAttribute('class','pw-contact '+(closed?'closed':'open'));const blade=e.querySelector('.pw-blade');if(blade){const d=blade.dataset.closed||blade.getAttribute('d');if(!blade.dataset.closed)blade.dataset.closed=d;blade.setAttribute('d',closed?d:(blade.dataset.open||d))}};
 const branch=(name,on,contacts)=>{
  const g=$('pw-branch-'+name);if(g)g.classList.toggle('active',!!on);
  contacts.forEach(id=>contact(id,on));
  const paths=['pw-'+name+'-feed','pw-'+name+'-return'];paths.forEach(id=>wire(id,on?'live':((safetyModel.fault||safetyModel.latched)?'inhibit':'idle')));
 };
 function renderPower(){
  if(typeof S==='undefined'||typeof safetyModel==='undefined')return;
  const f=safetyModel.fault,estop=!!(f&&safetyFaults[f]?.type==='estop');
  const running=!!(S.power&&!S.es&&safetyCanStart());
  const k=typeof activeMotion==='function'?activeMotion():null;
  const limit=!!(S.block&&String(S.block).toLowerCase().includes('limit'));
  const inhibit=!safetyCanStart()||!running||limit;
  const ready=running&&!f;
  ['pw-ac1','pw-ac2','pw-dc-feed','pw-dc-return','pw-positive-bus','pw-negative-bus'].forEach(id=>wire(id,ready?'live':(estop?'inhibit':'idle')));
  $('pw-rectifier')?.classList.toggle('on',ready);$('pw-fuse')?.classList.toggle('on',ready);
  const bypass=ready;
  const jib=ready&&['ju','jd'].includes(k)&&!limit;
  const slew=ready&&['sl','sr'].includes(k)&&!limit;
  const hoist=ready&&['hu','hd','hf'].includes(k)&&!limit;
  const fast=ready&&k==='hf'&&!limit;
  branch('bypass',bypass,['pw-bypass-k1','pw-bypass-k2']);
  branch('jib',jib,['pw-jib-k1','pw-jib-k2']);
  branch('slew',slew,['pw-slew-k1','pw-slew-k2']);
  branch('hoist',hoist,['pw-hoist-k1','pw-hoist-k2']);
  branch('fast',fast,['pw-fast-k1']);
  const text=[];
  if(!ready)text.push(estop?'Emergency stop active: safety relay dropped; DC brake-release outputs inhibited.': 'Main motor / crane enable is OFF. Rectifier input may be present, but no motion branch is commanded.');
  else {text.push('Rectifier 1V31.1 and fused DC supply 1F31.1 are available.');text.push(bypass?'Bypass pressure valve 2.2 branch energized via 1K5.7 / 1K24.5.':'');text.push(jib?'Jib brake-release valve 4.6 branch energized.':'');text.push(slew?'Slewing brake-release valve 5.5 branch energized.':'');text.push(hoist?'Hoisting brake-release valve 3.8 branch energized.':'');text.push(fast?'Fast / heavy-hoist valve 3.13 branch energized.':'');}
  $('powerCircuitReadout').textContent=text.filter(Boolean).join(' ');
 }
 setInterval(renderPower,120);renderPower();
})();
