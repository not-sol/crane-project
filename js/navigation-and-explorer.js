/* ==========================================================================
   Main Menu Navigation, Crane Parts Explorer & Electrical Diagram Explorer
   ========================================================================== */

// script[3] 
// Main-menu navigation: pages are physically removed from layout when inactive.
// The simulator is shown ONLY after the top-level CRANE OPERATION tab is clicked.
function openAppPage(id, source='menu'){
  const pages = document.querySelectorAll('.appPage');
  const targetId = (id === 'operationPage' && source !== 'top-nav')
    ? 'homePage' : id;
  pages.forEach(page => {
    const show = page.id === targetId;
    page.hidden = !show;
    page.classList.toggle('active', show);
  });
  if(targetId === 'operationPage' && window.GL && window.GL.r){
    window.GL.r.setSize(700,520,false);
  }
  document.querySelectorAll('.appnav button[data-page]').forEach(button =>
    button.classList.toggle('active', button.dataset.page === targetId)
  );
  window.scrollTo({top:0,behavior:'smooth'});
}
document.querySelectorAll('.appnav button[data-page]').forEach(button =>
  button.addEventListener('click',()=>openAppPage(button.dataset.page,'top-nav'))
);
document.querySelectorAll('[data-open]').forEach(button =>
  button.addEventListener('click',()=>openAppPage(button.dataset.open,'home-card'))
);
// Start with every section except the home menu actually hidden.
document.querySelectorAll('.appPage').forEach(page => {
  const show = page.id === 'homePage';
  page.hidden = !show;
  page.classList.toggle('active', show);
});
document.getElementById('checkAnswer')?.addEventListener('click',()=>{const v=document.querySelector('input[name="q1"]:checked')?.value;document.getElementById('answerFeedback').textContent=v==='a'?'Correct. The lever signal is processed by the PLC, which then switches the relevant output to the solenoid.':'Not quite. Review the live electrical diagram and try again.';});
// Part catalogue: component descriptions follow the supplied PowerPoint; mechanical details not visible in the schematic are identified as general assembly references.
const partData={
 rearSheave:{name:'Rear sheave assembly',tag:'Hoisting / rope lead sheave',desc:'The sheave guides the hoist wire rope and changes its direction as the rope travels between the winch and boom head. The rear sheave group is shown on the NMF crane overview image. The exact reeving and internal bearing arrangement must be confirmed with the mechanical manual.',items:['Sheave wheel and machined rope groove','Shaft / axle and retaining hardware','Rolling-element bearings and seals','Side plates / cheek plates and rope guards','Load pin (1B10.1) — load-sensing pin at the OEM-designated rope load measurement point; it may be integrated with a sheave pin but is not automatically the same as the sheave axle','Mounting brackets and lubrication points'],svg:'sheave'},
 jibHeadSheave:{name:'Jib-head sheave group',tag:'Boom tip / rope guidance',desc:'The jib-head sheaves guide the hoist rope at the boom tip. The presentation identifies the load pin (1B10.1), floodlights and aviation obstruction light as jib-related equipment.',items:['Sheave wheel and rope groove','Sheave shaft / pin','Bearings, spacers and seals','Rope guards and side plates','Load pin 1B10.1 (load monitoring)','Floodlight 1E40.1 / 1E40.2','Aviation warning light 3S38.2'],svg:'sheave'},
 hookBlock:{name:'Hook block',tag:'Lower pulley assembly',desc:'A heavy-duty lower pulley assembly suspended from the wire rope at the jib head. It carries the hook and redirects the rope through the moving sheaves.',items:['Hook and safety latch','Hook nut / swivel (configuration dependent)','Block side plates','Moving sheave wheels and pins','Bearings and spacers','Rope reeving path'],svg:'hook'},
 jib:{name:'Boom / jib assembly',tag:'Luffing structure',desc:'The movable lattice boom supports the hoisting rope and hook. The NMF presentation lists load pin 1B10.1, floodlights 1E40.1/1E40.2 and aviation warning light 3S38.2 as jib-mounted items.',items:['Main boom chords and lattice bracing','Jib head sheave group','Hoisting wire rope','Load pin 1B10.1','Floodlights 1E40.1 / 1E40.2','Aviation obstruction warning light 3S38.2','Luffing winch rope lead'],svg:'jib'},
 cabin:{name:'Operator cabin & control desks',tag:'Operator station',desc:'The operator cabin houses operating controls, displays, alarms and monitoring instruments. The presentation identifies left and right operating desks: left desk for slewing/luffing and general system status; right desk for hoisting, capacity selection and fast-speed mode.',items:['Left operating desk 3A1 — slewing / luffing','Right operating desk 2A1 — hoisting / capacity / fast speed','Joystick lever potentiometers','Status displays and indicators','Heater 1R39.1/2 and thermostat 1B39.1','Wiper 1M31.1'],svg:'cabin'},
 machinery:{name:'Slewing platform & machinery housing',tag:'Drive / hydraulic / electrical equipment',desc:'The slewing platform rotates above the pedestal and supports the cabin, boom and machinery housing. The housing contains electrical, hydraulic and mechanical equipment.',items:['Main electric motor (1.0)','Main electrical cabinet','Hoisting and luffing winches / drums (mechanical arrangement to be checked)','Gear cam limit switches: HW1–HW6 and WW0–WW7','Rotary position encoders: hoisting drum 1G9.1 and luffing drum 1G9.2','Heeling / trim sensor 1A731','Hydraulic control solenoid valves and protection sensors','Brake release solenoids and pressure monitoring'],svg:'motor'},
 pedestal:{name:'Pedestal, foundation & slip ring',tag:'Fixed support / rotary electrical interface',desc:'The pedestal transfers crane loads to the ship deck and supports the rotating upper structure. The slip-ring assembly carries electrical power and control signals across the rotating interface.',items:['Pedestal structure and deck foundation','Slip ring assembly SR0–SR17','Access ladder E-stop 1S4.2','Deck / foundation E-stop SR8 and SR9','Slewing bearing / ring gear (mechanical detail to verify)','Cable routing and protective earth bonding'],svg:'pedestal'}
};
function partSvg(type){
 if(type==='sheave')return `<svg viewBox="0 0 520 190"><g fill="none" stroke="#b9d1df" stroke-width="8"><path d="M45 28H475M45 162H475"/><path d="M80 28V162M440 28V162"/></g><circle cx="260" cy="95" r="70" fill="#263f52" stroke="#56d6e8" stroke-width="8"/><circle cx="260" cy="95" r="48" fill="#07121d" stroke="#8ba6b8" stroke-width="9"/><circle cx="260" cy="95" r="16" fill="#ffb84a" stroke="#ffe0a0" stroke-width="4"/><path d="M190 95 Q260 160 330 95" stroke="#e4edf2" stroke-width="7" fill="none"/><path d="M260 95L360 40" stroke="#ffb84a" stroke-width="3" stroke-dasharray="6 5"/><text x="370" y="36" fill="#ffcf78" font-size="13">Pin / load sensor*</text><text x="260" y="184" text-anchor="middle" fill="#a9c3d2" font-size="12">Illustrative sheave assembly — not to scale</text></svg>`;
 if(type==='hook')return `<svg viewBox="0 0 520 190"><g stroke="#9fb9c8" stroke-width="8" fill="none"><path d="M250 5V50M180 50H320M190 50V125M310 50V125"/></g><rect x="170" y="55" width="180" height="80" rx="10" fill="#263f52" stroke="#56d6e8" stroke-width="5"/><circle cx="220" cy="94" r="27" fill="#081520" stroke="#9fb9c8" stroke-width="7"/><circle cx="300" cy="94" r="27" fill="#081520" stroke="#9fb9c8" stroke-width="7"/><path d="M260 135V153Q260 183 290 177Q308 171 300 157" fill="none" stroke="#ffb84a" stroke-width="12"/><text x="260" y="188" text-anchor="middle" fill="#a9c3d2" font-size="12">Hook block assembly — illustrative</text></svg>`;
 if(type==='jib')return `<svg viewBox="0 0 520 190"><path d="M30 145L450 25L475 42L50 165Z" fill="#9aafbb" opacity=".25" stroke="#6ccddd" stroke-width="3"/><path d="M35 145L455 27M50 165L475 42M85 132L102 151M150 114L167 132M220 94L238 113M290 74L308 94M360 54L378 74" stroke="#a9c5d3" stroke-width="5"/><path d="M450 27V90" stroke="#ffb84a" stroke-width="3"/><text x="260" y="188" text-anchor="middle" fill="#a9c3d2" font-size="12">Lattice boom / jib — illustrative</text></svg>`;
 if(type==='cabin')return `<svg viewBox="0 0 520 190"><path d="M120 145V55L300 35L365 65V145Z" fill="#29475a" stroke="#61d7e8" stroke-width="5"/><path d="M145 70L275 55V115H145Z" fill="#8ec5d4" opacity=".45" stroke="#b7d9e4" stroke-width="3"/><path d="M295 58L345 75V118H295Z" fill="#8ec5d4" opacity=".35" stroke="#b7d9e4" stroke-width="3"/><path d="M130 145H385M165 145V170M350 145V170" stroke="#a9c5d3" stroke-width="6"/><text x="260" y="188" text-anchor="middle" fill="#a9c3d2" font-size="12">Operator cabin — illustrative</text></svg>`;
 if(type==='motor')return `<svg viewBox="0 0 520 190"><rect x="120" y="55" width="180" height="90" rx="18" fill="#29475a" stroke="#56d6e8" stroke-width="5"/><path d="M140 55V145M160 55V145M180 55V145M200 55V145" stroke="#9ab4c2" stroke-width="5"/><circle cx="300" cy="100" r="28" fill="#0a1724" stroke="#ffb84a" stroke-width="6"/><path d="M328 100H420" stroke="#a9c5d3" stroke-width="12"/><text x="260" y="188" text-anchor="middle" fill="#a9c3d2" font-size="12">Motor / pump drive — illustrative</text></svg>`;
 return `<svg viewBox="0 0 520 190"><path d="M160 20H360V165H160Z" fill="#344e60" stroke="#56d6e8" stroke-width="5"/><path d="M160 80H360M200 20V165M320 20V165" stroke="#a9c5d3" stroke-width="5"/><circle cx="260" cy="92" r="35" fill="#0a1724" stroke="#ffb84a" stroke-width="7"/><text x="260" y="188" text-anchor="middle" fill="#a9c3d2" font-size="12">Pedestal / rotary interface — illustrative</text></svg>`;
}
function showPart(key){const d=partData[key];if(!d)return;document.querySelectorAll('.hotspot').forEach(b=>b.classList.toggle('active',b.dataset.part===key));document.querySelectorAll('.part-chip').forEach(b=>b.classList.toggle('active',b.dataset.part===key));document.getElementById('partDetail').innerHTML=`<div class="translation">${d.tag}</div><h3>${d.name}</h3><div class="part-illustration">${partSvg(d.svg)}</div><p>${d.desc}</p><b>Assembly / related components</b><ul>${d.items.map(x=>`<li>${x}</li>`).join('')}</ul>`;}
document.querySelectorAll('.hotspot').forEach(b=>b.addEventListener('click',()=>showPart(b.dataset.part)));
const idx=document.getElementById('partsIndex');Object.entries(partData).forEach(([k,v])=>{const b=document.createElement('button');b.className='part-chip';b.dataset.part=k;b.textContent=v.name;b.onclick=()=>showPart(k);idx.appendChild(b)});
// Electrical schematic flow follows the lever direction and simulator permissives.
const motionMeta={hu:{label:'HOIST UP',sheet:'hoist',out:'Hook-up valve 2.1.1a · 1X4:15–16',pot:'3R33.1 · hoist lever',desc:'Hoist-up command: lever potentiometer → hoisting controller 1A33.1 → hook-up output → valve coil 2.1.1a.'},hd:{label:'HOIST DOWN',sheet:'hoist',out:'Hook-down valve 2.1.1b · 1X4:17–18',pot:'3R33.1 · hoist lever',desc:'Hoist-down command: lever potentiometer → hoisting controller 1A33.1 → hook-down output → valve coil 2.1.1b.'},hf:{label:'FAST HOIST UP',sheet:'hoist',out:'Fast-speed valve 3.10 · 1X4:19–20',pot:'3R33.1 · hoist lever + fast-speed selection',desc:'Fast hoist up: hook-up command plus separate fast-speed output Q1.1.1.1.4 through 1K26.1 contacts to valve 3.10. The fast valve is a separate speed stage.'},ju:{label:'JIB UP',sheet:'luff',out:'Jib-up valve 2.1.1a · 1X4:21–22',pot:'2R34.1 · jib lever',desc:'Jib-up command: lever potentiometer → luffing controller 1A34.1 → jib-up valve output.'},jd:{label:'JIB DOWN',sheet:'luff',out:'Jib-down valve 2.1.1b · 1X4:23–24',pot:'2R34.1 · jib lever',desc:'Jib-down command: lever potentiometer → luffing controller 1A34.1 → jib-down valve output.'},sl:{label:'SLEW LEFT',sheet:'slew',out:'Turn-left valve · 1X4:25–26',pot:'2R35.1 · slewing lever',desc:'Slew-left command: lever potentiometer → slewing controller 1A35.1 → turn-left valve output.'},sr:{label:'SLEW RIGHT',sheet:'slew',out:'Turn-right valve · 1X4:27–28',pot:'2R35.1 · slewing lever',desc:'Slew-right command: lever potentiometer → slewing controller 1A35.1 → turn-right valve output.'}};
let forcedMotion=null,elecRunning=true,elecStopped=false;
const drawImgs={hoist:'assets/images/schematic-hoist-ref.png',luff:'assets/images/schematic-luff-ref.png',slew:'assets/images/schematic-slew-ref.png'};
const oemImg=document.getElementById('oemDrawing'),potPath=document.getElementById('tracePot'),outPath=document.getElementById('traceOut'),fastPath=document.getElementById('traceFast');let shownSheet='';
function activeMotion(){if(forcedMotion)return forcedMotion;const sel=document.getElementById('motionSelect').value;if(sel!=='live')return sel;let I={l:0,s:0,h:0};try{I=inp()}catch(e){}if(Math.abs(I.h)>.12)return I.h>0?'hu':'hd';if(Math.abs(I.l)>.12)return I.l>0?'ju':'jd';if(Math.abs(I.s)>.12)return I.s<0?'sl':'sr';return null;}
function setMotionVisual(k,enabled){
 const meta=k?motionMeta[k]:null;const isBlocked=!!(k&&!enabled);const oemKey=meta?meta.sheet:'hoist';if(window.drawImgs&&drawImgs[oemKey])document.getElementById('oemDrawing').src=drawImgs[oemKey];
 const routeIds=['w-supply','w-return','w-safe','w-lever-supply','w-analog','w-plc-supply','w-do','w-coil','w-coil-return','w-fast-branch','w-fast-return','w-limit'];
 routeIds.forEach(id=>{const e=document.getElementById(id);if(e)e.classList.remove('active','blocked')});
 document.querySelectorAll('#liveWiring .device').forEach(e=>e.classList.remove('active','blocked'));
 const activate=(ids,cls='active')=>ids.forEach(id=>document.getElementById(id)?.classList.add(cls));
 document.getElementById('diagramTitle').textContent=meta?(meta.sheet==='hoist'?'HOISTING · HOIST':meta.sheet==='luff'?'LUFFING · JIB / BOOM':'SLEWING · SLEWING'):'CONTROL CIRCUIT · NEUTRAL';
 document.getElementById('leverName').textContent=meta?meta.pot:'Joystick potentiometer';
 document.getElementById('leverTag').textContent=meta?meta.label:'Sollwertgeber / Neutral';
 document.getElementById('outputTag').textContent=meta?meta.out:'Digital output / OFF';
 document.getElementById('coilTag').textContent=meta?(k==='hf'?'Fast-speed coil 3.10':meta.out.split('·')[0]):'Valve coil / OFF';
 const limit=!!(S&&S.block&&String(S.block).toLowerCase().includes('limit'));
 if(meta){
   activate(['node-lever','node-plc']);activate(['w-lever-supply','w-analog','w-plc-supply']);
   if(enabled){activate(['node-safety','node-output','node-coil','w-supply','w-safe','w-do','w-coil','w-return','w-coil-return']);if(k==='hf')activate(['node-fast','w-fast-branch','w-fast-return']);}
   else {activate(['node-safety','node-output','node-coil'],'blocked');activate(['w-safe','w-do','w-coil'],'blocked');}
   if(limit){activate(['node-limit','w-limit'],'blocked');activate(['node-output','node-coil'],'blocked');}
 }else{activate(['node-safety']);}
 document.getElementById('limitText').textContent=limit?'Limit reached — movement inhibited':'Limit switch healthy / no active end position';
 document.getElementById('flowExplain').textContent=meta?(meta.desc+(enabled?' Electrical route highlighted from the lever input through PLC output wiring to the valve coil.':' Lever signal detected, but the output path is inhibited until Start and safety permissives are healthy.')):'Neutral: no lever command. All movement output paths are de-energized.';
}
function refreshElectrical(){let k=activeMotion();const running=!!(S&&S.power&&!S.es&&S.start<=0&&!elecStopped);const command=!!k;const enabled=command&&running;setMotionVisual(k,enabled);const meta=k?motionMeta[k]:null;const status=document.getElementById('electricalStates');const limit=!!(S&&S.block&&String(S.block).toLowerCase().includes('limit'));const rows=[['Lever input',meta?meta.label:'Neutral',command],['Safety permissive',running?'Healthy / enabled':'Not enabled',running],['PLC output',enabled?'Energized':'OFF / inhibited',enabled],['Solenoid valve',enabled?meta.out:'De-energized',enabled],['Limit switch',limit?'Limit active':'Normal',limit]];status.innerHTML=rows.map((r,i)=>`<li><i class="state-led ${r[2]?(i===4?'warn':'on'):''}"></i><b>${r[0]}:</b> ${r[1]}</li>`).join('');document.querySelectorAll('.cmd[data-command]').forEach(b=>b.classList.toggle('active',forcedMotion===b.dataset.command));}
function startElectrical(){elecStopped=false;elecRunning=true;try{if(!S.power)power();}catch(e){}}
function stopElectrical(){elecStopped=true;forcedMotion=null;pad.l=pad.s=pad.h=0;try{keys.clear()}catch(e){}}
function resetElectrical(){elecStopped=false;forcedMotion=null;pad.l=pad.s=pad.h=0;try{reset()}catch(e){}}
document.getElementById('elecStart').onclick=startElectrical;document.getElementById('elecStop').onclick=stopElectrical;document.getElementById('elecReset').onclick=resetElectrical;
document.getElementById('motionSelect').addEventListener('change',()=>{forcedMotion=null;refreshElectrical()});
document.querySelectorAll('.cmd[data-command]').forEach(b=>{const k=b.dataset.command;const press=e=>{e.preventDefault();forcedMotion=k;const map={hu:[0,0,1],hd:[0,0,-1],hf:[0,0,1],ju:[1,0,0],jd:[-1,0,0],sl:[0,-1,0],sr:[0,1,0]};const [l,s,h]=map[k];pad.l=l;pad.s=s;pad.h=h;if(k==='hf'){try{S.hs=true}catch(e){}}refreshElectrical()};const release=()=>{if(forcedMotion===k){forcedMotion=null;pad.l=pad.s=pad.h=0;refreshElectrical()}};b.addEventListener('pointerdown',press);b.addEventListener('pointerup',release);b.addEventListener('pointerleave',release);b.addEventListener('pointercancel',release)});
// Stop/reset should also respond to the simulator's own E-stop and reset controls.
const oldEstop=estop;window.estop=function(){oldEstop();elecStopped=true;forcedMotion=null;pad.l=pad.s=pad.h=0};
document.getElementById('oemDrawing').src=drawImgs.hoist;setInterval(refreshElectrical,80);refreshElectrical();


// Static component photographs: NMF presentation photographs first; generic references are labelled as such.
const partPhotoSets={"rearSheave":[{"src":"https://www.brunnhuber.de/fileadmin/_processed_/e/e/csm_DSCN2889_bearbeitet_1b98a40eb7.jpg","caption":"Rope sheave / block reference","note":"Generic reference photo; not identified as the exact NMF assembly."},{"src":"assets/images/part-photo-01.jpg","caption":"Hoist winch rope drum","note":"Photograph from the supplied NMF training presentation."},{"src":"assets/images/part-photo-02.jpg","caption":"Load pin","note":"Photograph from the supplied NMF training presentation."}],"jibHeadSheave":[{"src":"https://www.brunnhuber.de/fileadmin/_processed_/e/e/csm_DSCN2889_bearbeitet_1b98a40eb7.jpg","caption":"Boom-head sheave block reference","note":"Generic reference photo; confirm the exact NMF arrangement from the mechanical manual."},{"src":"assets/images/part-photo-02.jpg","caption":"Load pin","note":"Photograph from the supplied NMF training presentation."},{"src":"assets/images/part-photo-03.jpg","caption":"Jib floodlight","note":"Photograph from the supplied NMF training presentation."}],"hookBlock":[{"src":"https://www.chinacranemanufacturer.com/uploads/201814733/sinokocranes-lifting-hook-assembly31295549033.jpg","caption":"Multi-sheave hook block","note":"Generic reference photo; not the exact NMF hook block."},{"src":"assets/images/part-photo-02.jpg","caption":"Load pin","note":"Photograph from the supplied NMF training presentation."}],"jib":[{"src":"assets/images/part-photo-04.jpg","caption":"NMF lattice boom / jib","note":"Cropped from the NMF crane photograph in the supplied presentation."},{"src":"assets/images/part-photo-03.jpg","caption":"Jib floodlight","note":"Photograph from the supplied NMF training presentation."},{"src":"assets/images/part-photo-05.jpg","caption":"Complete NMF crane","note":"Photograph from the supplied NMF training presentation."}],"cabin":[{"src":"https://seatracker.org/i/p/80/71/8071db73ca9aac096dfbeee1658a97e1.jpg","caption":"Marine crane operator cabin","note":"Generic reference photo; cabin layout may differ from this NMF crane."},{"src":"assets/images/part-photo-06.jpg","caption":"NMF operator cabin","note":"Cropped from the NMF crane photograph in the supplied presentation."},{"src":"assets/images/part-photo-07.jpg","caption":"Main electrical cabinet","note":"Photograph from the supplied NMF training presentation."}],"machinery":[{"src":"assets/images/part-photo-08.jpg","caption":"Main electric motor","note":"Photograph from the supplied NMF training presentation."},{"src":"assets/images/part-photo-07.jpg","caption":"Main electrical cabinet","note":"Photograph from the supplied NMF training presentation."},{"src":"assets/images/part-photo-09.jpg","caption":"Limit switch assembly","note":"Photograph from the supplied NMF training presentation."},{"src":"assets/images/part-photo-10.jpg","caption":"Rotary position encoder","note":"Photograph from the supplied NMF training presentation."},{"src":"assets/images/part-photo-11.jpg","caption":"Heeling / trim sensor","note":"Photograph from the supplied NMF training presentation."},{"src":"assets/images/part-photo-01.jpg","caption":"Hoist winch drum","note":"Photograph from the supplied NMF training presentation."}],"pedestal":[{"src":"assets/images/part-photo-12.jpg","caption":"NMF pedestal and slewing base","note":"Cropped from the NMF crane photograph in the supplied presentation."},{"src":"assets/images/part-photo-05.jpg","caption":"Complete NMF crane","note":"Photograph from the supplied NMF training presentation."}]};
showPart=function(key){
 const d=partData[key];if(!d)return;
 document.querySelectorAll('.hotspot').forEach(b=>b.classList.toggle('active',b.dataset.part===key));
 document.querySelectorAll('.part-chip').forEach(b=>b.classList.toggle('active',b.dataset.part===key));
 const photos=partPhotoSets[key]||[];
 const gallery=photos.map(p=>`<figure class="part-photo-card"><img loading="lazy" src="${p.src}" alt="${p.caption}" onerror="this.style.display='none'"><figcaption>${p.caption}<small>${p.note}</small></figcaption></figure>`).join('');
 document.getElementById('partDetail').innerHTML=`<div class="translation">${d.tag}</div><h3>${d.name}</h3><div class="part-photo-grid">${gallery}</div><p>${d.desc}</p><b>Assembly / related components</b><ul>${d.items.map(x=>`<li>${x}</li>`).join('')}</ul><p class="safety-footnote">Photo note: images labelled NMF are taken from the supplied training presentation. Generic reference photographs are illustrative only and must not be treated as exact NMF component specifications.</p>`;
};
showPart('rearSheave');
// V9 SAFETY INTERLOCK TRAINING MODEL — references and scenarios from the supplied NMF PowerPoint slides 64–74.
let safetyModel={fault:null,latched:true,craneOn:false,relayLatched:true};
const safetyFaults={
 'estop-panel':{label:'Control panel emergency stop (2S4.1)',type:'estop',detail:'2S4.1 opens the monitored S33 to S12/S22 loop. Safety relay 1A4.1 drops out; contacts 13–14 and 23–24 open.'},
 'estop-ladder':{label:'Access ladder emergency stop (1S4.2)',type:'estop',detail:'1S4.2 opens the monitored S33 to S12/S22 loop. Safety relay 1A4.1 drops out; contacts 13–14 and 23–24 open.'},
 'estop-switchboard':{label:'Switchboard emergency stop (1S4.3)',type:'estop',detail:'1S4.3 opens the monitored S33 to S12/S22 loop. Safety relay 1A4.1 drops out; contacts 13–14 and 23–24 open.'},
 'estop-deck':{label:'Deck emergency stop (SR8/SR9, relay 1K4.1)',type:'estop',detail:'Deck E-stop releases relay 1K4.1. Its 13–14 contact opens the monitored loop and drops safety relay 1A4.1.'},
 'motor-overload':{label:'Main motor full-protection trip (1A4.2)',type:'monitor',detail:'Motor protection 1A4.2 trips. Its 95–96 fault contact is reported to PLC input module 1A11.1; the main motor and movement are inhibited in this training model.'},
 'hoist-overspeed':{label:'Hoisting overspeed (1S8.1 → I0.6)',type:'monitor',detail:'Hoisting speed monitor 1S8.1 reports a fault at PLC input I0.6. Hoisting brake outputs are inhibited and a failure alarm is indicated.'},
 'jib-overspeed':{label:'Jib overspeed (1S8.2 → I0.7)',type:'monitor',detail:'Jib speed monitor 1S8.2 reports a fault at PLC input I0.7. Jib brake outputs are inhibited and a failure alarm is indicated.'},
 'load-pin-failure':{label:'Load pin failure (1B10.1)',type:'monitor',detail:'Load pin 1B10.1 (0–10 V) reports a fault to analog module 1A10.1. Load-pin failure and overload/failure indications are shown.'},
 'oil-temp-85':{label:'Oil temperature reaches 85°C (1P32.1)',type:'monitor',detail:'Temperature contact 1P32.1 reports the 85°C condition to PLC input I0.0.3.0.1. The simulator inhibits movement; exact restrictions depend on the unavailable PLC program.'}
};
function safetyHealthy(){return !safetyModel.fault&&!S.es}
function safetyCanStart(){return safetyHealthy()&&!safetyModel.latched&&safetyModel.craneOn}
function safetyLog(t,k='w'){log(t,k)}
function stopForSafety(){S.power=false;S.start=0;S.v={l:0,s:0,h:0};S.block='Safety interlock active';}
function triggerSafetyFault(key){
 const f=safetyFaults[key];if(!f)return;
 safetyModel.fault=key;safetyModel.latched=true;
 if(f.type==='estop')safetyModel.relayLatched=true;
 S.es=f.type==='estop';if(S.es)document.getElementById('bEs')?.classList.add('act');stopForSafety();
 if(key==='oil-temp-85')S.oil=85;
 safetyLog('SAFETY TRIP: '+f.label+'. '+f.detail,'e');
 updateSafetyUi();
}
function restoreSafetyFault(){
 if(!safetyModel.fault){safetyLog('No active safety fault to restore.','k');return}
 const f=safetyFaults[safetyModel.fault],old=safetyModel.fault;
 safetyModel.fault=null;S.es=false;document.getElementById('bEs')?.classList.remove('act');
 if(old==='oil-temp-85')S.oil=60;
 safetyModel.latched=true;
 S.block='Waiting for safety reset';
 safetyLog('Condition restored: '+f.label+'. The safety latch remains set. Press Safety reset (1S7.4 / PLC I0.3).','w');
 updateSafetyUi();
}
function resetSafety(){
 if(safetyModel.fault||S.es){safetyLog('RESET INHIBITED: restore the active fault and release all emergency stops first.','e');updateSafetyUi();return}
 safetyModel.latched=false;safetyModel.relayLatched=false;
 safetyLog('Safety reset accepted (1S7.4 → PLC I0.3). Safety relay and monitoring conditions are healthy.','k');
 S.block='';
 updateSafetyUi();
}
function toggleCraneSelector(){
 safetyModel.craneOn=!safetyModel.craneOn;
 if(!safetyModel.craneOn)stopForSafety();
 safetyLog('Crane selector 2S7.1 / 2S7.2: '+(safetyModel.craneOn?'CRANE ON':'CRANE OFF')+'.','k');
 updateSafetyUi();
}
function updateSafetyUi(){
 const fault=safetyModel.fault,meta=fault?safetyFaults[fault]:null,estop=!!(meta&&meta.type==='estop');
 const ready=safetyCanStart();
 const relayDropped=estop||!!safetyModel.relayLatched;
 const lamp=document.getElementById('safetyLamp'),status=document.getElementById('safetyStatus');
 if(lamp){lamp.className='safety-badge '+(fault?'tripped':ready?'ready':'waiting');lamp.textContent=fault?'TRIPPED':ready?'READY':'RESET REQUIRED'}
 if(status){status.className='safety-status '+(fault?'tripped':ready?'ready':'');status.textContent=meta?meta.label+' — '+meta.detail: safetyModel.latched?'All conditions restored. Press Safety reset (1S7.4) before starting.':!safetyModel.craneOn?'Safety chain healthy. Select CRANE ON (2S7.2), then start the motor.':'All pre-start interlocks healthy. Crane is ready for start.'}
 const sel=document.getElementById('craneSelector');if(sel){sel.textContent='Crane selector: '+(safetyModel.craneOn?'ON':'OFF');sel.classList.toggle('active',safetyModel.craneOn)}
 document.querySelectorAll('[data-safety-fault]').forEach(b=>b.classList.toggle('active',b.dataset.safetyFault===fault));
 const chainIds=['panel','ladder','switchboard','deck'];
 chainIds.forEach(id=>{const el=document.getElementById('sd-contact-'+id);if(!el)return;el.classList.remove('healthy','tripped');const key=({panel:'estop-panel',ladder:'estop-ladder',switchboard:'estop-switchboard',deck:'estop-deck'})[id];const opened=fault===key;el.classList.add(opened?'tripped':'healthy');const blade=el.querySelectorAll('path')[el.querySelectorAll('path').length-1];if(blade)blade.setAttribute('d',opened?({panel:'M104 86 L140 66',ladder:'M239 86 L277 66',switchboard:'M374 86 L412 66',deck:'M507 86 L547 66'})[id]:({panel:'M104 86 H142',ladder:'M239 86 H277',switchboard:'M374 86 H412',deck:'M507 86 H547'})[id])});
 const relay=document.getElementById('sd-relay');if(relay){relay.classList.remove('healthy','tripped');relay.classList.add(relayDropped?'tripped':'healthy')}
 ['sd-outcontact13','sd-outcontact23'].forEach(id=>{const el=document.getElementById(id);if(!el)return;el.classList.remove('healthy','tripped');el.classList.add(relayDropped?'tripped':'healthy');const paths=el.querySelectorAll('path'),blade=paths[paths.length-1];if(blade){const a=id==='sd-outcontact13';blade.setAttribute('d',relayDropped?(a?'M266 176 L292 158':'M526 224 L552 206'):(a?'M266 176 H292':'M526 224 H552'))}});
 ['sd-feed','sd-return'].forEach(id=>{const el=document.getElementById(id);if(el){el.classList.toggle('energized',!estop);el.classList.toggle('tripped',estop)}});
 ['sd-out13','sd-out23'].forEach(id=>{const el=document.getElementById(id);if(el){el.classList.toggle('energized',!relayDropped);el.classList.toggle('tripped',relayDropped)}});
 const rows=[
  ['Safety relay 1A4.1',relayDropped?'DROPPED OUT / RESET REQUIRED':'ENERGIZED / HEALTHY',!relayDropped],
  ['Deck E-stop relay 1K4.1',fault==='estop-deck'?'Dropped out':'Energized',fault!=='estop-deck'],
  ['Motor full protection 1A4.2',fault==='motor-overload'?'TRIPPED':'Healthy',fault!=='motor-overload'],
  ['Hoist speed monitor 1S8.1 / I0.6',fault==='hoist-overspeed'?'FAULT':'Healthy',fault!=='hoist-overspeed'],
  ['Jib speed monitor 1S8.2 / I0.7',fault==='jib-overspeed'?'FAULT':'Healthy',fault!=='jib-overspeed'],
  ['Load pin 1B10.1 / 1A10.1',fault==='load-pin-failure'?'FAULT':'Healthy',fault!=='load-pin-failure'],
  ['Oil temperature 1P32.1',fault==='oil-temp-85'?'85°C TRIP':(S.oil.toFixed(0)+'°C'),fault!=='oil-temp-85'],
  ['Crane ON selector 2S7.2',safetyModel.craneOn?'ON':'OFF',safetyModel.craneOn],
  ['Safety reset 1S7.4 / I0.3',safetyModel.latched?'RESET REQUIRED':'RESET COMPLETE',!safetyModel.latched],
  ['PLC ready output 1A6.1 / Q0.5',ready?'READY':'NOT READY',ready]
 ];
 const box=document.getElementById('safetyInputs');if(box)box.innerHTML=rows.map(r=>'<div><b>'+r[0]+':</b> <span class="'+(r[2]?'good':'bad')+'">'+r[1]+'</span></div>').join('');
}
document.querySelectorAll('[data-safety-fault]').forEach(b=>b.addEventListener('click',()=>triggerSafetyFault(b.dataset.safetyFault)));
document.getElementById('safetyRestore')?.addEventListener('click',restoreSafetyFault);
document.getElementById('safetyReset')?.addEventListener('click',resetSafety);
document.getElementById('craneSelector')?.addEventListener('click',toggleCraneSelector);
const v8Power=power;
power=function(){if(S.power){v8Power();return}if(!safetyCanStart()){safetyLog('START BLOCKED: '+(safetyModel.fault?safetyFaults[safetyModel.fault].label:safetyModel.latched?'Safety reset is required.':'Crane selector is OFF (2S7.2).'),'e');updateSafetyUi();return}v8Power()};
bPow.onclick=power;
const v8Estop=estop;
estop=function(){v8Estop();if(S.es){safetyModel.fault='estop-panel';safetyModel.latched=true;stopForSafety()}else{if(safetyModel.fault==='estop-panel')safetyModel.fault=null;safetyModel.latched=true;stopForSafety()}updateSafetyUi()};
bEs.onclick=estop;
const v8Update=update;
update=function(dt){if(!safetyCanStart()&&S.power)stopForSafety();if(!safetyCanStart())S.v={l:0,s:0,h:0};v8Update(dt)};
const v8Reset=reset;
reset=function(){v8Reset();safetyModel={fault:null,latched:true,craneOn:false};updateSafetyUi()};
bRst.onclick=reset;
updateSafetyUi();
// Translate visible German labels in the interface and SVG training diagrams.
(function(){
 const terms=[
  [/FREIGABE\s*\/\s*READY FOR OPERATION/gi,'READY FOR OPERATION'],[/NOT AUS/gi,'EMERGENCY STOP'],
  [/HEBEN/gi,'HOIST UP'],[/SENKEN/gi,'HOIST DOWN'],[/AUFTOPPEN/gi,'JIB UP'],[/ABTOPPEN/gi,'JIB DOWN'],
  [/LINKS DREHEN/gi,'SLEW LEFT'],[/RECHTS DREHEN/gi,'SLEW RIGHT'],[/SCHNELLGANG/gi,'FAST SPEED'],
  [/HUBWERK/gi,'HOIST'],[/SLEWING/gi,'SLEWING'],[/AUSLEGER/gi,'JIB / BOOM'],[/STEUERPULT/gi,'CONTROL PANEL'],
  [/ENDSCHALTER/gi,'LIMIT SWITCH'],[/DRUCKKONTAKT/gi,'PRESSURE SWITCH'],[/SCHLEICHGANG/gi,'SLOW SPEED'],
  [/ÖLKÜHLER/gi,'OIL COOLER'],[/GETRIEBEÖLKÜHLER/gi,'GEAR OIL COOLER'],[/BETRIEBSBEREIT/gi,'READY FOR OPERATION'],
  [/KRAN AUS/gi,'CRANE OFF'],[/KRAN EIN/gi,'CRANE ON'],[/RÜCKSTELLEN/gi,'RESET'],[/PRÜFUNG/gi,'TEST'],
  [/NEIGUNG/gi,'HEELING'],[/DRUCK HUBWERK/gi,'HOIST PRESSURE'],[/DRUCKSENSOR DEFEKT/gi,'PRESSURE SENSOR FAULT'],
  [/ÖLTEMPERATUR/gi,'OIL TEMPERATURE'],[/STÖRUNG/gi,'FAULT'],[/DREIECK/gi,'DELTA'],[/STERN/gi,'STAR'],
  [/PUMPE/gi,'PUMP'],[/WEISS/gi,'WHITE'],[/BRAUN/gi,'BROWN'],[/GELB/gi,'YELLOW'],[/GRÜN/gi,'GREEN']
 ];
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode()){const n=walker.currentNode;if(!n.parentElement?.closest('script,style'))nodes.push(n);}
 nodes.forEach(n=>{let v=n.nodeValue;for(const [re,to] of terms)v=v.replace(re,to);n.nodeValue=v});
})();
