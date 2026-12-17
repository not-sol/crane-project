/* ==========================================================================
   Exact OEM Safety Circuit, Pilot Card, Control/Motor/V34 Flow & Page Mounts
   ========================================================================== */

// script[12] id="v16ExactSafetyAndPilotCardLogic"
(function(){
 const $=id=>document.getElementById(id);
 const pilotFaults={alarmStop:'Alarm stop input 1S36.1',cooler1:'Oil cooler 1 failure input 1Q2.1',cooler2:'Oil cooler 2 failure input 1Q2.2',gearCooler:'Gear-oil cooler failure input 1Q2.3',oilTemp:'Oil temperature 85°C indication',oilLow:'Low oil level indication',hose:'Hydraulic hose damage indication',gearTemp:'Gear-oil temperature indication',hoistBrake:'Hoisting brake indication',jibBrake:'Jib brake indication',slewBrake:'Slewing brake indication',hoistPulse:'Hoist pulse-counter indication',jibPulse:'Jib pulse-counter indication',loadPin:'Load-pin failure indication'};
 const pilotState={};
 document.querySelectorAll('[data-pilot-fault]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.pilotFault;pilotState[k]=!pilotState[k];b.classList.toggle('active',!!pilotState[k]);renderPilot()}));
 $('pilotClearAll')?.addEventListener('click',()=>{Object.keys(pilotState).forEach(k=>pilotState[k]=false);document.querySelectorAll('[data-pilot-fault]').forEach(b=>b.classList.remove('active'));renderPilot()});
 function active(k){
  if(pilotState[k])return true;
  if(typeof safetyModel==='undefined')return false;
  const f=safetyModel.fault;
  return (k==='oilTemp'&&f==='oil-temp-85')||(k==='loadPin'&&f==='load-pin-failure')||(k==='eMotor'&&f==='motor-overload');
 }
 function paint(id,on){const e=$(id);if(!e)return;e.classList.toggle('live',!!on);e.classList.toggle('open',!on);}
 function setPath(id,on){const e=$(id);if(e)e.classList.toggle('live',!!on)}
 function renderSafety(){
  if(typeof safetyModel==='undefined')return;
  const f=safetyModel.fault,meta=f&&safetyFaults[f];
  const isEstop=!!(meta&&meta.type==='estop');
  const panel=f==='estop-panel',ladder=f==='estop-ladder',board=f==='estop-switchboard',deck=f==='estop-deck';
  // Three hardwired NC E-stops are in series into 1A4.1. Deck E-stop is a separate slip-ring / 1K4.1 branch on sheet 4.
  const healthy=!panel&&!ladder&&!board&&!deck&&!isEstop;
  const chain=[!panel,!ladder,!board];
  const cut=chain.findIndex(v=>!v);
  ['esFlowA','esFlowB','esFlowC','esFlowD'].forEach((id,i)=>setPath(id,healthy||cut<0||i<=cut));
  ['esIndPanel','esIndLadder','esIndBoard'].forEach((id,i)=>{const e=$(id);if(e)e.classList.toggle('open',!chain[i])});
  setPath('esDeckFlow',!deck);
  $('esIndDeck')?.classList.toggle('open',deck);
  // Mirror the same live safety state onto the OEM drawing shown in the Electrical live tab.
  const livePath=(id,on)=>{const e=$(id);if(e)e.classList.toggle('live',!!on);if(e)e.classList.toggle('dead',!on)};
  const liveDot=(id,open)=>{const e=$(id);if(e)e.classList.toggle('open',!!open)};
  ['dbEsFlowA','dbEsFlowB','dbEsFlowC','dbEsFlowD'].forEach((id,i)=>livePath(id,healthy||cut<0||i<=cut));
  livePath('dbEsFlowS12',cut<0); livePath('dbEsFlowS22',cut<0);
  livePath('dbEsDeckFlow',!deck);
  // Mechanically switch the four OEM contact blades from the same live E-stop state.
  const switchBlade=(id,closed,closedD,openD)=>{const el=$(id);if(!el)return;el.setAttribute('d',closed?closedD:openD);el.classList.toggle('closed',!!closed);el.classList.toggle('open',!closed);};
  switchBlade('dbBladePanel',!panel,'M278 184 H296','M278 184 L292 172');
  switchBlade('dbBladeLadder',!ladder,'M278 339 H296','M278 339 L292 327');
  switchBlade('dbBladeBoard',!board,'M278 436 H296','M278 436 L292 424');
  switchBlade('dbBladeDeck',!deck,'M1037 264 V282','M1037 264 L1049 278');
  const liveReadout=$('dbSafetyReadout');
  if(liveReadout){
   const label=panel?'Control-panel E-stop 2S4.1 is OPEN':ladder?'Access-ladder E-stop 1S4.2 is OPEN':board?'Switchboard E-stop 1S4.3 is OPEN':deck?'Deck E-stop slip-ring branch SR8/SR9 has dropped relay 1K4.1':'All three series normally-closed E-stop contacts are CLOSED';
   liveReadout.textContent=label+'. '+(isEstop?'Safety relay 1A4.1 is de-energized; the downstream safety permissive is removed and reset is required.':safetyModel.latched?'The loop is healthy but the safety relay remains latched until reset.':'The OEM-drawn E-stop loop is healthy; current path is shown in cyan.');
  }
  const relay=$('exactSafetyReadout');
  if(relay){
   const label=panel?'2S4.1 control-panel E-stop is OPEN':ladder?'1S4.2 access-ladder E-stop is OPEN':board?'1S4.3 switchboard E-stop is OPEN':deck?'Slip-ring SR8/SR9 deck E-stop branch has dropped relay 1K4.1':'All three series NC E-stop contacts are CLOSED';
   relay.textContent=label+'. '+(isEstop?'Safety relay 1A4.1 is de-energized; downstream safety permissive is removed and reset is required.':safetyModel.latched?'Loop is healthy but reset remains required.':'Loop healthy: monitored input path to 1A4.1 is available.');
  }
 }
 function renderPilot(){
  const keys=['alarmStop','cooler1','eMotor','cooler2','gearCooler','oilTemp','oilLow','hose','gearTemp','hoistBrake','jibBrake','slewBrake','hoistPulse','jibPulse','loadPin'];
  const map={alarmStop:['pilotAlarmStopFlow','pdAlarm'],eMotor:['pilotEMotorFlow','pdEMotor'],cooler1:['pilotCooler1Flow','pdCooler1'],cooler2:['pilotCooler2Flow','pdCooler2'],gearCooler:['pilotGearCoolerFlow','pdGearCooler'],oilTemp:['pilotOilTempFlow','pdOilTemp'],oilLow:['pilotOilLowFlow','pdOilLow'],hose:['pilotHoseFlow','pdHose'],gearTemp:['pilotGearTempFlow','pdGearTemp'],hoistBrake:['pilotHoistBrakeFlow','pdHoistBrake'],jibBrake:['pilotJibBrakeFlow','pdJibBrake'],slewBrake:['pilotSlewBrakeFlow','pdSlewBrake'],hoistPulse:['pilotHoistPulseFlow','pdHoistPulse'],jibPulse:['pilotJibPulseFlow','pdJibPulse'],loadPin:['pilotLoadPinFlow','pdLoadPin']};
  const on=keys.filter(active);
  keys.forEach(k=>{const [p,d]=map[k],e=$(p),dot=$(d),v=active(k);if(e)e.classList.toggle('live',v);if(dot)dot.classList.toggle('live',v)});
  const badge=$('pilotCardState');if(badge){badge.classList.toggle('alarm',on.length>0);badge.textContent=on.length?on.length+' ACTIVE INDICATION(S)':'NO ACTIVE CARD ALARMS'}
  const read=$('pilotCardReadout');if(read)read.textContent=on.length?'Active indications: '+on.map(k=>pilotFaults[k]).join(' · ')+'. The highlighted branches represent annunciation signals on sheet 36; they are not automatically treated as E-stop loop openings.':'The card is clear. Activate a test fault to observe the corresponding indication path.';
 }
 function render(){renderSafety();renderPilot()}
 const prior=window.updateSafetyUi;
 if(typeof prior==='function'&&!window.__v16Wrapped){window.updateSafetyUi=function(){prior();render()};window.__v16Wrapped=true}
 document.addEventListener('click',e=>{if(e.target.closest('#safetyReset,#safetyRestore,#craneSelector,[data-safety-fault],#bPow,#bEs,#bRst'))setTimeout(render,0)});
 setInterval(render,100);setTimeout(render,300);render();
})();

// script[13] id="v18SafetyDrawingVisibilityRuntime"
(function(){
  const board=document.getElementById('nmfDraftingBoard');
  const mount=document.getElementById('ledBoardMount');
  const drawer=document.getElementById('liveElectricalDrawer');
  const safety=document.getElementById('dbSafety');
  if(!board||!mount||!drawer||!safety)return;
  // The OEM safety drawing is the actual image layer; live markers remain a transparent overlay.
  const safetyTab=board.querySelector('[data-dbtab="safety"]');
  if(safetyTab){
    safetyTab.addEventListener('click',()=>{
      requestAnimationFrame(()=>{
        safety.classList.remove('hidden');
        mount.scrollTop=0;
        const img=safety.querySelector('.db-oem-sheet-img');
        if(img){img.style.display='block';img.style.visibility='visible';img.style.opacity='1';}
      });
    });
  }
  const open=document.getElementById('liveElectricalTab');
  if(open)open.addEventListener('click',()=>{
    requestAnimationFrame(()=>{
      if(board.querySelector('[data-dbtab="safety"].selected')){
        safety.classList.remove('hidden');mount.scrollTop=0;
      }
    });
  });
})();

// script[14] id="v19OemControlFlowRuntime"
(function(){
 const $=id=>document.getElementById(id);
 const img=$('dbOemControlImage'), read=$('dbControlReadout'), trans=$('dbControlTranslation');
 const sheets={
  hoist:{src:'assets/images/oem-sheet33-hoist-control.png',alt:'Original NMF OEM hoisting control schematic sheet 33',label:'Hoisting · sheet 33',map:{hu:'up',hd:'down'},
   translation:'<b>English reference:</b> Hubwerk = Hoist · Poti Steuerpult = Potentiometer control panel · Digitaler Ausgang = Digital output · Endschalter = Limit switch · Druckkontakt = Pressure switch · Schleichgang = Slow speed · Heben = Hoist UP · Senken = Hoist DOWN · Ventil Schnellgang = Fast-speed valve · Schnellgang = Fast speed · Pumpe = Pump · Freigabe/Bereit = Enable/ready.'},
  jib:{src:'assets/images/oem-sheet34-jib-control.png',alt:'Original NMF OEM jib control schematic sheet 34',label:'Jib · sheet 34',map:{ju:'up',jd:'down'},
   translation:'<b>English reference:</b> Jib / boom = Jib/boom · Poti Steuerpult = Potentiometer control panel · Digitaler Ausgang = Digital output · Endschalter = Limit switch · Druckkontakt = Pressure switch · Schleichgang = Slow speed · Auftoppen = Jib UP · Abtoppen = Jib DOWN · Pumpe = Pump · Freigabe/Bereit = Enable/ready.'},
  slew:{src:'assets/images/oem-sheet35-slew-control.png',alt:'Original NMF OEM slewing control schematic sheet 35',label:'Slewing · sheet 35',map:{sl:'left',sr:'right'},
   translation:'<b>English reference:</b> Slewing = Slewing · Links drehen = Turn LEFT · Rechts drehen = Turn RIGHT · Poti Steuerpult = Potentiometer control panel · Digitaler Ausgang = Digital output · Druckkontakt = Pressure switch · Endschalter = Limit switch · Schleichgang = Slow speed · Pumpe = Pump · Freigabe/Bereit = Enable/ready.'}
 };
 let sheet='hoist';
 function setSheet(k){sheet=k;const d=sheets[k];if(!d)return;if(img){img.src=d.src;img.alt=d.alt;}if(trans)trans.innerHTML=d.translation;const routes={hoist:{lever:'M194 197 V492',a:'M340 575 V837 H426 V575',b:'M510 575 V837 H595 V575',fast:'M778 575 V628 V790 H887 V575'},jib:{lever:'M207 197 V492',a:'M377 642 V838 H462 V642',b:'M547 642 V838 H632 V642',fast:'M778 642 V790 H887 V642'},slew:{lever:'M207 197 V492',a:'M377 642 V838 H462 V642',b:'M547 642 V838 H632 V642',fast:'M778 642 V790 H887 V642'}};const r=routes[k];[['dbControlLeverFlow',r.lever],['dbControlValveA',r.a],['dbControlValveB',r.b],['dbControlFast',r.fast]].forEach(([id,path])=>$(id)?.setAttribute('d',path));
  // V28: Correct the HOISTING sheet overlay to the OEM Sheet 33 geometry only.
  // The +24 VDC upper rail starts at the drawn feed junction (x=181) and runs
  // to the far-right continuation arrow (x=1350). The ready branch is the
  // vertical conductor at x=400. Jib and slewing retain their V27 geometry.
  const readyX = k==='hoist' ? 400 : 510;
  const supplyRailPath = k==='hoist' ? 'M181 62 H1350' : k==='jib' ? 'M74 62 H1290' : `M74 62 H${readyX}`;
  $('dbControlSupplyFlow')?.setAttribute('d',supplyRailPath);
  $('dbControlReturnFlow')?.setAttribute('d',k==='jib'?'M74 86 H1150':'M74 86 H1144');
  $('dbControlReadyFlow')?.setAttribute('d',`M${readyX} 62 V492`);
  const terminalRoutes={
   hoist:{dbTerminal89Flow:'M1190 62 V492',dbTerminal90Flow:'M1190 382 H1314 V492',dbTerminal92Flow:'M1190 382 H1350 V492'},
   jib:{dbTerminal122Flow:'M510 62 V492',dbTerminal127Flow:'M1237 59 V719 H1126 V614',dbTerminal130Flow:'M1150 82 V111 H1224 V694 H1187 V614'},
   slew:{dbTerminal167Flow:'M1060 62 V492',dbTerminal170Flow:'M1120 86 V492'}
  };
  ['dbTerminal89Flow','dbTerminal90Flow','dbTerminal92Flow','dbTerminal122Flow','dbTerminal127Flow','dbTerminal130Flow','dbTerminal167Flow','dbTerminal170Flow'].forEach(id=>{const el=$(id);if(el)el.style.display='none'});
  Object.entries(terminalRoutes[k]||{}).forEach(([id,d])=>{const el=$(id);if(el){el.setAttribute('d',d);el.style.display=''}});
  $('dbEnglishHoistTitle')?.setAttribute('style',k==='hoist'?'display:block':'display:none');
  $('dbEnglishJibTitle')?.setAttribute('style',k==='jib'?'display:block':'display:none');
  $('dbEnglishSlewTitle')?.setAttribute('style',k==='slew'?'display:block':'display:none');
  $('dbControlReadyContactClosed')?.setAttribute('cx',readyX);$('dbControlReadyContactClosed')?.setAttribute('cy',k==='slew'?197:(k==='jib'?208:188));
  $('dbControlReadyContactBridge')?.setAttribute('d',`M${readyX-8} ${k==='slew'?197:(k==='jib'?208:188)} H${readyX+8}`);
  document.querySelectorAll('[data-oem-control]').forEach(b=>b.classList.toggle('active',b.dataset.oemControl===k));refresh();}
 document.querySelectorAll('[data-oem-control]').forEach(b=>b.addEventListener('click',()=>setSheet(b.dataset.oemControl)));
 function path(id,on,blocked){const e=$(id);if(!e)return;e.classList.toggle('live',!!on&&!blocked);e.classList.toggle('blocked',!!blocked);}
 function refresh(){
  const ids=['dbControlLeverFlow','dbControlValveA','dbControlValveB','dbControlFast'];ids.forEach(id=>path(id,false,false));
  ['dbControlSupplyFlow','dbControlReturnFlow','dbControlReadyFlow'].forEach(id=>path(id,false,false));
  ['dbControlDotA','dbControlDotB','dbControlDotFast'].forEach(id=>$(id)?.classList.remove('open'));
  let motion=null;try{motion=typeof activeMotion==='function'?activeMotion():null}catch(e){}
  const state=(typeof S!=='undefined'?S:{});const stopped=(typeof elecStopped!=='undefined'?elecStopped:false);const powered=!!(state.power&&!state.es&&state.start<=0&&!stopped);
  const safetyFault=document.querySelector('[data-safety-fault].active');
  const blocked=!!(state.es||safetyFault||!powered);
  const ready=!!(powered&&!blocked);
  ['dbControlSupplyFlow','dbControlReturnFlow','dbControlReadyFlow',
   'dbTerminal89Flow','dbTerminal90Flow','dbTerminal92Flow','dbTerminal122Flow','dbTerminal127Flow','dbTerminal130Flow','dbTerminal167Flow','dbTerminal170Flow'].forEach(id=>path(id,ready,blocked));
  const readyContact=$('dbControlReadyContactClosed'),readyBridge=$('dbControlReadyContactBridge');
  if(readyContact){readyContact.classList.toggle('closed',ready);readyContact.classList.toggle('open',!ready)}
  if(readyBridge){readyBridge.classList.toggle('closed',ready);readyBridge.classList.toggle('open',!ready)}
  let direction=null;
  if(sheet==='hoist')direction=motion==='hu'?'up':motion==='hd'?'down':null;
  if(sheet==='jib')direction=motion==='ju'?'up':motion==='jd'?'down':null;
  if(sheet==='slew')direction=motion==='sl'?'left':motion==='sr'?'right':null;
  const active=!!direction;
  if(active&&!blocked){path('dbControlLeverFlow',true,false);const outputA=(direction==='up'||direction==='left');path(outputA?'dbControlValveA':'dbControlValveB',true,false);if(sheet==='hoist'&&direction==='up'&&state.hs)path('dbControlFast',true,false);}
  if(active&&blocked){path('dbControlLeverFlow',false,true);const outputA=(direction==='up'||direction==='left');path(outputA?'dbControlValveA':'dbControlValveB',false,true);}
  const dot=direction==='up'?'dbControlDotA':direction==='down'?'dbControlDotB':direction==='left'?'dbControlDotA':direction==='right'?'dbControlDotB':null;
  if(dot)$(dot)?.classList.toggle('open',blocked);
  if(sheet==='hoist'&&state.hs&&active&&!blocked)$('dbControlDotFast')?.classList.remove('open');
  const readyBadge=$('dbControlReadyStatus');if(readyBadge){readyBadge.classList.toggle('inhibited',!ready);const span=readyBadge.querySelector('span');if(span)span.textContent=ready?'24 VDC SUPPLY LIVE · READY CONTACT 1K5.4 CLOSED':'SUPPLY / READY PERMISSIVE OPEN · CONTACT NOT CLOSED';}
  if(read){
   const names={hu:'HOIST UP',hd:'HOIST DOWN',ju:'JIB UP',jd:'JIB DOWN',sl:'SLEW LEFT',sr:'SLEW RIGHT'};
   const readyText=ready?'24 VDC SUPPLY: LIVE · ENABLE/READY CONTACT 1K5.4: CLOSED':'24 VDC SUPPLY / ENABLE: INHIBITED · READY CONTACT: OPEN';
   if(!active)read.textContent=readyText+'. Neutral lever: no directional solenoid output. The green animated path follows the upper +24 VDC supply rail and the 1K5.4 ready-operation branch; the blue path follows the upper 0 V return conductor.';
   else if(blocked)read.textContent=(names[motion]||'Motion command')+' requested, but the command is inhibited: check motor supply, emergency-stop chain, safety permissives and operating limits. '+readyText+'. No directional valve output is energized.';
   else read.textContent=(names[motion]||'Motion command')+' active. '+readyText+'. Cyan animation follows the selected OEM directional valve conductor; green animation follows the upper +24 VDC supply rail and 1K5.4 ready-operation branch; blue animation follows the upper 0 V return conductor. '+(sheet==='hoist'&&state.hs&&direction==='up'?'Fast-hoist output 3.10 / Q1.1.1.1.4 is also indicated where shown on sheet 33.':'');
  }
 }
 const topControl=document.querySelector('#nmfDraftingBoard [data-dbtab="control"]');
 if(topControl)topControl.addEventListener('click',()=>{setTimeout(refresh,40)});
 const topSafety=document.querySelector('#nmfDraftingBoard [data-dbtab="safety"]');
 if(topSafety)topSafety.addEventListener('click',()=>{setTimeout(refresh,40)});
 setInterval(refresh,120);setTimeout(()=>setSheet('hoist'),0);
})();

// script[15] id="v20OEMDiagramVisibilityRuntime"
(function(){
 const board=document.getElementById('nmfDraftingBoard');
 const mount=document.getElementById('ledBoardMount');
 if(!board||!mount)return;
 const control=document.getElementById('dbOemControl');
 const safety=document.getElementById('dbSafety');
 const old=document.getElementById('dbControl');
 const controlImg=document.getElementById('dbOemControlImage');
 const safetyImg=safety&&safety.querySelector('.db-oem-sheet-img');
 if(old)old.classList.add('hidden');
 function show(which){
   if(control)control.classList.toggle('hidden',which!=='control');
   if(safety)safety.classList.toggle('hidden',which!=='safety');
   if(old)old.classList.add('hidden');
   board.querySelectorAll('[data-dbtab]').forEach(b=>b.classList.toggle('selected',b.dataset.dbtab===which));
   requestAnimationFrame(()=>{
     const target=which==='safety'?safety:control;
     const img=which==='safety'?safetyImg:controlImg;
     if(target){target.style.display='block';target.style.visibility='visible';target.style.opacity='1';}
     if(img){img.style.display='block';img.style.visibility='visible';img.style.opacity='1';}
     const canvas=which==='safety'?safety?.querySelector('.db-oem-sheet-canvas'):document.getElementById('dbOemControlCanvas');
     if(canvas){canvas.style.display='block';canvas.style.visibility='visible';}
   });
 }
 board.querySelectorAll('[data-dbtab]').forEach(b=>{
   b.addEventListener('click',()=>{if(b.dataset.dbtab==='control'||b.dataset.dbtab==='safety')show(b.dataset.dbtab);});
 });
 const open=document.getElementById('liveElectricalTab');
 if(open)open.addEventListener('click',()=>{
   requestAnimationFrame(()=>{
     const selected=board.querySelector('[data-dbtab].selected');
     show(selected&&selected.dataset.dbtab==='safety'?'safety':'control');
   });
 });
 const close=document.getElementById('ledClose');
 if(close)close.addEventListener('click',()=>{});
 // Ensure the live tab opens on the OEM control sheet and never on a blank legacy canvas.
 show('control');
})();

// script[16] id="v25OemMotorFlowAndEnglishRuntime"
(function(){
 const $=id=>document.getElementById(id);
 const board=$('nmfDraftingBoard'); if(!board)return;
 const tabs=[...board.querySelectorAll('[data-dbtab]')];
 function show(which){
  ['control','safety','power'].forEach(k=>{const el=$('db'+k[0].toUpperCase()+k.slice(1));if(el)el.classList.toggle('hidden',k!==which)});
  const old=$('dbControl');if(old)old.classList.add('hidden');
  tabs.forEach(b=>b.classList.toggle('selected',b.dataset.dbtab===which));
  requestAnimationFrame(()=>{const panel=$('db'+which[0].toUpperCase()+which.slice(1));if(panel){panel.style.display='block';panel.style.visibility='visible';panel.style.opacity='1';} });
 }
 tabs.forEach(b=>b.addEventListener('click',()=>show(b.dataset.dbtab)));
 const open=$('liveElectricalTab');if(open)open.addEventListener('click',()=>{requestAnimationFrame(()=>{const sel=board.querySelector('[data-dbtab].selected');show(sel?.dataset.dbtab||'control')})});
 const lineIds=['dbMotorL1','dbMotorL2','dbMotorL3','dbMotorOut1','dbMotorOut2','dbMotorOut3','dbMotorDelta1','dbMotorDelta2','dbMotorDelta3','dbMotorStarBus','dbMotorStarLeg1','dbMotorStarLeg2','dbMotorStarLeg3'];
 function setLine(id,state){const e=$(id);if(e)e.classList.toggle('live',state==='live');if(e)e.classList.toggle('blocked',state==='blocked')}
 function render(){
  const st=(typeof S!=='undefined'?S:(window.S||{}));let safe=true;
  try{safe=typeof safetyCanStart==='function'?!!safetyCanStart():true}catch(e){}
  const running=!!(st.power&&!st.es&&st.start<=0&&safe);
  const starting=!!(st.power&&!st.es&&st.start>0&&safe);
  const inhibited=!!(st.es||!safe);
  const active=running||starting;
  lineIds.forEach(id=>setLine(id,active?'live':(inhibited?'blocked':'idle')));
  const main=$('dbMotorMainContact'),delta=$('dbMotorDeltaContact'),star=$('dbMotorStarContact');
  if(main){main.classList.toggle('active',active);main.classList.toggle('open',!active)}
  // Sheet 1 physical contactor references: 1K5.8 is the delta contactor and 1K5.9 is the star-point contactor.
  if(star){star.classList.toggle('active',starting);star.classList.toggle('open',!starting)}
  if(delta){delta.classList.toggle('active',running);delta.classList.toggle('open',!running)}
  // Only animate the active star/delta branch; the other branch remains visually inactive.
  ['dbMotorDelta1','dbMotorDelta2','dbMotorDelta3'].forEach(id=>setLine(id,running?'live':'idle'));
  ['dbMotorStarBus','dbMotorStarLeg1','dbMotorStarLeg2','dbMotorStarLeg3'].forEach(id=>setLine(id,starting?'live':'idle'));
  const read=$('dbMotorReadout');if(read){
   if(inhibited)read.textContent='Start inhibited: the OEM main-motor conductors are not energized because the emergency-stop / safety permissive is not healthy.';
   else if(starting)read.textContent='Star-start stage: 440 V three-phase supply is present through the main contactor 1K5.7. Star contactor 1K5.9 is shown active; delta contactor 1K5.8 remains open. Animated highlights follow the incoming phase conductors and the star-point branch shown on OEM Sheet 1.';
   else if(running)read.textContent='Run stage: main contactor 1K5.7 and delta contactor 1K5.8 are active; star contactor 1K5.9 is open. Animated highlights follow the three incoming phase conductors through the main contactor to motor terminals U1 / V1 / W1 and the delta connection conductors.';
   else read.textContent='Motor stopped · no energized main-motor conductor flow. Start the motor to see the OEM three-phase supply path, main contactor and star/delta stage animate on the original drawing.';
  }
 }
 setInterval(render,80);render();
 // Translate all German wording in simulator-authored diagram headings and status text; OEM device tags remain untouched.
 const textMap=[['LEISTUNGSKREIS','POWER CIRCUIT'],['STROMLAUFPLAN','ELECTRICAL SCHEMATIC'],['HUBWERK','HOIST'],['JIB / BOOM','JIB / BOOM'],['SLEWING','SLEWING'],['HAUPTMOTOR','MAIN MOTOR'],['HAUPTEINSPEISUNG','MAIN SUPPLY'],['SCHLEIFRING','SLIP RING'],['SCHALTSCHRANK','CONTROL CABINET'],['PUMPE','PUMP'],['POTI STEUERPULT','POTENTIOMETER CONTROL PANEL'],['DIGITALER AUSGANG','DIGITAL OUTPUT'],['ENDSCHALTER','LIMIT SWITCH'],['DRUCKKONTAKT','PRESSURE SWITCH'],['SCHLEICHGANG','SLOW SPEED'],['Schnellgang','Fast speed'],['Heben','Hoist up'],['Senken','Hoist down'],['Auftoppen','Jib up'],['Abtoppen','Jib down'],['Links drehen','Slew left'],['Rechts drehen','Slew right'],['Weiss','White'],['Braun','Brown'],['Gelb','Yellow'],['Grün','Green'],['Datum','Date'],['Bearb.','Drawn by'],['Gepr.','Checked by'],['Blatt','Sheet'],['von','of']];
 const walk=document.createTreeWalker(board,NodeFilter.SHOW_TEXT);const nodes=[];while(walk.nextNode()){const n=walk.currentNode;if(!n.parentElement?.closest('script,style'))nodes.push(n)}
 nodes.forEach(n=>{let v=n.nodeValue;for(const [a,b] of textMap)v=v.replace(new RegExp(a.replaceAll('.','\.'),'gi'),b);n.nodeValue=v});
})();

// script[17] id="v30ElectricalTabAndMotorRuntime"
(function(){
 const $=id=>document.getElementById(id);
 const board=$('nmfDraftingBoard'); if(!board)return;
 const tabs=[...board.querySelectorAll('[data-dbtab]')];
 function show(which){
  ['control','safety','power'].forEach(k=>{const el=$('db'+k[0].toUpperCase()+k.slice(1));if(el){el.classList.toggle('hidden',k!==which);el.style.display=k===which?'block':'none';el.style.visibility=k===which?'visible':'hidden';el.style.opacity=k===which?'1':'0';}});
  const oc=$('dbOemControl'); if(oc){oc.classList.toggle('hidden',which!=='control');oc.style.display=which==='control'?'block':'none';}
  const legacy=$('dbControl'); if(legacy)legacy.classList.add('hidden');
  tabs.forEach(b=>b.classList.toggle('selected',b.dataset.dbtab===which));
  if(which==='power'){const c=$('dbOemMotorCanvas'),im=$('dbOemMotorImage'),ov=$('dbMotorFlowOverlay');[c,im,ov].forEach(e=>{if(e){e.style.display='block';e.style.visibility='visible';e.style.opacity='1';}});}
 }
 tabs.forEach(b=>b.addEventListener('click',e=>{e.stopImmediatePropagation();show(b.dataset.dbtab);},{capture:true}));
 const open=$('liveElectricalTab'); if(open)open.addEventListener('click',()=>{const selected=board.querySelector('[data-dbtab].selected')?.dataset.dbtab||'control';setTimeout(()=>show(selected),120);},{capture:true});
 window.__nmfV30ShowElectricalTab=show;
 // The motor flow state engine remains tied to the simulator's actual start/stop and safety state.
 const extra=['dbMotorSupplyL1','dbMotorSupplyL2','dbMotorSupplyL3'];
 function syncSupply(){
  const st=(typeof S!=='undefined'?S:(window.S||{}));let safe=true;try{safe=typeof safetyCanStart==='function'?!!safetyCanStart():true}catch(e){}
  const active=!!(st.power&&!st.es&&safe);
  extra.forEach(id=>{const el=$(id);if(el){el.classList.toggle('live',active);el.classList.toggle('blocked',!!(st.es||!safe));}});
 }
 setInterval(syncSupply,80);syncSupply();
})();

// script[18] id="v32OemSafetyAndMotorRuntime"
(function(){
 const $=id=>document.getElementById(id);
 const board=$('nmfDraftingBoard'); if(!board)return;
 const setLive=(id,on,blocked=false)=>{const e=$(id);if(!e)return;e.classList.toggle('live',!!on&&!blocked);e.classList.toggle('dead',!on&&!blocked);e.classList.toggle('blocked',!!blocked)};
 const setBlade=(id,closed)=>{const e=$(id);if(!e)return;const x=Number(e.dataset.x||0),y=Number(e.dataset.y||0);e.setAttribute('d',closed?`M${x} ${y-12} L${x} ${y+12}`:`M${x} ${y-12} L${x+12} ${y+10}`);e.classList.toggle('closed',!!closed);e.classList.toggle('open',!closed)};
 // The contact blade coordinates are defined in the OEM sheet's 1458 x 1030 coordinate system.
 const bladeDefs={
  dbMotorMainBlade1:[612,480],dbMotorMainBlade2:[637,480],dbMotorMainBlade3:[662,480],
  dbMotorDeltaBlade1:[808,350],dbMotorDeltaBlade2:[832,350],dbMotorDeltaBlade3:[857,350],
  dbMotorStarBlade1:[1004,350],dbMotorStarBlade2:[1028,350],dbMotorStarBlade3:[1053,350]
 };
 Object.entries(bladeDefs).forEach(([id,[x,y]])=>{const e=$(id);if(e){e.dataset.x=String(x);e.dataset.y=String(y)}});
 function safeState(){
  let safe=true;try{safe=typeof safetyCanStart==='function'?!!safetyCanStart():true}catch(e){}
  const st=(typeof S!=='undefined'?S:(window.S||{}));
  const fault=!!board.querySelector('[data-safety-fault].active');
  return {st,safe:safe&&!fault&&!st.es};
 }
 function safetyRender(){
  const {st,safe}=safeState();
  // The hard-wired panel / ladder / switchboard E-stop contacts are a series chain.
  let faultName='', craneOn=false;
  try{if(typeof safetyModel!=='undefined'){faultName=safetyModel.fault||'';craneOn=!!safetyModel.craneOn;}}catch(e){}
  const panel=faultName==='estop-panel',ladder=faultName==='estop-ladder',switchboard=faultName==='estop-switchboard';
  const cut=panel?0:ladder?1:switchboard?2:-1;
  const sourceLive=craneOn||!!st.power;
  const chainIds=['dbEsFlowA','dbEsFlowB','dbEsFlowC'];
  chainIds.forEach((id,i)=>setLive(id,sourceLive&&(cut<0||i<=cut)));
  // The OEM Sheet 4 series chain feeds both monitored inputs S12 and S22 after the final NC E-stop contact.
  setLive('dbEsFlowD',sourceLive&&cut<0);setLive('dbEsFlowS12',sourceLive&&cut<0);setLive('dbEsFlowS22',sourceLive&&cut<0);
  const deck=faultName==='estop-deck';setLive('dbEsDeckFlow',sourceLive&&!deck);
  // Relay output / feedback section is live only after the monitored circuit is reset and ready.
  setLive('dbEsRelayFlow',sourceLive&&safe);
  const status=$('dbSafetyReadout');
  if(status && $('dbEsFlowS12')){
   status.textContent=(cut<0?'Series E-stop chain CLOSED · S12 and S22 inputs energized':'Series E-stop chain OPEN · downstream S12/S22 inputs de-energized')+(deck?' · Deck slip-ring E-stop branch OPEN':' · Deck slip-ring branch healthy')+'. Flow overlays follow the OEM Sheet 4 conductor routes.';
  }
 }
 function motorRender(){
  const {st,safe}=safeState();
  const powered=!!st.power, starting=powered&&!st.es&&safe&&Number(st.start)>0, running=powered&&!st.es&&safe&&!starting;
  const inhibited=!!st.es||!safe;
  const main=powered&&safe&&!st.es;
  const feed=['dbMotorSupplyL1','dbMotorSupplyL2','dbMotorSupplyL3'];
  const outs=['dbMotorOut1','dbMotorOut2','dbMotorOut3'];
  feed.forEach(id=>setLive(id,main,inhibited));
  outs.forEach(id=>setLive(id,main,inhibited));
  ['dbMotorDelta1','dbMotorDelta2','dbMotorDelta3','dbMotorDeltaFeed1','dbMotorDeltaFeed2','dbMotorDeltaFeed3','dbMotorDeltaPole1','dbMotorDeltaPole2','dbMotorDeltaPole3'].forEach(id=>setLive(id,running,inhibited));
  ['dbMotorStar1','dbMotorStar2','dbMotorStar3','dbMotorStarPole1','dbMotorStarPole2','dbMotorStarPole3','dbMotorStarBus'].forEach(id=>setLive(id,starting,inhibited));
  ['dbMotorMainBlade1','dbMotorMainBlade2','dbMotorMainBlade3'].forEach(id=>setBlade(id,main));
  ['dbMotorStarBlade1','dbMotorStarBlade2','dbMotorStarBlade3'].forEach(id=>setBlade(id,starting));
  ['dbMotorDeltaBlade1','dbMotorDeltaBlade2','dbMotorDeltaBlade3'].forEach(id=>setBlade(id,running));
  const read=$('dbMotorReadout');
  if(read){
   if(inhibited)read.textContent='START INHIBITED · Emergency-stop / safety permissive is not healthy. Main contactor 1K5.7 is open; star 1K5.9 and delta 1K5.8 are open. No downstream motor flow.';
   else if(starting)read.textContent='STAR START · Main contactor 1K5.7 CLOSED; star contactor 1K5.9 CLOSED; delta contactor 1K5.8 OPEN. Green/cyan animation follows the OEM Sheet 1 supply conductors and star-stage contacts.';
   else if(running)read.textContent='DELTA RUN · Main contactor 1K5.7 CLOSED; delta contactor 1K5.8 CLOSED; star contactor 1K5.9 OPEN. Animation follows the OEM Sheet 1 phase conductors, main contactor outputs and delta branch.';
   else read.textContent='MOTOR STOPPED · Main contactor 1K5.7, star contactor 1K5.9 and delta contactor 1K5.8 are OPEN. No energized motor feeder flow.';
  }
 }
 function forcePowerPanel(){
  const tab=board.querySelector('[data-dbtab="power"]');
  if(!tab||!tab.classList.contains('selected'))return;
  const panel=$('dbPower'),canvas=$('dbOemMotorCanvas'),img=$('dbOemMotorImage'),svg=$('dbMotorFlowOverlay');
  if(panel){panel.classList.remove('hidden');panel.style.setProperty('display','block','important');panel.style.visibility='visible';panel.style.opacity='1'}
  [canvas,img,svg].forEach(el=>{if(el){el.style.setProperty('display','block','important');el.style.visibility='visible';el.style.opacity='1'}});
 }
 board.addEventListener('click',e=>{const tab=e.target.closest('[data-dbtab]');if(tab&&tab.dataset.dbtab==='power')setTimeout(forcePowerPanel,60)},true);
 const open=$('liveElectricalTab');if(open)open.addEventListener('click',()=>setTimeout(forcePowerPanel,120),true);
 setInterval(()=>{safetyRender();motorRender();forcePowerPanel()},80);
 safetyRender();motorRender();
})();

// script[19] id="v34CompleteOemSafetyFlowRuntime"
(function(){
 window.__v34SafetyFlowActive=true;
 const $=id=>document.getElementById(id);
 const setFlow=(id,on)=>{const e=$(id);if(e){e.classList.toggle('live',!!on);e.classList.toggle('dead',!on)}};
 const setBlade=(id,closed,closedD,openD)=>{const e=$(id);if(!e)return;e.setAttribute('d',closed?closedD:openD);e.classList.toggle('closed',!!closed);e.classList.toggle('open',!closed)};
 const setTerminal=(id,on)=>{const e=$(id);if(e){e.classList.toggle('live',!!on);e.classList.toggle('dead',!on)}};
 const setState=(id,label,state)=>{const e=$(id);if(e){e.textContent=label;e.classList.toggle('live',state==='live');e.classList.toggle('wait',state==='wait')}};
 function render(){
  if(typeof safetyModel==='undefined')return;
  const fault=safetyModel.fault||'';
  const panel=fault==='estop-panel',ladder=fault==='estop-ladder',board=fault==='estop-switchboard',deck=fault==='estop-deck';
  const anyEstop=panel||ladder||board||deck||!!(typeof S!=='undefined'&&S.es);
  const mainChainOK=!panel&&!ladder&&!board&&!(typeof S!=='undefined'&&S.es&&fault!=='estop-deck');
  // The OEM Sheet 4 has two separate circuits: the three series NC E-stops, and the SR8/SR9 deck branch that energizes 1K4.1.
  const supplyAvailable=true; // Upstream OEM 1L1/1L2 control supply is available while the training circuit is powered.
  const deckCoilOn=supplyAvailable&&!deck;
  const deckAuxClosed=deckCoilOn;
  // S12/S22 are DOLD safety inputs fed by the three series NC E-stops. They are independent of the deck SR8/SR9 coil branch.
  const s12InputOK=mainChainOK;
  const s22InputOK=mainChainOK;
  const resetComplete=!safetyModel.latched&&!safetyModel.relayLatched;
  // DOLD release requires the S33 control feed, both safety input channels, and a completed reset.
  const relayOn=s12InputOK&&s22InputOK&&deckAuxClosed&&resetComplete&&!anyEstop;
  const releaseContactsClosed=relayOn;

  // Main upper supply and lower return rails remain energized while the control supply is present.
  setFlow('dbEsTopRail',supplyAvailable);
  setFlow('dbEsBottomRail',deckCoilOn||relayOn);

  // Three normally-closed emergency stops in series; current is shown only up to the first open contact.
  setFlow('dbEsFlowA',supplyAvailable);
  setFlow('dbEsFlowB',supplyAvailable&&!panel);
  setFlow('dbEsFlowC',supplyAvailable&&!panel&&!ladder);
  setFlow('dbEsFlowD',supplyAvailable&&mainChainOK);
  setFlow('dbEsFlowS12',supplyAvailable&&s12InputOK);
  setFlow('dbEsFlowS22',supplyAvailable&&s22InputOK);

  // Deck branch: L1 -> SR8/SR9 NC contact -> 1K4.1 coil -> L2.
  // The coil stays energized during a panel/ladder/switchboard trip because that branch is separate on the OEM sheet.
  setFlow('dbEsDeckFeed',supplyAvailable);
  setFlow('dbEsDeckToCoil',supplyAvailable&&deckCoilOn);
  setFlow('dbEsDeckCoilReturn',supplyAvailable&&deckCoilOn);

  // Coil 1K4.1 operates the NO auxiliary contact 13-14 in the S33 feeder.
  setFlow('dbEsDeckAuxFeed',supplyAvailable);
  setFlow('dbEsDeckS33Feed',supplyAvailable&&deckAuxClosed);
  // DOLD internal relay logic is represented by terminal and release-state indicators, not a made-up conductor inside the OEM relay symbol.
  setFlow('dbEsRelayFlow',false);

  // Mechanically actuate each contact blade over the exact OEM contact position.
  setBlade('dbBladePanel',!panel,'M306 186 V196','M306 186 L318 196');
  setBlade('dbBladeLadder',!ladder,'M306 347 V357','M306 347 L318 357');
  setBlade('dbBladeBoard',!board,'M306 446 V457','M306 446 L318 457');
  setBlade('dbBladeDeck',!deck,'M1066 272 V284','M1066 272 L1078 284');
  setBlade('dbBladeDeckAux',deckAuxClosed,'M526 149 V160','M526 149 L538 160');
  const halo=$('dbK41CoilHalo');if(halo)halo.classList.toggle('live',deckCoilOn);

  // Terminal LEDs represent the DOLD input/output state; they do not invent internal copper conductors inside the relay block.
  setTerminal('dbTermPanelA',supplyAvailable);setTerminal('dbTermPanelB',!panel);
  setTerminal('dbTermLadderA',!panel);setTerminal('dbTermLadderB',!ladder);
  setTerminal('dbTermBoardA',!panel&&!ladder);setTerminal('dbTermBoardB',mainChainOK);
  setTerminal('dbTermDeckA',supplyAvailable);setTerminal('dbTermDeckB',deckCoilOn);
  setTerminal('dbTermDeckAuxA',supplyAvailable);setTerminal('dbTermDeckAuxB',deckAuxClosed);
  setTerminal('dbTermS12',s12InputOK);setTerminal('dbTermS22',s22InputOK);setTerminal('dbTermS33',deckAuxClosed);

  setState('dbK41CoilStatus',deckCoilOn?'ENERGIZED':'DE-ENERGIZED',deckCoilOn?'live':'off');
  setState('dbK41AuxStatus',deckAuxClosed?'13–14 CLOSED':'13–14 OPEN',deckAuxClosed?'live':'off');
  setState('dbS12Status',s12InputOK?'INPUT HEALTHY':'NO INPUT FLOW',s12InputOK?'live':'off');
  setState('dbS22Status',s22InputOK?'INPUT HEALTHY':'NO INPUT FLOW',s22InputOK?'live':'off');
  setState('dbS33Status',deckAuxClosed?'FEED AVAILABLE':'FEED INTERRUPTED',deckAuxClosed?'live':'off');
  setState('dbS21Status',relayOn?'OUTPUT ACTIVE':'NO OUTPUT / INACTIVE',relayOn?'live':'off');
  setState('dbSafetyReleaseStatus',releaseContactsClosed?'13–14 / 23–24 CLOSED':'13–14 / 23–24 OPEN',releaseContactsClosed?'live':'off');
  setState('dbSafetyLoopStatus',anyEstop?'TRIPPED / INTERRUPTED':relayOn?'HEALTHY / RELEASED':'INPUTS HEALTHY · RESET REQUIRED',anyEstop?'off':relayOn?'live':'wait');
  setState('dbSafetyReleasePathStatus',relayOn?'RELEASE PATH ACTIVE':'NO RELEASE FLOW · OUTPUTS OFF',relayOn?'live':'off');
  setState('dbDoldS33Step',deckAuxClosed?'S33 CONTROL FEED':'S33 FEED OPEN',deckAuxClosed?'live':'off');
  setState('dbDoldInputsStep',s12InputOK&&s22InputOK?'S12 / S22 HEALTHY':'S12 / S22 INTERRUPTED',s12InputOK&&s22InputOK?'live':'off');
  setState('dbDoldLogicStep',relayOn?'DOLD BD ENABLED':'DOLD BD INHIBITED',relayOn?'live':(!anyEstop&&resetComplete?'wait':'off'));
  setState('dbDoldOutputStep',relayOn?'S21/PE + 13–14 / 23–24 ON':'S21/PE + 13–14 / 23–24 OFF',relayOn?'live':'off');

  const note=$('dbSafetyLogicNote');
  if(note){
   if(deck){note.textContent='DECK E-STOP TRIPPED: the SR8/SR9 normally-closed contact opens. Coil 1K4.1 de-energizes, its NO auxiliary contact 13–14 opens, and the S33 control feed is interrupted. The separate 2S4.1 / 1S4.2 / 1S4.3 input string may remain physically closed (S12/S22 wires can still be present), but DOLD is not enabled and S21/PE plus release contacts 13–14 / 23–24 have no release output.';}
   else if(panel||ladder||board){const who=panel?'control-panel E-stop 2S4.1':ladder?'access-ladder E-stop 1S4.2':'switchboard E-stop 1S4.3';note.textContent='SERIES E-STOP TRIPPED: '+who+' is open. The S12/S22 monitored input loop is interrupted, so DOLD 1A4.1 is inhibited and its safety release contacts 13–14 / 23–24 are open. The deck SR8/SR9 branch is a separate OEM circuit; unless the deck E-stop itself is tripped, coil 1K4.1 and its NO auxiliary 13–14 stay energized/closed and the S33 control feed can remain present. There is nevertheless NO internal DOLD release path to S21/PE or the safety outputs.';}
   else if(relayOn){note.textContent='SAFETY CIRCUIT RELEASED: 2S4.1, 1S4.2 and 1S4.3 are closed in series; SR8/SR9 is closed; coil 1K4.1 is energized; its NO auxiliary contact 13–14 supplies DOLD S33. S12/S22 inputs are healthy, DOLD is reset, and release contacts 13–14 / 23–24 are closed.';}
   else {note.textContent='E-STOP WIRING HEALTHY, RESET REQUIRED: SR8/SR9 energizes coil 1K4.1 and closes auxiliary contact 13–14 to make the S33 control feed available. The three series E-stops provide healthy S12/S22 inputs. DOLD release remains inactive until the required reset is accepted. No automatic restart is simulated.';}
  }

  const read=$('dbSafetyReadout');
  if(read){
   const trip=panel?'2S4.1 control-panel E-stop':ladder?'1S4.2 access-ladder E-stop':board?'1S4.3 switchboard E-stop':deck?'deck E-stop via SR8/SR9':null;
   if(trip)read.textContent='SAFETY TRIP · '+trip+' actuated. Follow the highlighted interrupted conductor. The DOLD release path is interrupted: no release flow is available at the safety outputs 13–14 / 23–24. Restore the device and perform the required reset before restarting.';
   else if(relayOn)read.textContent='SAFETY CIRCUIT RELEASED · 1K4.1 coil energized, 1K4.1 auxiliary 13–14 closed, S33 feeder available, S12/S22 inputs healthy and DOLD release outputs closed.';
   else read.textContent='SAFETY INPUTS HEALTHY · 1K4.1 deck branch energized and S33 feeder available. DOLD 1A4.1 is awaiting reset; release outputs remain open.';
  }
 }
 document.addEventListener('click',e=>{if(e.target.closest('#safetyReset,#safetyRestore,#craneSelector,[data-safety-fault],#bEs,#bRst'))setTimeout(render,0)});
 document.addEventListener('change',e=>{if(e.target.closest('[data-safety-fault]'))setTimeout(render,0)});
 setInterval(render,70);
 render();
})();

// script[20] 
/* NMF navigation layout: keep the operation simulator behind its menu and expose the two OEM circuits as dedicated top-level pages. */
(function(){
 function arrangeNmfPages(){
  const relay=document.getElementById('oemRelayPanel');
  const brake=document.getElementById('powerCircuitPanel');
  const relayMount=document.getElementById('oemRelayPageMount');
  const brakeMount=document.getElementById('brakeCircuitPageMount');
  if(brake && brakeMount){ brakeMount.appendChild(brake); }
  if(relay && relayMount){ relayMount.appendChild(relay); }
 }
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',arrangeNmfPages,{once:true});
 else arrangeNmfPages();
})();

// script[21] id="nmf-emergency-stop-combined-runtime"
(function(){
  function combineEmergencyStopAndPilotCard(){
    const safetyPanel=document.getElementById('dbSafety');
    const pilotCard=document.getElementById('pilotCardPanel');
    if(!safetyPanel || !pilotCard) return false;

    // Keep the original OEM sheet 4 safety circuit and place the 1A36.1
    // interference pilot print card directly beneath it in the same Safety tab.
    if(pilotCard.parentElement !== safetyPanel){
      safetyPanel.appendChild(pilotCard);
    }

    const safetyTab=document.querySelector('.db-tabs [data-dbtab="safety"]');
    if(safetyTab) safetyTab.textContent='EMERGENCY STOP CIRCUIT';

    const safetyHeading=safetyPanel.querySelector('.db-oem-sheet-head b');
    if(safetyHeading) safetyHeading.textContent='EMERGENCY STOP CIRCUIT · OEM DRAWING 824-0700-141 (4) · SHEET 4';

    const safetyAria=safetyPanel.getAttribute('aria-label');
    if(safetyAria) safetyPanel.setAttribute('aria-label','Emergency stop circuit and interference pilot print card 1A36.1');
    return true;
  }
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',combineEmergencyStopAndPilotCard,{once:true});
  }else{
    combineEmergencyStopAndPilotCard();
  }
  // The live electrical drawer relocates the schematic board at runtime.
  // Re-apply after the board is mounted so the pilot card stays inside its Safety tab.
  window.addEventListener('load',combineEmergencyStopAndPilotCard,{once:true});
})();

// script[22] id="nmf-safety-tab-order-runtime"
(function(){
  function restoreSafetyTabContents(){
    const safetyPanel=document.getElementById('dbSafety');
    const pilotCard=document.getElementById('pilotCardPanel');
    if(!safetyPanel || !pilotCard) return;

    const tab=document.querySelector('.db-tabs [data-dbtab="safety"]');
    if(tab) tab.textContent='SAFETY CIRCUIT';

    const heading=safetyPanel.querySelector('.db-oem-sheet-head b');
    if(heading) heading.textContent='EMERGENCY STOP CIRCUIT · OEM DRAWING 824-0700-141 (4) · SHEET 4';

    const meta=safetyPanel.querySelector('.db-oem-sheet-head span');
    if(meta) meta.textContent='Original emergency-stop wiring geometry and DIN symbols preserved · 230 V AC / 60 Hz';

    const safetyHeader=safetyPanel.querySelector('.db-oem-sheet-head');
    if(safetyHeader){
      safetyPanel.insertBefore(pilotCard,safetyHeader);
    }else{
      safetyPanel.insertBefore(pilotCard,safetyPanel.firstChild);
    }

    safetyPanel.setAttribute('aria-label','Safety Circuit tab containing the Interference Pilot Print Card 1A36.1 and Emergency Stop Circuit');
  }
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',restoreSafetyTabContents,{once:true});
  }else restoreSafetyTabContents();
  window.addEventListener('load',restoreSafetyTabContents,{once:true});
})();
