/* ==========================================================================
   NMF Electrical Drafting Board, Tabs & Live Electrical Drawer Docking
   ========================================================================== */

// script[4] 
(function(){
 const board=document.getElementById('nmfDraftingBoard'); if(!board)return;
 const $=id=>document.getElementById(id);
 let tab='control';
 function showTab(t){tab=t;['control','safety','power'].forEach(x=>{ const el=$('db'+x[0].toUpperCase()+x.slice(1)); if(el)el.classList.toggle('hidden',x!==t);}); const oc=$('dbOemControl'); if(oc)oc.classList.toggle('hidden',t!=='control'); const oldc=$('dbControl'); if(oldc)oldc.classList.add('hidden'); board.querySelectorAll('[data-dbtab]').forEach(b=>b.classList.toggle('selected',b.dataset.dbtab===t));}
 board.querySelectorAll('[data-dbtab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.dbtab)));
 const wire=(id,state)=>{const e=$(id);if(e)e.setAttribute('class','wire'+(state==='live'?' live':state==='blocked'?' blocked':''));};
 const device=(id,state)=>{const e=$(id);if(e)e.setAttribute('class','device'+(state==='on'?' on':state==='block'?' block':''));};
 function refresh(){
   let k=null;try{k=activeMotion()}catch(e){}
   const running=!!(window.S&&S.power&&!S.es&&S.start<=0&&!window.elecStopped);
   const cmd=!!k, limit=!!(S&&S.block&&String(S.block).toLowerCase().includes('limit'));
   const enabled=cmd&&running&&!limit;
   const fast=k==='hf';
   const labels={hu:'HOIST UP',hd:'HOIST DOWN',hf:'FAST HOIST UP / SCHNELLGANG',ju:'JIB UP',jd:'JIB DOWN',sl:'SLEW LEFT',sr:'SLEW RIGHT'};
   $('dbMotionLabel').textContent='COMMAND: '+(labels[k]||'NEUTRAL')+' · '+(enabled?'OUTPUT ENERGIZED':cmd?'INHIBITED':'NO OUTPUT');
   if(tab==='control'){
     const isHoist=k==='hu'||k==='hd'||k==='hf', isJib=k==='ju'||k==='jd', isSlew=k==='sl'||k==='sr';
     $('dbCircuitName').textContent=isHoist?'HOISTING · HOIST':isJib?'JIB / LUFFING · JIB / BOOM':isSlew?'SLEWING · SLEWING':'SELECT LEVER TO TRACE CIRCUIT';
     $('c-output-tag').textContent=enabled?(fast?'Q1.1.1.4 / FAST VALVE':'Direction output ON'):'Q output: OFF';
     $('c-coil-tag').textContent=enabled?'Coil energized / angezogen':'Coil de-energized / abgefallen';
     $('c-limit-tag').textContent=limit?'Limit reached / Endschalter betätigt':'Normal / contact in normal state';
     ['c-pos','c-neg','c-pot-supply','c-pot-return','c-plc-supply'].forEach(id=>wire(id,cmd?'live':'idle'));
     wire('c-pot-signal',cmd?'live':'idle');wire('c-plc-do',enabled?'live':cmd?'blocked':'idle');wire('c-valve-wire',enabled?'live':cmd?'blocked':'idle');wire('c-valve-return',enabled?'live':'idle');
     wire('c-fast-feed',fast&&enabled?'live':fast?'blocked':'idle');wire('c-fast-return',fast&&enabled?'live':'idle');wire('c-limit-wire',limit?'blocked':'idle');
     device('c-lever',cmd?'on':'');device('c-plc',cmd?'on':'');device('c-output',enabled?'on':cmd?'block':'');device('c-valve',enabled?'on':cmd?'block':'');device('c-fast',fast&&enabled?'on':fast?'block':'');device('c-limit',limit?'block':'');
     $('dbFoot').textContent=enabled?(fast?'Fast hoisting selected: direction output plus the separate fast-speed branch are highlighted. The fast-speed relay/valve is shown separately from the hook-up direction valve.':'Lever command active: the lever supply/signal wiring, controller output and selected valve coil are highlighted.'):cmd?'Command detected but output inhibited by STOP, E-stop, power state or limit condition.':'Neutral lever: no directional valve coil is energized.';
   } else if(tab==='safety'){
     $('dbCircuitName').textContent='OEM EMERGENCY-STOP SAFETY CIRCUIT · SHEET 4';
     const f=(typeof safetyModel!=='undefined')?safetyModel.fault:null;
     const estop=!!(f&&safetyFaults[f]&&safetyFaults[f].type==='estop');
     $('dbFoot').textContent=estop?'OEM sheet 4 shown above: an emergency-stop contact or deck-stop branch is tripped. The cyan current path stops at the opened contact; reset is required.':'OEM sheet 4 shown above: the original series E-stop wiring and separate deck slip-ring branch are displayed. Animated overlays indicate the simulated circuit state without changing the source drawing.';
   } else {
     $('dbCircuitName').textContent='MAIN MOTOR POWER · HAUPTSTROMKREIS';
     const ok=!!(S&&S.power&&!S.es);
     ['p-feed1','p-feed2','p-feed3','p-to-contactor','p-motor-wires','p-coupling'].forEach(id=>wire(id,ok?'live':'idle'));
     ['p-breaker','p-contactor','p-motor','p-pump'].forEach(id=>device(id,ok?'on':''));
     $('dbFoot').textContent=ok?'Main motor power path energized in the training simulation. Directional valve coils remain in the separate 24 V DC control circuit.':'Main motor power path de-energized.';
   }
 }
 const oldRefresh=window.refreshElectrical;
 if(typeof oldRefresh==='function')window.refreshElectrical=function(){oldRefresh();refresh()};
 setInterval(refresh,120);board.addEventListener('click',()=>setTimeout(refresh,0));showTab('control');refresh();
})();

// script[5] 
(function(){
 const drawer=document.getElementById('liveElectricalDrawer');
 const board=document.getElementById('nmfDraftingBoard');
 const mount=document.getElementById('ledBoardMount');
 const openBtn=document.getElementById('liveElectricalTab');
 const closeBtn=document.getElementById('ledClose');
 if(!drawer||!board||!mount||!openBtn)return;
 const originalParent=board.parentElement;
 const originalNext=board.nextSibling;
 // Reuse the same SVG schematic that powers the Electrical Diagram lesson.
 // Its existing live-state engine animates the actual drawn conductor paths.
 mount.appendChild(board);
 function syncStatus(){
   const el=document.getElementById('dbMotionLabel');
   const status=document.getElementById('ledCommand');
   if(el&&status)status.textContent=el.textContent;
 }
 openBtn.addEventListener('click',()=>{
   drawer.classList.add('open');
   board.style.display='block';
   syncStatus();
 });
 closeBtn.addEventListener('click',()=>drawer.classList.remove('open'));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')drawer.classList.remove('open')});
 setInterval(syncStatus,120);
})();

// script[6] 
(function(){
 let lastKey=null;
 const controlTab=document.querySelector('#nmfDraftingBoard [data-dbtab="control"]');
 function check(){
  if(typeof activeMotion!=='function')return;
  let key=null;try{key=activeMotion()}catch(e){}
  if(key&&key!==lastKey&&controlTab)controlTab.click();
  lastKey=key;
  const label=document.getElementById('dbMotionLabel');
  const status=document.getElementById('ledCommand');
  if(label&&status)status.textContent=label.textContent;
 }
 setInterval(check,100);
})();
