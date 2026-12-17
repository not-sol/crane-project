// @ts-nocheck
/* ==========================================================================
   NMF DKII Simulator Engine (Three.js r174 + OrbitControls + GLTFLoader + Zustand)
   ========================================================================== */
import { simulatorStore } from "../store/simulatorStore";
import type { Crane3DBridge } from "./crane3d";

export function initSimulatorEngine(bridge: Crane3DBridge): void {
  const THREE = bridge.THREE;

/* ==========================================================================
   NMF DKII 3D Marine Crane Simulator Core (Three.js, Physics, CC3000, Safety)
   ========================================================================== */

// script[2] 
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), D=Math.PI/180;
// NMF DKII geometry calibrated to OEM Drawing 824-0700-141 (4), Sheet 16 (WW0–WW7 / 1A14.1) & Sheet 56 (radius/load limits).
const A_FOR_R=(r,L=27.8,off=2.2)=>Math.acos(clamp((r-off)/L,-1,1))/D;
const P={swl:45,swl40:40,swl45:45,swlGrab:10,L:27.8,piv:11,off:2.2,aMin:A_FOR_R(29.5),aMax:A_FOR_R(3.5),aMin45:A_FOR_R(26.5),aMax45:A_FOR_R(4.0),aSlowIn:A_FOR_R(6.0),aWW3:A_FOR_R(24.0),luff:(A_FOR_R(3.5)-A_FOR_R(29.5))/90,slew:0.8*6,hHi:30/60,hLo:15/60,hiLimitT:0,Mmax:0,rMin:3.5,rMin40:3.5,rMin45:4.0,rSlowIn:6.0,rWW3:24.0,rMax45:26.5,rMax:29.5,rMax40:29.5,motorKW:185};
const initCargo=()=>[
 {n:"Container",m:12,x:-7,y:18,w:6,d:2.6,h:2.6,c:"#4aa3df"},
 {n:"Steel coil",m:28,x:-8,y:-12,w:3.4,d:3.4,h:2,c:"#c98a4a"},
 {n:"Module",m:38,x:6,y:24,w:5,d:4,h:3,c:"#46c27a"},
 {n:"Heavy unit",m:45,x:8,y:12,w:4.4,d:3.6,h:2.8,c:"#e6a23c"},
 {n:"Overload test",m:52,x:-4,y:-28,w:5,d:5,h:3,c:"#e5484d"}].map(o=>(o.z=0,o));
const zones=[[25,-12],[25,0],[25,12]];
let opMode='easy';
const makeInitialState=()=>({power:false,start:0,es:false,hs:true,grab:false,park:false,loadStep45:true,fastBypass:false,horn:false,cabinLight:false,wiper:false,jibWarn:false,floodLight:false,leverMoved:false,brakeActive:false,a:55,th:0,z:8,v:{l:0,s:0,h:0},oil:38,hours:0,c:null,kw:0,block:""});
const modeSnapshots={easy:null,hard:null};
let S,cargo,flags={};
function cloneModeSnapshot(){
 const cargoCopy=cargo.map(o=>({...o}));
 const attachedIdx=S.c?cargo.indexOf(S.c):-1;
 const sCopy={...S,v:{...S.v},c:attachedIdx>=0?cargoCopy[attachedIdx]:null};
 const curElecTab=elecBoard?.querySelector('[data-dbtab].selected')?.dataset.dbtab||'control';
 const safetyCopy=typeof safetyModel!=='undefined'?{...safetyModel}:{fault:null,latched:true,craneOn:false,relayLatched:true,powerRequested:false};
 return{S:sCopy,cargo:cargoCopy,flags:{...flags},viewMode:typeof mode==='string'?mode:'gl',elecTab:curElecTab,safety:safetyCopy};
}
function reset(){S=makeInitialState();window.S=S;cargo=initCargo();flags={};
 const l=document.getElementById(opMode==='hard'?'hardLog':'log');if(l)l.innerHTML='';log((opMode==='hard'?'Hard Mode ready. ':'Ready. ')+"Start the motor (P) to begin.","k");}
function log(t,k=""){const l=document.getElementById(opMode==='hard'?'hardLog':'log');if(!l)return;const d=document.createElement('div');d.className=k;d.textContent=new Date().toLocaleTimeString()+"  "+t;l.appendChild(d);l.scrollTop=l.scrollHeight}
function flag(n,c,t,k="w"){if(c&&!flags[n])log(t,k);flags[n]=c}
// geometry & OEM Sheet 16 / Sheet 56 radius-load envelope
const R=a=>P.off+P.L*Math.cos(a*D), tipZ=a=>P.piv+P.L*Math.sin(a*D);
const pos=(r,th)=>[r*Math.sin(th*D),r*Math.cos(th*D)];
function swlAtRadius(r){
 if(S.grab)return P.swlGrab;
 if(opMode==='hard'&&!S.loadStep45)return P.swl40;
 return(r>=P.rMin45-0.02&&r<=P.rMax45+0.02)?P.swl45:P.swl40;
}
function radiusLimitsForLoad(m){
 if(!S.c){
  return{rMin:P.rMin40,rMax:P.off+P.L,aMin:0,aMax:P.aMax,minTag:"WW7 (3.5 m max. 40 t)",maxTag:"WW0 (Parkposition · 0° / 30.0 m)"};
 }
 if(!S.grab&&m>P.swl40){
  return{rMin:P.rMin45,rMax:P.rMax45,aMin:P.aMin45,aMax:P.aMax45,minTag:"WW6 (4.0 m max. 45 t)",maxTag:"WW2 (26.5 m max. 45 t)"};
 }
 return{rMin:P.rMin40,rMax:P.rMax40,aMin:P.aMin,aMax:P.aMax,minTag:"WW7 (3.5 m max. 40 t)",maxTag:"WW1 (29.5 m max. 40 t)"};
}
// Exact Sheet 56 cam limit switch states based on horizontal distance R(a) from crane center to jib tip
function wwStates(r,a){
 return{
  WW0:a>0.5?1:0,
  WW1:r<P.rMax40-0.02?1:0,
  WW2:r<P.rMax45-0.02?1:0,
  WW3:r<P.rWW3-0.02?1:0,
  WW5:r>P.rSlowIn+0.02?1:0,
  WW6:r>P.rMin45+0.02?1:0,
  WW7:r>P.rMin40+0.02?1:0
 };
}
function ground(x,y){if(Math.abs(x)<=14&&Math.abs(y)<=45)return 0;if(x>=16&&x<=34&&Math.abs(y)<=25)return -3;return -6}
function support(x,y,ex){let g=ground(x,y);for(const k of cargo){if(k===ex)continue;if(Math.abs(x-k.x)<k.w/2&&Math.abs(y-k.y)<k.d/2)g=Math.max(g,k.z+k.h)}return g}
function floorAt(x,y){return S.c?support(x,y,S.c)+S.c.h+1.5:support(x,y)+0.5}
// input
const keys=new Set(),pad={l:0,s:0,h:0};
function inp(){
 const k=c=>keys.has(c)?1:0;
 if(opMode==='hard'){
  // NMF DK II Left Console (WASD: W=Luff Down/out, S=Luff Up/in, A=Turn Left, D=Turn Right) + Right Console (ArrowUp/ArrowDown: Hoist)
  return{
   l:clamp(k('KeyS')-k('KeyW')+pad.l,-1,1),
   s:clamp(k('KeyD')-k('KeyA')+pad.s,-1,1),
   h:clamp(k('ArrowUp')-k('ArrowDown')+pad.h,-1,1)
  };
 }
 return{l:clamp(k('KeyW')-k('KeyS')+pad.l,-1,1),s:clamp(k('ArrowRight')-k('ArrowLeft')+pad.s,-1,1),h:clamp(k('ArrowUp')-k('ArrowDown')+pad.h,-1,1)};
}
function motorOn(){if(!S.power)power();}
function motorOff(){if(S.power)power();}
function setFastBypass(on){
 if(opMode!=='hard')return;
 const next=!!on;
 if(S.fastBypass!==next){
  S.fastBypass=next;
  if(next)log("By-Pass Fast Speed pushbutton HELD (Space): fast-speed valve 3.10 / 1K24.6 enabled.","k");
 }
}
let hornAudioCtx=null,hornAudioNodes=null;
function setHornAudio(active){
 const shouldPlay=Boolean(active)&&(opMode!=='hard'||Boolean(typeof safetyModel!=='undefined'&&safetyModel?.powerRequested));
 try{
  if(shouldPlay){
   if(hornAudioNodes)return;
   const AC=window.AudioContext||window.webkitAudioContext;
   if(!AC)return;
   if(!hornAudioCtx)hornAudioCtx=new AC();
   if(hornAudioCtx.state==='suspended')hornAudioCtx.resume().catch(()=>{});
   const now=hornAudioCtx.currentTime;
   const osc1=hornAudioCtx.createOscillator(),osc2=hornAudioCtx.createOscillator();
   const filter=hornAudioCtx.createBiquadFilter(),gain=hornAudioCtx.createGain();
   osc1.type='sawtooth';osc2.type='sawtooth';
   osc1.frequency.setValueAtTime(349.2,now);osc2.frequency.setValueAtTime(440.0,now);
   filter.type='lowpass';filter.frequency.setValueAtTime(1150,now);filter.Q.setValueAtTime(2.2,now);
   gain.gain.setValueAtTime(0.0001,now);gain.gain.exponentialRampToValueAtTime(0.16,now+0.04);
   osc1.connect(filter);osc2.connect(filter);filter.connect(gain);gain.connect(hornAudioCtx.destination);
   osc1.start(now);osc2.start(now);
   hornAudioNodes={osc1,osc2,gain};
  }else if(hornAudioNodes&&hornAudioCtx){
   const{osc1,osc2,gain}=hornAudioNodes;hornAudioNodes=null;
   const now=hornAudioCtx.currentTime;
   gain.gain.cancelScheduledValues(now);
   gain.gain.setValueAtTime(Math.max(gain.gain.value,0.0001),now);
   gain.gain.exponentialRampToValueAtTime(0.0001,now+0.06);
   osc1.stop(now+0.07);osc2.stop(now+0.07);
  }
 }catch{}
}
function triggerHorn(on){
 S.horn=!!on;
 setHornAudio(S.horn);
 if(on)log("Signal Horn actuated (3S30.1 → 1H30.4).","w");
}
function toggleLoadStep(){
 if(S.c){log("Land the cargo before changing Load Selection (40t / 45t).","w");return}
 S.loadStep45=!S.loadStep45;
 log("Key Switch Load Selection: "+(S.loadStep45?"1 = 45t (4.0–26.5 m)":"0 = 40t (3.5–29.5 m)"),"k");
}
function toggleStowJib(){
 if(S.c){log("Land and release cargo before stowing jib (Parkposition WW0).","w");return}
 S.park=!S.park;
 log("Key Pushbutton Stow Jib: "+(S.park?"ON — jib park position (WW0 · 0°) permitted":"OFF — normal operating limit WW1 restored"),S.park?"w":"k");
}
function toggleCabinLight(){S.cabinLight=!S.cabinLight;log("Cabin Light: "+(S.cabinLight?"ON":"OFF"))}
function toggleWiper(){S.wiper=!S.wiper;log("Windshield Wiper (3S31.1 · Sheet 31): "+(S.wiper?"ON — 3S31.1 latched, current to 1M31.1 & 1M31.2":"OFF — 3S31.1 open, 1M31.1 & 1M31.2 stopped"),S.wiper?"k":"")}
function toggleJibWarn(){S.jibWarn=!S.jibWarn;log("Jib Warning Light: "+(S.jibWarn?"ON":"OFF"))}
function toggleFloodLight(){S.floodLight=!S.floodLight;log("Floodlight: "+(S.floodLight?"ON":"OFF"))}
addEventListener('keydown',e=>{
 const tag=(e.target&&e.target.tagName)||'';
 if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
 if(opMode==='hard'){
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)setFastBypass(true);return}
  if(e.repeat)return;
  if(e.code==='Escape'||e.code==='Numpad0'){e.preventDefault();estop();return}
  if(e.code==='KeyU'||e.code==='Numpad7'){e.preventDefault();togglePowerRequest();return}
  if(e.code==='KeyI'||e.code==='Numpad8'){e.preventDefault();motorOn();return}
  if(e.code==='KeyO'||e.code==='Numpad9'){e.preventDefault();motorOff();return}
  if(e.code==='KeyJ'||e.code==='Numpad4'){e.preventDefault();triggerHorn(true);return}
  if(e.code==='KeyK'||e.code==='Numpad5'){e.preventDefault();toggleLoadStep();return}
  if(e.code==='KeyL'||e.code==='Numpad6'){e.preventDefault();toggleHs();return}
  if(e.code==='Numpad1'){e.preventDefault();toggleStowJib();return}
  if(e.code==='Numpad2'){e.preventDefault();toggleCabinLight();return}
  if(e.code==='Numpad3'){e.preventDefault();toggleWiper();return}
  if(e.code==='NumpadDivide'||e.code==='NumpadAdd'){e.preventDefault();toggleJibWarn();return}
  if(e.code==='NumpadMultiply'||e.code==='NumpadSubtract'){e.preventDefault();toggleFloodLight();return}
  if(e.code==='KeyE'||e.code==='NumpadEnter'){e.preventDefault();attach();return}
  if(e.code.startsWith('Arrow'))e.preventDefault();
  keys.add(e.code);
  return;
 }
 if(e.repeat)return;
 if(e.code=='Space'){e.preventDefault();attach()}
 else if(e.code=='KeyP')power();
 else if(e.code=='KeyH')toggleHs();
 else if(e.code=='Escape')estop();
 else{if(e.code.startsWith('Arrow'))e.preventDefault();keys.add(e.code)}
});
addEventListener('keyup',e=>{
 keys.delete(e.code);
 if(opMode==='hard'){
  if(e.code==='Space')setFastBypass(false);
  if(e.code==='KeyJ'||e.code==='Numpad4')triggerHorn(false);
 }
});
addEventListener('blur',()=>{keys.clear();if(S){S.fastBypass=false;triggerHorn(false)}});
const sticks=[];
function makeStick(id,ax,map,cfg){
 const el=document.getElementById(id),xy=ax=='xy',c=cfg||{};
 const topLbl=c.top||(xy?'Hoist up':'Luff in'),botLbl=c.bot||(xy?'Hoist down':'Luff out');
 const leftLbl=c.left||'Slew L',rightLbl=c.right||'Slew R',ySign=c.invertY?-1:1;
 el.innerHTML='<svg viewBox="0 0 150 150" width="150" height="150" style="touch-action:none;cursor:grab">'+(xy?'<circle cx="75" cy="75" r="68" class="sb"/><text class="st" x="75" y="14">'+topLbl+'</text><text class="st" x="75" y="144">'+botLbl+'</text><text class="st" x="24" y="78">'+leftLbl+'</text><text class="st" x="126" y="78">'+rightLbl+'</text>':'<rect x="52" y="4" width="46" height="142" rx="23" class="sb"/><text class="st" x="75" y="20">'+topLbl+'</text><text class="st" x="75" y="140">'+botLbl+'</text>')+'<line class="sl" x1="75" y1="75" x2="75" y2="75"/><circle class="kn" cx="75" cy="75" r="15"/></svg>';
 const svg=el.firstChild,ln=svg.querySelector('line'),kn=svg.querySelector('.kn'),M=52;
 const mv=e=>{const r=svg.getBoundingClientRect(),k=150/r.width;let dx=xy?(e.clientX-r.left)*k-75:0,dy=(e.clientY-r.top)*k-75;
  const L=Math.hypot(dx,dy);if(L>M){dx*=M/L;dy*=M/L}
  const f=v=>Math.abs(v)<0.06?0:v;if(map[0])pad[map[0]]=f(dx/M);if(map[1])pad[map[1]]=f((-dy/M)*ySign)};
 svg.addEventListener('pointerdown',e=>{svg.setPointerCapture(e.pointerId);svg.style.cursor='grabbing';mv(e)});
 svg.addEventListener('pointermove',e=>{if(svg.hasPointerCapture(e.pointerId))mv(e)});
 const up=()=>{svg.style.cursor='grab';map.forEach(m=>{if(m)pad[m]=0})};
 ['pointerup','pointercancel'].forEach(ev=>svg.addEventListener(ev,up));
 sticks.push(I=>{const vx=map[0]?I[map[0]]:0,vy=map[1]?I[map[1]]*ySign:0,x=75+vx*M,y=75-vy*M;ln.setAttribute('x2',x);ln.setAttribute('y2',y);kn.setAttribute('cx',x);kn.setAttribute('cy',y)})}
makeStick('stL','xy',['s','h']);makeStick('stR','y',[null,'l']);
if(document.getElementById('hardStL'))makeStick('hardStL','xy',['s','l'],{top:'Luff Dn',bot:'Luff Up',left:'Turn L',right:'Turn R',invertY:true});
if(document.getElementById('hardStR'))makeStick('hardStR','y',[null,'h'],{top:'Hoist Up',bot:'Hoist Dn'});
function power(){if(S.es){log("Release the emergency stop first.","e");return}S.power=!S.power;const yDur=opMode==='hard'?1:3;S.start=S.power?yDur:0;log(S.power?"Main motor starting (Y/Δ start, "+yDur+" s)…":"Main motor stopped.",S.power?"":"w")}
function estop(){S.es=!S.es;if(S.es){S.power=false;S.start=0;S.v={l:0,s:0,h:0};log("EMERGENCY STOP. Motor off, brakes applied.","e")}else log("Emergency stop released. Restart motor.","k")}
function toggleHs(){S.hs=!S.hs;log("Hoist speed: "+(S.hs?"high (0–35 t)":"low"))}
function attach(){
 const [hx,hy]=pos(R(S.a),S.th);
 if(S.c){const c=S.c;if(S.z-floorAt(hx,hy)>0.4){log("Lower the cargo to the surface before releasing.","w");return}
  c.z=support(c.x,c.y,c);log(c.n+" ("+c.m+" t) landed.","k");S.c=null;return}
 for(const k of cargo){if(Math.abs(hx-k.x)<k.w/2+0.8&&Math.abs(hy-k.y)<k.d/2+0.8){
   if(S.z-(support(hx,hy)+0.5)>0.4){log("Lower the hook onto the "+k.n.toLowerCase()+" first.","w");return}
   S.c=k;log("Slung "+k.n+" ("+k.m+" t).","k");return}}
 log("No cargo under the hook.","w")}
bPow.onclick=power;bEs.onclick=estop;bHs.onclick=toggleHs;bAtt.onclick=attach;bRst.onclick=reset;
bMode.onclick=()=>{if(S.c){log("Land the cargo before changing mode.","w");return}S.grab=!S.grab;log("Hook block: "+(S.grab?"light duty, 10 t (second line of the load diagram)":"main, 45 t (4.0–26.5 m) / 40 t (3.5–29.5 m)"))};
const hardPow=document.getElementById('hardPow'),hardMotorOff=document.getElementById('hardMotorOff'),hardStartPermBtn=document.getElementById('hardStartPermBtn'),hardEs=document.getElementById('hardEs'),hardHs=document.getElementById('hardHs'),hardModeBtn=document.getElementById('hardMode'),hardAtt=document.getElementById('hardAtt'),hardRst=document.getElementById('hardRst'),hardSp=document.getElementById('hardSp');
const hardFastBypass=document.getElementById('hardFastBypass'),hardHornBtn=document.getElementById('hardHornBtn'),hardStowJib=document.getElementById('hardStowJib'),hardCabinLight=document.getElementById('hardCabinLight'),hardWiper=document.getElementById('hardWiper'),hardJibWarn=document.getElementById('hardJibWarn'),hardFloodLight=document.getElementById('hardFloodLight');
if(hardPow)hardPow.onclick=motorOn;
if(hardMotorOff)hardMotorOff.onclick=motorOff;
if(hardStartPermBtn)hardStartPermBtn.onclick=()=>togglePowerRequest();
if(hardEs)hardEs.onclick=estop;
if(hardHs)hardHs.onclick=toggleHs;
if(hardAtt)hardAtt.onclick=attach;
if(hardRst)hardRst.onclick=reset;
if(hardModeBtn)hardModeBtn.onclick=toggleLoadStep;
if(hardStowJib)hardStowJib.onclick=toggleStowJib;
if(hardCabinLight)hardCabinLight.onclick=toggleCabinLight;
if(hardWiper)hardWiper.onclick=toggleWiper;
if(hardJibWarn)hardJibWarn.onclick=toggleJibWarn;
if(hardFloodLight)hardFloodLight.onclick=toggleFloodLight;
if(hardFastBypass){
 hardFastBypass.addEventListener('pointerdown',e=>{e.preventDefault();setFastBypass(true)});
 ['pointerup','pointerleave','pointercancel'].forEach(ev=>hardFastBypass.addEventListener(ev,()=>setFastBypass(false)));
}
if(hardHornBtn){
 hardHornBtn.addEventListener('pointerdown',e=>{e.preventDefault();triggerHorn(true)});
 ['pointerup','pointerleave','pointercancel'].forEach(ev=>hardHornBtn.addEventListener(ev,()=>triggerHorn(false)));
}
const bPark=document.getElementById('bPark');
if(bPark)bPark.onclick=()=>{if(S.c){log("Land and release cargo before entering Park mode (WW0).","w");return}S.park=!S.park;log(S.park?"Park mode ON: unloaded jib may luff out past WW1 (29.5 m) to WW0 Parkposition (0°).":"Park mode OFF: normal operating limit WW1 (29.5 m) restored.",S.park?"w":"k")};
// simulation
function ramp(v,t,rate,dt){const mx=rate/1.2*dt;return v+clamp(t-v,-mx,mx)}
function update(dt){
 if(S.power&&S.start>0)S.start-=dt;
 const ready=S.power&&!S.es&&S.start<=0, I=inp();
 const anyLever=Math.abs(I.l)>0.02||Math.abs(I.s)>0.02||Math.abs(I.h)>0.02;
 if(!ready){S.leverMoved=false;S.brakeActive=false;}
 else if(anyLever){S.leverMoved=true;S.brakeActive=false;}
 else if(S.leverMoved){S.brakeActive=true;}
 const curR=R(S.a), m=S.c?S.c.m:0, swl=swlAtRadius(curR), lim=radiusLimitsForLoad(m);
 if(S.c&&S.park)S.park=false;
 const ratio=m/swl, over=m>swl, radiusOverload=!S.grab&&m>P.swl40&&(curR>P.rMax45+0.05||curR<P.rMin45-0.05), cut=ratio>1.1||radiusOverload;
 S.ww=wwStates(curR,S.a);
 if(S.oil>75)flags.oilc=true;if(S.oil<65)flags.oilc=false;
 const hot=flags.oilc;flag("hot",hot,"Cut-out: oil temperature too high. Wait for cooling.","e");
 const slowIn=S.ww.WW5===0&&I.l>0;
 flag("ww5",S.ww.WW5===0&&ready,"WW5 (I0.0.4.1.5): 6.0 m slow-down zone reached (langsam).","w");
 flag("ww6",S.ww.WW6===0&&ready,"WW6 (I0.0.4.1.6): 4.0 m max. 45 t limit reached.","w");
 flag("ww7",S.ww.WW7===0&&ready,"WW7 (I0.0.4.1.7): 3.5 m max. 40 t limit reached.","w");
 flag("ww3",S.ww.WW3===0&&ready,"WW3 (I0.0.4.1.3): 24.0 m radius stage reached.","w");
 flag("ww2",S.ww.WW2===0&&ready,"WW2 (I0.0.4.1.2): 26.5 m max. 45 t limit reached.","w");
 flag("ww1",S.ww.WW1===0&&ready,"WW1 (I0.0.4.1.1): 29.5 m max. 40 t limit reached.","w");
 flag("ww0",S.ww.WW0===0&&ready,"WW0 (I0.0.4.1.0): Parkposition (0° / 30.0 m) reached.","k");
 const luffRate=slowIn?P.luff*0.35:P.luff;
 const fastActive=opMode==='hard'?((S.hs||S.fastBypass)&&m<35):S.hs;
 const go=ready&&!hot, hs=(fastActive?P.hHi:P.hLo)*(1-0.6*Math.min(1,ratio));
 let tl=go?I.l*luffRate:0,ts=go?I.s*P.slew:0,th=go?I.h*hs:0;
 if(cut){
  if(th>0)th=0;
  if(curR>=P.rMax45&&tl<0)tl=0;
  if(curR<=P.rMin45&&tl>0)tl=0;
  if(m>P.swl45&&tl<0)tl=0;
 }
 flag("ovl",over,"Overload: "+m+" t exceeds SWL "+swl+" t at "+curR.toFixed(1)+" m radius.","e");
 flag("cut",cut&&I.h>0&&go,"Overload cut-out: hoist up blocked ("+m+" t vs "+swl+" t SWL at "+curR.toFixed(1)+" m).","e");
 const v=S.v;v.l=ramp(v.l,tl,P.luff,dt);v.s=ramp(v.s,ts,P.slew,dt);v.h=ramp(v.h,th,hs,dt);
 if(S.es||!ready){v.l=v.s=v.h=0}
 S.block="";
 // luffing (level luffing: hook height stays constant; Sheet 16 & Sheet 56 WW1/WW2/WW5/WW6/WW7 limits)
 if(v.l){let na=S.a+v.l*dt;
  if(v.l>0&&na>lim.aMax){na=Math.min(S.a,lim.aMax);if(S.a<=lim.aMax)na=lim.aMax;v.l=0;S.block="Min radius "+lim.minTag;flag("rmin",true,"Limit "+lim.minTag+" reached ("+lim.rMin.toFixed(1)+" m).")}
  else if(v.l<0&&na<lim.aMin){na=Math.max(S.a,lim.aMin);if(S.a>=lim.aMin)na=lim.aMin;v.l=0;S.block="Max radius "+lim.maxTag;flag("rmax",true,"Limit "+lim.maxTag+" reached ("+lim.rMax.toFixed(1)+" m).")}
  else{flags.rmin=flags.rmax=false}
  const [x,y]=pos(R(na),S.th);
  if(na<S.a&&!S.c&&S.z>tipZ(na)-2.5){
   const nextZ=tipZ(na)-2.5;
   if(nextZ>=floorAt(x,y)){S.z=nextZ;flags.hb=false;}
   else{na=S.a;v.l=0;S.block="Hook block / jib head";flag("hb",true,"Limit: hook block would touch jib head. Lower the hook.")}
  }
  else if(na<S.a&&S.z>tipZ(na)-2.5){na=S.a;v.l=0;S.block="Hook block / jib head";flag("hb",true,"Limit: hook block would touch jib head. Lower the hook.")}
  else if(floorAt(x,y)>S.z+0.02){na=S.a;v.l=0;S.block="Obstruction";flag("ob",true,"Obstruction in path. Raise the hook.")}
  else flags.hb=flags.ob=false;
  S.a=na}
 // slewing
 if(v.s){const nt=S.th+v.s*dt,[x,y]=pos(R(S.a),nt);
  if(floorAt(x,y)>S.z+0.02){v.s=0;S.block="Obstruction";flag("ob2",true,"Obstruction in slew path. Raise the hook.")}
  else{S.th=nt;flags.ob2=false}}
 // hoisting
 if(v.h){let nz=S.z+v.h*dt;const[x,y]=pos(R(S.a),S.th),fl=floorAt(x,y),up=tipZ(S.a)-2.5;
  if(nz<fl){nz=fl;v.h=0;if(I.h<0)flag("gr",true,"Slack wire cut-out: hook on surface.","w")}else flags.gr=false;
  if(nz>up){nz=up;v.h=0;S.block="Upper hoist limit";flag("up",true,"Upper hoist limit reached.")}else flags.up=false;
  S.z=nz}
 {const[x,y]=pos(R(S.a),S.th);S.z=Math.max(S.z,floorAt(x,y));}
 const [hx,hy]=pos(R(S.a),S.th);
 if(S.c){S.c.x=hx;S.c.y=hy;S.c.z=S.z-1.5-S.c.h}
 // oil + motor
 const act=Math.abs(v.l)/P.luff+Math.abs(v.s)/P.slew+Math.abs(v.h)/P.hHi;
 S.oil+=((38+25*act*(0.7+ratio*0.6))-S.oil)*dt*0.02;
 S.kw=ready?20+110*Math.min(1,act*0.5)*(0.5+ratio*0.5):0;
 if(ready){S.hours+=dt/3600}
}
// rendering
const sc=document.getElementById('side'),cx=sc.getContext('2d'),pc=document.getElementById('plan'),px=pc?pc.getContext('2d'):null;
const SS=10.5,OX=70,GY=455,X=s=>OX+s*SS,Y=z=>GY-z*SS;
function drawSide(){
 const c=cx,th=S.th;c.clearRect(0,0,700,520);
 c.fillStyle="#0e1a24";c.fillRect(0,0,700,Y(-4));
 c.fillStyle="#17435f";c.fillRect(0,Y(-4),700,520);
 // ground profile along jib plane
 for(let s=-6;s<=60;s+=0.5){const[x,y]=pos(s,th),g=ground(x,y);if(g<=-6)continue;
  c.fillStyle=g==0?"#4a5560":"#6b4e2f";c.fillRect(X(s),Y(g),SS*0.5+1,Y(-6)-Y(g)+SS*2)}
 c.fillStyle="#8da0ad";c.font="11px sans-serif";
 for(let r=5;r<=35;r+=5){c.fillRect(X(r),Y(0)-3,1,5);c.fillText(r+" m",X(r)-9,GY+18-(r>0?0:0)+ -0)}
 // OEM Sheet 56 radius limit marks (WW7 3.5m, WW6 4.0m, WW5 6.0m, WW3 24.0m, WW2 26.5m, WW1 29.5m)
 c.save();
 const sideMarks=[
  [P.rMin40,"WW7 3.5m","#35e0ff"],
  [P.rMin45,"WW6 4.0m","#ffb84a"],
  [P.rSlowIn,"WW5 6.0m","#6ec6d9"],
  [P.rWW3,"WW3 24.0m","#6ec6d9"],
  [P.rMax45,"WW2 26.5m (45t)","#ffb84a"],
  [P.rMax40,"WW1 29.5m (40t)","#35e0ff"]
 ];
 c.setLineDash([3,4]);c.lineWidth=1;c.font="9px monospace";
 for(const[mr,lbl,col]of sideMarks){
  c.strokeStyle=col+"66";c.beginPath();c.moveTo(X(mr),Y(0));c.lineTo(X(mr),Y(36));c.stroke();
  c.fillStyle=col;c.fillText(lbl,X(mr)+2,Y(34)+(mr===P.rMin45?11:mr===P.rSlowIn?22:mr===P.rMax45?11:0));
 }
 c.restore();
 // cargo
 for(const k of cargo){const s=k.x*Math.sin(th*D)+k.y*Math.cos(th*D),pp=k.x*Math.cos(th*D)-k.y*Math.sin(th*D),ext=Math.max(k.w,k.d)/2;
  if(Math.abs(pp)>ext+8)continue;c.globalAlpha=Math.abs(pp)>ext?0.35:1;c.fillStyle=k.c;
  const w=Math.max(k.w,k.d);c.fillRect(X(s-w/2),Y(k.z+k.h),w*SS,k.h*SS);c.strokeStyle="#0008";c.strokeRect(X(s-w/2),Y(k.z+k.h),w*SS,k.h*SS);
  c.fillStyle="#000b";c.font="10px sans-serif";c.fillText(k.m+" t",X(s-w/2)+3,Y(k.z+k.h)+12);c.globalAlpha=1}
 // pedestal + house
 c.fillStyle="#d8dde0";c.fillRect(X(-2.4),Y(14.6),4.8*SS,14.6*SS);c.fillStyle="#b9c0c5";c.fillRect(X(-1.7),Y(17.2),3.4*SS,2.6*SS);
 c.fillStyle="#5aa6d6";c.fillRect(X(-1.4),Y(10.8),1.6*SS,2.2*SS);
 c.fillStyle="#7c8790";c.fillRect(X(-1.6),Y(0),3.2*SS,0);
 const a=S.a,tz=tipZ(a),tx=R(a);
 // pendant / luff wire
 c.strokeStyle="#cfd6db";c.lineWidth=4;c.beginPath();c.moveTo(X(0),Y(7.6));c.lineTo(X(P.off+8.5*Math.cos(a*D)),Y(P.piv+8.5*Math.sin(a*D)-0.6));c.stroke();
 // jib
 c.strokeStyle="#f2b134";c.lineWidth=7;c.lineCap="round";c.beginPath();c.moveTo(X(P.off),Y(P.piv));c.lineTo(X(tx),Y(tz));c.stroke();c.lineCap="butt";
 // hoist rope
 c.strokeStyle="#ddd";c.lineWidth=1.5;c.beginPath();c.moveTo(X(tx),Y(tz));c.lineTo(X(tx),Y(S.z));c.stroke();
 // sling + hook
 if(S.c){const k=S.c,w=Math.max(k.w,k.d);c.strokeStyle="#ccc";c.lineWidth=1;c.beginPath();c.moveTo(X(tx),Y(S.z));c.lineTo(X(tx-w/2),Y(k.z+k.h));c.moveTo(X(tx),Y(S.z));c.lineTo(X(tx+w/2),Y(k.z+k.h));c.stroke()}
 c.fillStyle=S.c?"#46c27a":"#fff";c.fillRect(X(tx)-6,Y(S.z)-2,12,14);
 c.fillStyle="#fff";c.font="12px sans-serif";c.fillText("R "+tx.toFixed(1)+" m",X(tx)+10,Y(S.z)+4);
 c.fillStyle="#8da0ad";c.fillText("Jib bearing "+((th%360+360)%360).toFixed(0)+"°  (0° bow, 90° starboard)",12,20);
 if(S.block){c.fillStyle="#f2b134";c.font="bold 13px sans-serif";c.fillText("⚠ "+S.block,12,40)}
}
function drawPlan(){
 if(!px)return;
 const c=px,K=3.4,o=150;c.clearRect(0,0,300,300);c.fillStyle="#0e1a24";c.fillRect(0,0,300,300);
 const T=(x,y)=>[o+x*K,o-y*K];
 c.fillStyle="#17435f";c.fillRect(0,0,300,300);
 let[a,b]=T(-14,45);c.fillStyle="#4a5560";c.fillRect(a,b,28*K,90*K);
 [a,b]=T(16,25);c.fillStyle="#6b4e2f";c.fillRect(a,b,18*K,50*K);
 c.setLineDash([3,3]);c.strokeStyle="#46c27a";for(const z of zones){[a,b]=T(z[0]-4,z[1]+4);c.strokeRect(a,b,8*K,8*K)}c.setLineDash([]);
 c.strokeStyle="#ffffff44";for(const r of[P.rMin40,P.rMax40]){c.beginPath();c.arc(o,o,r*K,0,7);c.stroke()}
 c.strokeStyle="#ffb84a88";c.setLineDash([3,3]);for(const r of[P.rMin45,P.rMax45]){c.beginPath();c.arc(o,o,r*K,0,7);c.stroke()}c.setLineDash([]);
 for(const k of cargo){[a,b]=T(k.x-k.w/2,k.y+k.d/2);c.fillStyle=k.c;c.fillRect(a,b,k.w*K,k.d*K)}
 const r=R(S.a),[hx,hy]=pos(r,S.th),[ex,ey]=T(hx,hy);
 c.strokeStyle="#f2b134";c.lineWidth=3;c.beginPath();c.moveTo(o,o);c.lineTo(ex,ey);c.stroke();c.lineWidth=1;
 c.fillStyle="#fff";c.beginPath();c.arc(ex,ey,4,0,7);c.fill();
 c.fillStyle="#d8dde0";c.beginPath();c.arc(o,o,5,0,7);c.fill();
}
const lampDefs=[["POWER",s=>S.power&&S.start<=0?"on":S.power?"am":""],["Brakes set",s=>Math.abs(S.v.l)+Math.abs(S.v.s)+Math.abs(S.v.h)<1e-4?"on":""],["Overload",s=>S.c&&S.c.m>swlAtRadius(R(S.a))?"al":""],["Limit / cut-out",s=>S.block||flags.oilc||flags.cut?"am":""],["E-stop",s=>S.es?"al":""]];
const hardLampDefs=[
 ["Power",()=>{const sm=window.getSafetyModel?.();return (sm?.powerRequested||(S.power&&S.start<=0))?"on":S.power?"am":"";}],
 ["Start Rel",()=>{const sm=window.getSafetyModel?.();return sm?.powerRequested?"on":"";}],
 ["Oil cooler",()=>{const sm=window.getSafetyModel?.();return (S.power&&!S.es&&!sm?.fault)?"on":"";}],
 ["Brakes set",()=>Math.abs(S.v.l)+Math.abs(S.v.s)+Math.abs(S.v.h)<1e-4?"on":""],
 ["Overload",()=>S.c&&S.c.m>swlAtRadius(R(S.a))?"al":""],
 ["Limit / cut-out",()=>S.block||flags.oilc||flags.cut?"am":""],
 ["E-stop",()=>S.es?"al":""]
];
const disp=document.getElementById('disp'),lamps=document.getElementById('lamps'),wwStrip=document.getElementById('wwStrip');
const hardDisp=document.getElementById('hardDisp'),hardLamps=document.getElementById('hardLamps'),hardWwStrip=document.getElementById('hardWwStrip');
const metricIds=["load","swl","rad","hgt","slew","luff","hspd","moment","oil","kw"];
disp.innerHTML=metricIds.map(i=>`<div class="m" id="m_${i}"><small></small><b></b></div>`).join('');
lamps.innerHTML=lampDefs.map(l=>`<span class="lamp">${l[0]}</span>`).join('');
if(hardDisp)hardDisp.innerHTML=metricIds.map(i=>`<div class="m" id="hm_${i}"><small></small><b></b></div>`).join('');
if(hardLamps)hardLamps.innerHTML=hardLampDefs.map(l=>`<span class="lamp">${l[0]}</span>`).join('');
const wwDefs=[
 ["WW7","3.5m 40t","I0.0.4.1.7"],
 ["WW6","4.0m 45t","I0.0.4.1.6"],
 ["WW5","6.0m slow","I0.0.4.1.5"],
 ["WW3","24.0m","I0.0.4.1.3"],
 ["WW2","26.5m 45t","I0.0.4.1.2"],
 ["WW1","29.5m 40t","I0.0.4.1.1"],
 ["WW0","Park","I0.0.4.1.0"]
];
const wwHtml=wwDefs.map(([id,desc,addr])=>`<span class="ww-pill" data-ww="${id}" title="${id} · ${addr} · ${desc}"><b>${id}</b><small>${desc}</small></span>`).join('');
if(wwStrip)wwStrip.innerHTML=wwHtml;
if(hardWwStrip)hardWwStrip.innerHTML=wwHtml;
function hud(){
 const I=inp();sticks.forEach(f=>f(I));
 const m=S.c?S.c.m:0,r=R(S.a),swl=swlAtRadius(r),lim=radiusLimitsForLoad(m),mp=m*r/(P.swl45*P.rMax45)*100,hs=S.v.h*60;
 const prefix=opMode==='hard'?'hm_':'m_';
 const set=(i,l,v,w)=>{const e=document.getElementById(prefix+i);if(!e)return;e.children[0].textContent=l;e.children[1].textContent=v;e.classList.toggle("w",!!w)};
 set("load","Load",m.toFixed(1)+" t",m>swl);set("swl","SWL ("+lim.rMin.toFixed(1)+"–"+lim.rMax.toFixed(1)+"m)",swl+" t");set("rad","Radius",r.toFixed(1)+" m",r<lim.rMin+0.05||r>lim.rMax-0.05);
 set("hgt","Hook height",S.z.toFixed(1)+" m");set("slew","Slew angle",((S.th%360+360)%360).toFixed(0)+"°");
 set("luff","Luff angle",S.a.toFixed(1)+"°");set("hspd","Hoist speed",hs.toFixed(0)+" m/min");
 set("moment","Load moment",mp.toFixed(0)+" %",mp>100);set("oil","Oil temp",S.oil.toFixed(0)+" °C",S.oil>65);set("kw","Motor load",S.kw.toFixed(0)+" kW");
 ov.innerHTML=(opMode==='hard'?'[HARD] ':'')+"RADIUS "+r.toFixed(1)+" m ("+lim.rMin.toFixed(1)+"–"+lim.rMax.toFixed(1)+" m)<br>HOOK H "+S.z.toFixed(1)+" m<br>BEARING "+((S.th%360+360)%360).toFixed(0)+"°<br>LOAD "+m.toFixed(0)+" / "+swl+" t";
 const activeLamps=opMode==='hard'?hardLamps:lamps;
 const activeLampDefs=opMode==='hard'?hardLampDefs:lampDefs;
 if(activeLamps)[...activeLamps.children].forEach((e,i)=>{e.className="lamp "+activeLampDefs[i][1]()});
 const leverOilLamp=document.getElementById('hardOilCoolerLamp');
 if(leverOilLamp){const sm=window.getSafetyModel?.();leverOilLamp.className="lamp "+((S.power&&!S.es&&!sm?.fault)?"on":"");}
 const activeWw=opMode==='hard'?hardWwStrip:wwStrip;
 if(activeWw){
  const st=S.ww||wwStates(r,S.a);
  [...activeWw.children].forEach((el,i)=>{
   const id=wwDefs[i][0],val=st[id];
   el.classList.toggle("open",val===0);
   el.classList.toggle("warn",val===0&&(id==="WW5"||id==="WW6"||id==="WW2"));
   el.classList.toggle("trip",val===0&&(id==="WW7"||id==="WW1"||((id==="WW6"||id==="WW2")&&m>P.swl40)));
  });
 }
 updateJibLimitOverlay(r,m,swl,lim);
 if(opMode!=='hard'){
  if(bPow){bPow.textContent=S.power?"Stop motor (P)":"Start motor (P)";bPow.classList.toggle("act",S.power);}
  if(bEs)bEs.classList.toggle("act",S.es);
  if(bHs)bHs.textContent="Speed: "+(S.hs?"high (H)":"low (H)");
  if(bMode)bMode.textContent="Hook: "+(S.grab?"10 t":"45/40 t");
 }else{
  const sm=typeof safetyModel!=='undefined'?safetyModel:{};
  const running=!!(S.power&&!S.es&&S.start<=0);
  const canStart=typeof safetyCanStart==='function'?safetyCanStart():false;
  const setLamp=(id,on)=>{const el=document.getElementById(id);if(el)el.classList.toggle('on',!!on)};
  const setBtn=(el,on)=>{if(el)el.classList.toggle('active',!!on)};
  // Left Console controls & lamps
  setBtn(hardEs,S.es);
  setBtn(hardStartPermBtn,!!sm.powerRequested);
  setBtn(hardPow,S.power);
  setLamp('hmLampWaitStart',!!sm.powerRequested&&!canStart);
  setLamp('hmLampStartRel',!!sm.powerRequested);
  setLamp('hmLampHeel3',false);
  setLamp('hmLampHeel5',false);
  setLamp('hmLampFault',!!(sm.fault||S.es));
  setLamp('hmLampOverload',m>swl);
  setLamp('hmLampOilCool',!!(S.power&&!S.es&&!sm.fault));
  setLamp('hmLampReady',!!(sm.powerRequested&&!S.es&&!sm.fault));
  // Right Console controls & lamps
  setBtn(hardFastBypass,!!S.fastBypass);
  setBtn(hardHornBtn,!!S.horn);
  setBtn(hardModeBtn,!!S.loadStep45);
  if(hardModeBtn){const sp=hardModeBtn.querySelector('span');if(sp)sp.textContent=S.loadStep45?'Load 45t':'Load 40t';}
  setBtn(hardHs,!!S.hs);
  if(hardHs){const sp=hardHs.querySelector('span');if(sp)sp.textContent=S.hs?'Hi-Spd ON':'Hi-Spd OFF';}
  setBtn(hardStowJib,!!S.park);
  setBtn(hardCabinLight,!!S.cabinLight);
  setBtn(hardWiper,!!S.wiper);
  setBtn(hardJibWarn,!!S.jibWarn);
  setBtn(hardFloodLight,!!S.floodLight);
  setLamp('hmLampHighSpeed',!!(S.hs||S.fastBypass));
  setLamp('hmLampLoad40',!S.loadStep45);
  setLamp('hmLampLoad45',!!S.loadStep45);
 }
 const hardBadge=document.getElementById('hardElecStatus');
 if(hardBadge)hardBadge.textContent=S.es?'HARD MODE · E-STOP':S.power?'HARD MODE · ENERGIZED':'HARD MODE · STANDBY';
 const on=cargo.filter(k=>k.x>=16&&k.x<=34&&Math.abs(k.y)<=25&&k!==S.c).length;
 const mEl=document.getElementById('mission');if(mEl)mEl.textContent="On barge: "+on+" of "+cargo.length+" · Running hours: "+S.hours.toFixed(3)+" h"+(on==cargo.length?" · Task complete":"");
}

// ---------- 3D view (Three.js) ----------
let mode='gl',GL=null,camV='orbit',cam={az:0.7,el:0.3,d:95};
const liveElecTab=document.getElementById('liveElectricalTab');
const liveElecPane=document.getElementById('liveElectricalPane');
const opFrame=document.querySelector('#operationPage .frame');
const orbitHint=document.getElementById('orbitHint');
const elecBoard=document.getElementById('nmfDraftingBoard');
const elecMount=document.getElementById('ledBoardMount');
const ledPaneTitle=document.getElementById('ledPaneTitle');
const elecOriginalParent=elecBoard?elecBoard.parentElement:null;
const elecOriginalNext=elecBoard?elecBoard.nextSibling:null;
function syncLedCommand(){const el=document.getElementById('dbMotionLabel'),status=document.getElementById('ledCommand');if(el&&status)status.textContent=el.textContent;}
function mountLiveElectricalBoard(){
 if(elecBoard){
  elecBoard.dataset.boardMode=opMode;
  if(elecMount&&elecBoard.parentElement!==elecMount){elecMount.appendChild(elecBoard);}
  elecBoard.style.display='block';
 }
 if(elecMount)elecMount.hidden=false;
 if(ledPaneTitle){
  ledPaneTitle.textContent=opMode==='hard'
   ?'NMF DKII · LIVE ELECTRICAL SCHEMATIC (HARD MODE)'
   :'NMF DKII · LIVE ELECTRICAL SCHEMATIC';
 }
 syncLedCommand();
}
function restoreLiveElectricalBoard(){
 if(elecBoard&&elecOriginalParent&&elecBoard.parentElement!==elecOriginalParent){
  elecBoard.dataset.boardMode='easy';
  elecOriginalParent.insertBefore(elecBoard,elecOriginalNext||elecOriginalParent.firstChild);
  elecBoard.style.display='block';
 }
}
function setMode(m){mode=m;const isElec=m=='elec';if(opFrame)opFrame.style.display=isElec?'none':'';if(liveElecPane)liveElecPane.hidden=!isElec;if(isElec){mountLiveElectricalBoard();}else{restoreLiveElectricalBoard();}gl.style.display=m=='gl'?'block':'none';side.style.display=m=='side'?'block':'none';sig.style.display=m=='sig'?'block':'none';camBtns.style.display=m=='gl'?'flex':'none';if(orbitHint)orbitHint.style.display=m=='gl'?'':'none';sigBtns.style.display=m=='sig'?'flex':'none';ov.style.display=(m=='sig'||isElec)?'none':'block';vGL.classList.toggle('act',m=='gl');if(liveElecTab)liveElecTab.classList.toggle('act',isElec);vSide.classList.toggle('act',m=='side');vSig.classList.toggle('act',m=='sig');simulatorStore.getState().patchCrane({viewMode:m});if(typeof syncSig=='function')syncSig()}

// Independent Easy / Hard operation mode switcher
const opPageEl=document.getElementById('operationPage');
const easyControlsWrap=document.getElementById('easyControlsWrap');
const hardControlsWrap=document.getElementById('hardControlsWrap');
const opModeMeta=document.getElementById('opModeMeta');
function setOpMode(next){
 const target=next==='hard'?'hard':'easy';
 if(target===opMode)return;
 // Save current mode's independent state before switching
 modeSnapshots[opMode]=cloneModeSnapshot();
 keys.clear();pad.l=0;pad.s=0;pad.h=0;
 opMode=target;
 // Restore target mode's independent state (or create a fresh one on first entry)
 const snap=modeSnapshots[opMode];
 if(snap){
  S=snap.S;cargo=snap.cargo;flags=snap.flags;window.S=S;
  if(snap.safety&&typeof safetyModel!=='undefined'){Object.assign(safetyModel,snap.safety);}
 }else{
  S=makeInitialState();cargo=initCargo();flags={};window.S=S;
  if(typeof safetyModel!=='undefined'){Object.assign(safetyModel,{fault:null,latched:opMode!=='hard',craneOn:false,relayLatched:opMode!=='hard',powerRequested:false});}
  const hl=document.getElementById('hardLog');
  if(opMode==='hard'&&hl&&!hl.children.length)log("Hard Mode initialized (independent state). Request power, turn Crane selector ON, and reset safety.","k");
 }
 if(typeof updateSafetyUi==='function')updateSafetyUi();
 if(opPageEl)opPageEl.dataset.opMode=opMode;
 if(easyControlsWrap)easyControlsWrap.hidden=opMode!=='easy';
 if(hardControlsWrap)hardControlsWrap.hidden=opMode!=='hard';
 if(elecBoard)elecBoard.dataset.boardMode=opMode;
 document.querySelectorAll('[data-op-mode-btn]').forEach(btn=>{
  const on=btn.dataset.opModeBtn===opMode;
  btn.classList.toggle('active',on);
  btn.setAttribute('aria-selected',on?'true':'false');
 });
 if(opModeMeta){
  opModeMeta.textContent=opMode==='hard'
   ?'Hard Mode · Independent controls & expanded Electrical Live schematics'
   :'Easy Mode · Standard controls & OEM circuits (independent state)';
 }
 simulatorStore.getState().setOperationMode(opMode);
 const targetElecTab=opMode==='easy'&&snap?.elecTab&&!['control','safety','power'].includes(snap.elecTab)?'control':(snap?.elecTab||'control');
 if(typeof window.__nmfV30ShowElectricalTab==='function'){
  window.__nmfV30ShowElectricalTab(targetElecTab);
 }
 setMode(snap?.viewMode||'gl');
 hud();
}
document.querySelectorAll('[data-op-mode-btn]').forEach(btn=>{
 btn.addEventListener('click',()=>setOpMode(btn.dataset.opModeBtn));
});
vGL.onclick=()=>setMode(GL?'gl':'side');if(liveElecTab)liveElecTab.onclick=()=>setMode('elec');vSide.onclick=()=>setMode('side');vSig.onclick=()=>setMode('sig');
camBtns.querySelectorAll('button[data-v]').forEach(b=>b.onclick=()=>{
 const v=b.dataset.v;
 if(window.__nmfCrane3D){ window.__nmfCrane3D.setCameraPreset(v); }
 else { camV=v=='cabin'?'cabin':'orbit'; }
});
function build3D(){
 if(typeof THREE==='undefined'){log("3D library could not load (internet needed). Using side view.","w");setMode('side');return}
 const T=THREE,cv=document.getElementById('gl'),V=(x,y,z)=>new T.Vector3(x,y,z),C=h=>new T.Color(h).convertSRGBToLinear();
 const r=new T.WebGLRenderer({canvas:cv,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,2));
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;
 const scn=new T.Scene();scn.fog=new T.Fog(C(0xbcd6e8),170,700);
 const cm=new T.PerspectiveCamera(48,16/10,0.5,1800);
 const syncViewportSize=()=>{
  const host=cv.parentElement||cv;
  const rect=host.getBoundingClientRect();
  const w=Math.max(700,Math.round(rect.width||960));
  const h=Math.max(480,Math.round(rect.height||620));
  cm.aspect=w/h;
  cm.updateProjectionMatrix();
  r.setSize(w,h,false);
 };
 syncViewportSize();
 if(typeof ResizeObserver!=='undefined'&&cv.parentElement){new ResizeObserver(syncViewportSize).observe(cv.parentElement);}
 window.addEventListener('resize',syncViewportSize);
 cm.position.set(28, 22, 34);
 const orbitControls = bridge.attachOrbitControls(cm, cv);
 orbitControls.target.set(6, 9, -4);
 orbitControls.update();
 const tex=(w,h,fn,enc)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=enc||T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
 // ---- sky, sun/moon, image-based lighting
 const sunD=V(70,110,50).normalize();
 const skyTex=n=>tex(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);
  if(!n){g.addColorStop(0,'#1c58a8');g.addColorStop(.35,'#5f9ad0');g.addColorStop(.5,'#cfe3f0');g.addColorStop(1,'#cfe3f0')}else{g.addColorStop(0,'#01030a');g.addColorStop(.4,'#08122c');g.addColorStop(.5,'#1d2e52');g.addColorStop(1,'#1d2e52')}
  x.fillStyle=g;x.fillRect(0,0,w,h);
  const phi=Math.atan2(sunD.z,-sunD.x),px=(((phi/(2*Math.PI))%1)+1)%1*w,py=Math.acos(sunD.y)/Math.PI*h;
  if(!n){for(let i=0;i<90;i++){const cx=Math.random()*w,cy=h*(.1+Math.random()*.32),sc=.6+Math.random();for(let k=0;k<6;k++){const rx=cx+(Math.random()-.5)*90*sc,ry=cy+(Math.random()-.5)*14*sc,rr=(26+Math.random()*40)*sc,cg2=x.createRadialGradient(rx,ry,0,rx,ry,rr);cg2.addColorStop(0,'rgba(255,255,255,.34)');cg2.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=cg2;x.fillRect(rx-rr,ry-rr,rr*2,rr*2)}}}
  else{for(let i=0;i<500;i++){x.fillStyle='rgba(255,255,255,'+(.3+Math.random()*.7)+')';x.fillRect(Math.random()*w,Math.random()*h*.46,1.5,1.5)}}
  const sg=x.createRadialGradient(px,py,0,px,py,n?70:190);
  if(!n){sg.addColorStop(0,'rgba(255,252,235,1)');sg.addColorStop(.05,'rgba(255,244,210,.95)');sg.addColorStop(.18,'rgba(255,226,170,.35)');sg.addColorStop(1,'rgba(255,226,170,0)')}else{sg.addColorStop(0,'rgba(235,245,255,1)');sg.addColorStop(.12,'rgba(200,220,255,.5)');sg.addColorStop(1,'rgba(120,150,220,0)')}
  x.fillStyle=sg;x.fillRect(0,0,w,h)});
 const dayTex=skyTex(false),nightTex=skyTex(true);
 const skyM=new T.Mesh(new T.SphereGeometry(1200,32,16),new T.MeshBasicMaterial({map:dayTex,side:T.BackSide,fog:false,toneMapped:false}));scn.add(skyM);
 const pm=new T.PMREMGenerator(r),envOf=m=>{const sc=new T.Scene();sc.add(new T.Mesh(new T.SphereGeometry(50,32,16),new T.MeshBasicMaterial({map:m,side:T.BackSide})));return pm.fromScene(sc,0,0.1,100).texture};
 const envDay=envOf(dayTex),envNight=envOf(nightTex);scn.environment=envDay;
 const hemi=new T.HemisphereLight(C(0xdfeeff),C(0x4a5a66),0.75);scn.add(hemi);
 const dl=new T.DirectionalLight(C(0xfff4e0),1.1);dl.position.copy(sunD).multiplyScalar(140);dl.castShadow=true;dl.shadow.mapSize.set(2048,2048);Object.assign(dl.shadow.camera,{left:-75,right:75,top:75,bottom:-75,near:10,far:340});dl.shadow.bias=-0.0006;scn.add(dl);
 const spot=new T.SpotLight(C(0xfff3d0),0,110,0.38,0.5,1.1);scn.add(spot,spot.target);
 const pls=[V(52,31,62),V(52,31,-62)].map(p=>{const l=new T.PointLight(C(0xffe9c0),0,95,1.4);l.position.copy(p);scn.add(l);return l});
 // ---- materials
 const EMc=[],EMw=[],GLOWS=[];
 const mat=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:C(c),roughness:.65,metalness:.15},o||{}));
 const paint=(c,o)=>new T.MeshPhysicalMaterial(Object.assign({color:C(c),roughness:.38,metalness:.25,clearcoat:.8,clearcoatRoughness:.22},o||{}));
 const led=(c,arr)=>{const m=new T.MeshStandardMaterial({color:C(0x001018),emissive:C(c),emissiveIntensity:1.2,roughness:.4});arr.push(m);return m};
 const add=(m,par,cast)=>{m.castShadow=cast!==false;m.receiveShadow=true;(par||scn).add(m);return m};
 const box=(w,h,d,c,x,y,z,par,o)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),c&&c.isMaterial?c:mat(c,o));m.position.set(x,y,z);return add(m,par)};
 const cyl=(rad,c,par,seg)=>{const m=new T.Mesh(new T.CylinderGeometry(rad,rad,1,seg||8),c&&c.isMaterial?c:mat(c,{metalness:.35}));(par||scn).add(m);return m};
 const add3=(g,col,op)=>new T.MeshBasicMaterial({color:C(col),transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
 const gtex=tex(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
 const glowAt=(col,sz,x,y,z,par)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:gtex,color:C(col),blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false,opacity:.16}));sp.scale.set(sz,sz,1);sp.position.set(x,y,z);sp.userData.o=.85;(par||scn).add(sp);GLOWS.push(sp);return sp};
 // ---- sea (normal-mapped, reflective)
 const nrm=tex(256,256,(x,w,h)=>{const id=x.createImageData(w,h),f=2*Math.PI/256,H=(i,j)=>Math.sin(i*f*8)*.5+Math.sin(j*f*10+1)*.5+Math.sin((i+j)*f*5)*.7+Math.sin((i-j)*f*3+2)*.8+Math.sin(i*f*21+j*f*13)*.25;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const dx=H(i+1,j)-H(i-1,j),dy=H(i,j+1)-H(i,j-1),l=Math.hypot(dx*.7,dy*.7,1),o=(j*w+i)*4;id.data[o]=(-dx*.7/l*.5+.5)*255;id.data[o+1]=(-dy*.7/l*.5+.5)*255;id.data[o+2]=(1/l*.5+.5)*255;id.data[o+3]=255}x.putImageData(id,0,0)},T.NoColorSpace);
 nrm.repeat.set(90,90);
 const wt=new T.Mesh(new T.PlaneGeometry(1800,1800,32,32),new T.MeshStandardMaterial({color:C(0x0d5473),roughness:.09,metalness:.15,normalMap:nrm,normalScale:new T.Vector2(.55,.55),envMapIntensity:1.4}));wt.rotation.x=-Math.PI/2;wt.position.y=-4.5;wt.receiveShadow=true;scn.add(wt);
 // ---- ship
 const deckT=tex(256,256,(x,w,h)=>{x.fillStyle='#69756c';x.fillRect(0,0,w,h);for(let i=0;i<3000;i++){x.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'255,255,255')+','+Math.random()*.06+')';x.fillRect(Math.random()*w,Math.random()*h,2,2)}x.strokeStyle='rgba(20,28,24,.55)';x.lineWidth=2;x.strokeRect(1,1,w-2,h-2);x.strokeStyle='rgba(20,28,24,.25)';x.beginPath();x.moveTo(w/2,0);x.lineTo(w/2,h);x.moveTo(0,h/2);x.lineTo(w,h/2);x.stroke()});deckT.repeat.set(1/8,1/8);
 const sh=new T.Shape();sh.moveTo(-14,-45);sh.lineTo(14,-45);sh.lineTo(14,24);sh.quadraticCurveTo(14,40,0,46);sh.quadraticCurveTo(-14,40,-14,24);sh.lineTo(-14,-45);
 const hull=(d,c,y0)=>{const m=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),paint(c,{clearcoat:.3,roughness:.5,metalness:.4}));m.rotation.x=-Math.PI/2;m.position.y=y0;add(m)};
 hull(3.6,0x8a2a22,-8.1);hull(4.5,0x18222d,-4.5);
 const foam=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false}),new T.MeshBasicMaterial({color:C(0xffffff),transparent:true,opacity:.4}));foam.rotation.x=-Math.PI/2;foam.position.y=-4.47;foam.scale.set(1.07,1.03,1);scn.add(foam);
 const dk=new T.Mesh(new T.ShapeGeometry(sh),mat(0xffffff,{map:deckT,roughness:.85,metalness:.2}));dk.rotation.x=-Math.PI/2;dk.position.y=0.02;add(dk,null,false);
 [[0,-22],[0,19]].forEach(h=>{const m=new T.Mesh(new T.PlaneGeometry(20,20),mat(0x4f6377,{roughness:.55,metalness:.35}));m.rotation.x=-Math.PI/2;m.position.set(h[0],0.04,h[1]);add(m,null,false)});
 [-14,14].forEach(x=>box(0.25,1.3,69,0x2d3a46,x,0.65,-10.5));
 box(22,12,8,paint(0xe9edf0),0,6,40.5);box(23,2.6,5,paint(0xf5f7f8),0,13.3,41);
 const wmat=led(0xffd9a0,EMw);box(22.2,1,0.2,0x16222c,0,13.5,38.45);for(let i=0;i<10;i++){box(1.3,.7,.1,wmat,-9.9+i*2.2,13.5,38.38);for(let j=0;j<3;j++)box(1,.7,.1,wmat,-9.9+i*2.2,2.5+j*3,36.45)}
 const fn=cyl(1.8,paint(0xc0392b),null,16);fn.scale.y=5;fn.position.set(0,16.8,42.5);const ft=cyl(1.82,0x111111,null,16);ft.scale.y=1;ft.position.set(0,19.3,42.5);
 const mast=cyl(0.3,0xdddddd);mast.scale.y=16;mast.position.set(0,8,-38);
 [[-11.5,0xff2030],[11.5,0x30ff60]].forEach(n=>{const m=box(.5,.5,.5,led(n[1],EMc),n[0],14.8,40.5);glowAt(n[1],3,n[0],14.8,40.5)});glowAt(0xffffff,4,0,16.4,-38);
 // ---- barge target + holographic zones
 box(18,3,50,paint(0x2a2f35,{clearcoat:.2}),25,-4.5,0);box(0.4,1,50,0x7a3b2a,16.2,-2.5,0);box(0.4,1,50,0x7a3b2a,33.8,-2.5,0);
 [-20,-10,0,10,20].forEach(z=>{const f=cyl(0.5,0x111111,null,10);f.scale.y=2.2;f.position.set(15.5,-3.4,z)});
 const zt=tex(256,256,x=>{x.fillStyle='rgba(53,224,255,.12)';x.fillRect(12,12,232,232);x.strokeStyle='#fff';x.lineWidth=12;[[12,12,1,1],[244,12,-1,1],[12,244,1,-1],[244,244,-1,-1]].forEach(c=>{x.beginPath();x.moveTo(c[0]+c[2]*60,c[1]);x.lineTo(c[0],c[1]);x.lineTo(c[0],c[1]+c[3]*60);x.stroke()})});
 const zones3=zones.map(z=>{const g=new T.Group();g.position.set(z[0],-2.9,-z[1]);const pm2=new T.MeshBasicMaterial({map:zt,color:C(0x35e0ff),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,side:T.DoubleSide});const pl=new T.Mesh(new T.PlaneGeometry(8.6,8.6),pm2);pl.rotation.x=-Math.PI/2;g.add(pl);
  const bm=add3(0,0x35e0ff,.08),bq=new T.Mesh(new T.CylinderGeometry(3.6,3.6,12,4,1,true),bm);bq.rotation.y=Math.PI/4;bq.position.y=6;g.add(bq);scn.add(g);return{pm:pm2,bm}});
 // ---- quay, yard
 const conT=tex(256,256,x=>{x.fillStyle='#8f8f8a';x.fillRect(0,0,256,256);for(let i=0;i<5000;i++){x.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'255,255,255')+','+Math.random()*.07+')';x.fillRect(Math.random()*256,Math.random()*256,2,2)}x.strokeStyle='rgba(0,0,0,.3)';x.strokeRect(0,0,256,256)});conT.repeat.set(12,24);
 box(152,8,320,mat(0xffffff,{map:conT,roughness:.95,metalness:0}),124,-2.5,0);box(0.6,0.05,320,0xe8c200,48.4,1.52,0);
 for(let z=-150;z<=150;z+=20){const b=cyl(0.45,0x222222);b.scale.y=0.9;b.position.set(47.6,1.9,z)}
 const ribs=tex(64,64,x=>{x.fillStyle='#808080';x.fillRect(0,0,64,64);for(let i=0;i<64;i+=8){x.fillStyle='#fff';x.fillRect(i,0,4,64)}},T.NoColorSpace);ribs.repeat.set(2,1);
 const pal=[0xb8402f,0x2f5d8a,0xd9a21b,0x3d7a4f,0x8a8f94,0xc9c9c2,0xa0522d],items=[];
 for(let i=0;i<28;i++)for(let j=0;j<34;j++){if(Math.random()<.3)continue;const h=1+Math.floor(Math.random()*4);for(let l=0;l<h;l++)items.push([62+i*3.4,1.5+(l+.5)*2.6,-130+j*7.8,pal[Math.floor(Math.random()*7)]])}
 const im=new T.InstancedMesh(new T.BoxGeometry(2.5,2.6,6.1),mat(0xffffff,{roughness:.5,metalness:.45,bumpMap:ribs,bumpScale:1.5}),items.length),mx=new T.Matrix4(),cc=new T.Color();
 items.forEach((it,k)=>{mx.setPosition(it[0],it[1],it[2]);im.setMatrixAt(k,mx);im.setColorAt(k,cc.setHex(it[3]).convertSRGBToLinear())});im.castShadow=true;im.receiveShadow=true;scn.add(im);
 const bl=paint(0x2d6cdf,{clearcoat:.4});[51,60].forEach(x=>[-46,-34].forEach(z=>box(1.2,20,1.2,bl,x,11.5,z)));
 box(11,1.8,14,bl,55.5,21.5,-40);box(27,1.2,2,bl,41.5,22.5,-40);box(.6,.6,.6,led(0xff2030,EMc),28,23.4,-40);glowAt(0xff2030,3,28,23.4,-40);
 [62,-62].forEach(z=>{box(0.6,32,0.6,0x777777,52,17,z);box(2.2,0.6,1,led(0xffffee,EMw),52,33.3,z);glowAt(0xffeecc,14,52,33.3,z)});
 [-90,-30,30,90].forEach(z=>{const m=new T.Mesh(new T.CylinderGeometry(11,11,14,24),paint(0xeeeeee,{clearcoat:.2}));m.position.set(185,7,z);add(m)});
 [[450,-250,1.2],[480,110,1.5],[-450,40,1.3],[-420,-260,1]].forEach(h=>{const m=new T.Mesh(new T.ConeGeometry(130,80*h[2],7),mat(0x6d8797,{roughness:1,metalness:0}));m.position.set(h[0],30*h[2],h[1]);scn.add(m)});
 // ---- Liebherr CBW crane
 const lt=tex(256,48,x=>{x.fillStyle='#d6001c';x.fillRect(0,0,256,48);x.fillStyle='#fff';x.font='bold 34px Arial';x.textAlign='center';x.fillText('NMF',128,37)});
 const tag=(w,h,x,y,z,ry,par)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:lt}));m.position.set(x,y,z);m.rotation.y=ry;par.add(m)};
 const cg=new T.Group();scn.add(cg);
 window.__nmfCrane3D = {
  setCameraPreset: (preset) => {
   camV = preset === "cabin" ? "cabin" : "orbit";
   if (preset !== "cabin") bridge.applyCameraPreset(orbitControls, cm, preset);
  },
  setNightMode: (n) => { simulatorStore.getState().patchCrane({ nightMode: n }); },
  loadCustomGltf: (url) => bridge.loadGltfCraneModel(url, cg),
  resize: syncViewportSize
 };
 const cmat=paint(0xe6e9eb,{roughness:.35}),cyan=led(0x35e0ff,EMc);
 const b0=cyl(2.9,mat(0x4a4f54,{metalness:.5}),cg,28);b0.scale.y=1.2;b0.position.y=0.6;
 const bc=cyl(2.2,mat(0xb9c0c5,{metalness:.5}),cg,28);bc.scale.y=3;bc.position.y=2.7;
 const rb=cyl(2.55,mat(0x30353a,{metalness:.6}),cg,28);rb.scale.y=0.6;rb.position.y=4.5;
 const col=cyl(2.35,cmat,cg,32);col.scale.y=9.9;col.position.y=9.75;col.castShadow=true;col.receiveShadow=true;
 const cap=cyl(2.45,paint(0x9aa2a8),cg,32);cap.scale.y=0.35;cap.position.y=14.8;
 box(3.4,2.6,4.8,cmat,0,16.2,1.2,cg);box(1.3,0.8,1.5,paint(0xbfc5ca),0,17.8,2.2,cg);
 const rl=new T.Mesh(new T.TorusGeometry(2.4,0.04,6,32),mat(0xffc400));rl.rotation.x=Math.PI/2;rl.position.y=15.9;cg.add(rl);
 const tr=new T.Mesh(new T.TorusGeometry(2.47,0.05,8,48),cyan);tr.rotation.x=Math.PI/2;tr.position.y=14.62;cg.add(tr);
 const tb=new T.Mesh(new T.TorusGeometry(2.62,0.05,8,48),cyan);tb.rotation.x=Math.PI/2;tb.position.y=4.22;cg.add(tb);
 [-1,1].forEach(sx=>box(0.07,8.6,0.07,cyan,sx*1.0,9.6,-2.15,cg));
 tag(2.4,0.45,0,12.4,-2.37,0,cg);
 box(2,2.4,2.4,paint(0xf2f4f5),-3.5,9.8,-1.4,cg);box(2.2,0.15,2.6,0xcfd5d8,-3.5,11.1,-1.4,cg);box(1.4,0.3,2.4,0x555b60,-3.0,8.5,-1.4,cg);
 const cabinWinMat=new T.MeshStandardMaterial({color:C(0x08182a),emissive:C(0xffe49e),emissiveIntensity:0.04,metalness:.85,roughness:.08,transparent:true,opacity:.9});
 box(1.8,1.2,0.05,cabinWinMat,-3.5,9.9,-2.63,cg);
 box(0.05,1.2,1.8,cabinWinMat,-4.53,9.9,-1.4,cg);
 box(1.8,1.0,0.05,cabinWinMat,-3.5,9.9,-0.17,cg);
 const cabinLightPt=new T.PointLight(C(0xffe4a0),0,16,1.5);cabinLightPt.position.set(-4.2,10.0,-1.8);cg.add(cabinLightPt);
 const cabinGlowMat=new T.SpriteMaterial({map:gtex,color:C(0xffe8a8),blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false,opacity:0});
 const cabinGlow=new T.Group();
 [[-3.5,9.9,-2.68],[-4.65,9.9,-1.4],[-3.5,9.9,-0.12]].forEach(([gx,gy,gz])=>{const s=new T.Sprite(cabinGlowMat);s.scale.set(5.5,5.5,1);s.position.set(gx,gy,gz);cabinGlow.add(s);});
 cg.add(cabinGlow);
 // 3D Windshield Wiper (1M31.1 / 1M31.2 · Sheet 31) mounted on front cabin glass
 const wiperPivot=new T.Group();
 wiperPivot.position.set(-3.5,9.34,-2.68);
 const wiperArmMat=mat(0x141a20,{metalness:.75,roughness:.3});
 const wiperBladeMat=mat(0x35e0ff,{emissive:0x1b7fa0,emissiveIntensity:.35,metalness:.5,roughness:.35});
 box(0.06,0.92,0.04,wiperArmMat,0,0.46,0,wiperPivot);
 box(0.11,0.58,0.05,wiperBladeMat,0,0.68,-0.02,wiperPivot);
 wiperPivot.rotation.z=0.68;
 cg.add(wiperPivot);
 const bmat=led(0xff2030,[]),bea=box(.5,.5,.5,bmat,0,18.5,2.2,cg);glowAt(0xff2030,5,0,18.5,2.2,cg);
 const jg=new T.Group();jg.position.set(0,P.piv,-P.off);cg.add(jg);
 const jgeo=new T.CylinderGeometry(0.55,0.95,P.L,4,1);jgeo.rotateY(Math.PI/4);jgeo.rotateX(-Math.PI/2);
 const jm=new T.Mesh(jgeo,paint(0xffc400,{roughness:.32}));jm.position.z=-P.L/2;add(jm,jg);
 const js=box(0.06,0.06,P.L*0.92,cyan,0,0.57,-P.L*0.5,jg);js.rotation.x=-0.0102;
 box(1.6,1.4,1.6,mat(0x3a3f44,{metalness:.6}),0,0.3,-P.L,jg);const sv=new T.Mesh(new T.CylinderGeometry(0.75,0.75,0.5,16),mat(0x222222,{metalness:.7}));sv.rotation.z=Math.PI/2;sv.position.set(0,0.95,-P.L-0.2);jg.add(sv);
 const floodMat=new T.MeshStandardMaterial({color:C(0x101820),emissive:C(0xffffee),emissiveIntensity:0.04,roughness:.35});
 box(0.6,0.35,0.6,floodMat,0,-0.5,-P.L-0.6,jg);
 const floodGlow=new T.Sprite(new T.SpriteMaterial({map:gtex,color:C(0xfff3d0),blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false,opacity:0}));
 floodGlow.scale.set(8,8,1);floodGlow.position.set(0,-0.5,-P.L-0.6);jg.add(floodGlow);
 tag(6,0.9,0.64,0,-8,Math.PI/2,jg);tag(6,0.9,-0.64,0,-8,-Math.PI/2,jg);
 const cyls=[-1.1,1.1].map(x=>({x,body:cyl(0.3,mat(0x5d666d,{metalness:.6,roughness:.4}),null,10),rod:cyl(0.18,mat(0xdfe5ea,{metalness:.95,roughness:.15}),null,10)}));
 const wire=mat(0x1a1a1a,{metalness:.6,roughness:.5}),rope=cyl(0.04,wire),falls=[0,1,2,3].map(()=>cyl(0.04,wire));
 const hb=new T.Group();scn.add(hb);box(1.1,1.3,0.8,paint(0xffc400),0,0.9,0,hb);box(0.9,0.05,0.05,cyan,0,0.9,0.43,hb);const hookM=mat(0xb8bec3,{metalness:.8,roughness:.3});const hh=new T.Mesh(new T.BoxGeometry(0.4,0.9,0.4),hookM);hh.position.y=-0.1;hh.castShadow=true;hb.add(hh);
 // Hook cargo light (illuminates cargo/deck during Night mode when power is granted)
 const hookCargoLightMat=new T.MeshStandardMaterial({color:C(0x182028),emissive:C(0xfff4cc),emissiveIntensity:0.04,roughness:.25});
 box(0.46,0.12,0.46,hookCargoLightMat,0,0.22,0,hb);
 const hookCargoPt=new T.PointLight(C(0xfff2cc),0,28,1.4);hookCargoPt.position.set(0,-0.35,0);hb.add(hookCargoPt);
 const hookCargoGlow=new T.Sprite(new T.SpriteMaterial({map:gtex,color:C(0xfff0c0),blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false,opacity:0}));
 hookCargoGlow.scale.set(5.5,5.5,1);hookCargoGlow.position.set(0,0.12,0);hookCargoGlow.visible=false;hb.add(hookCargoGlow);
 const sl=[0,1,2,3].map(()=>cyl(0.04,0xdddddd));
 // ---- cargo + AR labels
 const label=k=>{const t=tex(256,80,x=>{const isOvl=k.m>P.swl45,is45=k.m>P.swl40&&!isOvl;x.fillStyle='rgba(4,12,20,.78)';x.fillRect(0,0,256,80);x.strokeStyle=isOvl?'#ff4d5a':is45?'#ffb84a':'#35e0ff';x.lineWidth=4;x.strokeRect(2,2,252,76);x.fillStyle='#e6fbff';x.font='bold 28px sans-serif';x.fillText(k.n,14,34);x.fillStyle=isOvl?'#ff9aa2':is45?'#ffd27a':'#35e0ff';x.font='23px monospace';x.fillText(k.m+' t · '+(isOvl?'OVERLOAD':is45?'4.0–26.5m':'3.5–29.5m'),14,66)});
  const s2=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true,fog:false}));s2.scale.set(8,2.5,1);s2.renderOrder=10;scn.add(s2);return s2};
 const cargo0=initCargo();
 const cmesh=cargo0.map((k,i)=>{let m;if(i==1)m=new T.Mesh(new T.CylinderGeometry(1.7,1.7,k.h,32),mat(0xa9b0b5,{metalness:.85,roughness:.28}));else{m=new T.Mesh(new T.BoxGeometry(k.w,k.h,k.d),mat(new T.Color(k.c).getHex(),{roughness:.5,metalness:.4,bumpMap:i==0?ribs:null,bumpScale:1.5}));m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry),new T.LineBasicMaterial({color:C(0x0a0a0a)})))}add(m);return m});
 const labs=cargo0.map(label);
 // ---- holographic overlay (OEM Sheet 56 radii: WW7 3.5m, WW6 4.0m, WW5 6.0m, WW3 24.0m, WW2 26.5m, WW1 29.5m)
 const holo=new T.Group();scn.add(holo);
 [[P.rMin40,1,0x35e0ff],[P.rMin45,.85,0xffb84a],[P.rSlowIn,.45,0x35e0ff],[P.rWW3,.45,0x35e0ff],[P.rMax45,.9,0xffb84a],[P.rMax40,1,0x35e0ff]].forEach(a=>{const m=new T.Mesh(new T.RingGeometry(a[0]-.08,a[0]+.08,128),add3(0,a[2],.42*a[1]));m.rotation.x=-Math.PI/2;m.position.y=.08;holo.add(m)});
 {const pts=[];for(let a=0;a<360;a+=15){const q=a*D;pts.push(P.rMin*Math.sin(q),.08,-P.rMin*Math.cos(q),P.rMax*Math.sin(q),.08,-P.rMax*Math.cos(q))}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));holo.add(new T.LineSegments(g,new T.LineBasicMaterial({color:C(0x35e0ff),transparent:true,opacity:.14,blending:T.AdditiveBlending,depthWrite:false,fog:false})))}
 const plumb=new T.Mesh(new T.CylinderGeometry(0.035,0.035,1,6),add3(0,0x35e0ff,.75));scn.add(plumb);
 const mark=new T.Mesh(new T.RingGeometry(0.9,1.1,40),add3(0,0x35e0ff,.95));mark.rotation.x=-Math.PI/2;scn.add(mark);
 const setNight=n=>{GL.night=n;skyM.material.map=n?nightTex:dayTex;skyM.material.needsUpdate=true;scn.environment=n?envNight:envDay;scn.fog.color.copy(C(n?0x0a1322:0xbcd6e8));scn.fog.near=n?60:170;scn.fog.far=n?520:700;
  hemi.intensity=n?.2:.75;hemi.color.copy(C(n?0x5a78b0:0xdfeeff));dl.intensity=n?.28:1.1;dl.color.copy(C(n?0x8fa8e0:0xfff4e0));r.toneMappingExposure=n?1.25:1;
  spot.intensity=n?3.2:0;pls.forEach(p=>p.intensity=n?1.5:0);EMc.forEach(m=>m.emissiveIntensity=n?3.2:1.2);EMw.forEach(m=>m.emissiveIntensity=n?2.6:.12);GLOWS.forEach(g=>g.material.opacity=g.userData.o*(n?1:.19))};
 GL={T,V,C,r,scn,cm,orbitControls,cg,jg,hb,hookM,hookCargoLightMat,hookCargoPt,hookCargoGlow,falls,rope,cyls,sl,cmesh,labs,wt,nrm,zones3,holo,plumb,mark,spot,floodMat,floodGlow,cabinWinMat,cabinLightPt,cabinGlow,cabinGlowMat,wiperPivot,bmat,setNight,night:false,f:0};
 bNight.onclick=()=>{setNight(!GL.night);bNight.textContent=GL.night?"Day":"Night";bNight.classList.toggle('act',GL.night);simulatorStore.getState().patchCrane({nightMode:GL.night});};
 bHolo.onclick=()=>{holo.visible=!holo.visible;bHolo.classList.toggle('act',holo.visible);simulatorStore.getState().patchCrane({holoOverlay:holo.visible});};
 // Camera orbit, pan, and wheel zoom are now handled by Three.js OrbitControls
}
function render3D(){
 if(!GL)return;const{V,C,r,scn,cm,orbitControls,cg,jg,hb,hookM,hookCargoLightMat,hookCargoPt,hookCargoGlow,falls,rope,cyls,sl,cmesh,labs,wt,nrm,zones3,plumb,mark,spot,floodMat,floodGlow,cabinWinMat,cabinLightPt,cabinGlow,cabinGlowMat,wiperPivot,bmat}=GL;
 const a=S.a,th=S.th,Rr=R(a),tz=tipZ(a),[hx,hy]=pos(Rr,th),t=performance.now()/1000;
 cg.rotation.y=-th*D;jg.rotation.x=a*D;cg.updateMatrixWorld(true);
 const link=(m,p,q)=>{const d=q.clone().sub(p),l=d.length();m.position.copy(p).addScaledVector(d,.5);m.scale.set(1,l,1);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())};
 const tip=V(hx,tz+0.4,-hy),hk=V(hx,S.z,-hy),px=Math.cos(th*D),pz=Math.sin(th*D);
 hb.position.copy(hk);hookM.color.copy(C(S.c?0x46c27a:0xb8bec3));
 falls.forEach((m,i)=>{const o=(i-1.5)*0.3;link(m,tip.clone().add(V(px*o,0,pz*o)),hk.clone().add(V(px*o*0.5,1.5,pz*o*0.5)))});
 link(rope,cg.localToWorld(V(0,15,-1.2)),jg.localToWorld(V(0,0.95,-P.L)));
 cyls.forEach(c=>{const A=cg.localToWorld(V(c.x,7.6,-2.4)),B=jg.localToWorld(V(c.x*0.65,-0.6,-8.5)),M=A.clone().lerp(B,0.55);link(c.body,A,M);link(c.rod,M,B)});
 cargo.forEach((k,i)=>{cmesh[i].position.set(k.x,k.z+k.h/2,-k.y);labs[i].position.set(k.x,k.z+k.h+2.4,-k.y)});
 sl.forEach((m,i)=>{m.visible=!!S.c;if(!S.c)return;const k=S.c,sx=i%2?1:-1,sz=i<2?1:-1;link(m,V(hx,S.z-0.4,-hy),V(k.x+sx*k.w/2,k.z+k.h,-k.y+sz*k.d/2))});
 // holographic plumb line + ground marker
 const gz=support(hx,hy,S.c),swl=swlAtRadius(Rr),under=!S.c&&cargo.some(k=>Math.abs(hx-k.x)<k.w/2+.8&&Math.abs(hy-k.y)<k.d/2+.8),onZ=S.c&&zones.some(z=>Math.abs(hx-z[0])<4&&Math.abs(hy-z[1])<4);
 const mc2=C(S.c&&S.c.m>swl?0xff4d5a:(under||onZ)?0x46ff9a:0x35e0ff);plumb.material.color.copy(mc2);mark.material.color.copy(mc2);
 link(plumb,V(hx,S.z-0.5,-hy),V(hx,gz+0.03,-hy));mark.position.set(hx,gz+0.05,-hy);mark.scale.setScalar(1+0.18*Math.sin(t*4));
 zones3.forEach((z,i)=>{const occ=cargo.some(k=>k!==S.c&&Math.abs(k.x-zones[i][0])<4.5&&Math.abs(k.y-zones[i][1])<4.5);const c2=C(occ?0x46ff9a:0x35e0ff);z.pm.color.copy(c2);z.bm.color.copy(c2);z.pm.opacity=.6+.25*Math.sin(t*2.5+i);z.bm.opacity=.06+.04*Math.sin(t*2.5+i)});
 bmat.emissiveIntensity=Math.sin(t*5)>0?3:.2;
 spot.position.copy(jg.localToWorld(V(0,-0.5,-P.L-0.6)));spot.target.position.copy(hk);
 const floodOn=opMode==='hard'?Boolean(S.floodLight&&safetyModel?.powerRequested):GL.night;
 spot.intensity=floodOn?(GL.night?4.2:2.6):0;
 floodMat.emissiveIntensity=floodOn?3.2:0.04;
 floodGlow.visible=floodOn;
 floodGlow.material.opacity=floodOn?(GL.night?0.95:0.55):0;
 const hookCargoOn=Boolean(GL.night&&!S.es&&(opMode==='hard'?safetyModel?.powerRequested:true));
 hookCargoLightMat.emissiveIntensity=hookCargoOn?3.4:0.04;
 hookCargoPt.intensity=hookCargoOn?4.0:0;
 hookCargoGlow.visible=hookCargoOn;
 hookCargoGlow.material.opacity=hookCargoOn?0.85:0;
 const cabinOn=opMode==='hard'?Boolean(S.cabinLight&&safetyModel?.powerRequested):GL.night;
 cabinWinMat.emissiveIntensity=cabinOn?(GL.night?2.6:1.9):0.04;
 cabinLightPt.intensity=cabinOn?(GL.night?3.8:2.2):0;
 cabinGlow.visible=cabinOn;
 cabinGlowMat.opacity=cabinOn?(GL.night?0.9:0.65):0;
 const wiperOn=opMode==='hard'&&Boolean(S.wiper&&safetyModel?.powerRequested);
 if(wiperPivot){
  const targetRot=wiperOn?Math.sin(t*4.2)*0.68:0.68;
  wiperPivot.rotation.z+=(targetRot-wiperPivot.rotation.z)*0.22;
 }
 const wp=wt.geometry.attributes.position;for(let i=0;i<wp.count;i++){const x=wp.getX(i),y=wp.getY(i);wp.setZ(i,0.2*Math.sin(x*.045+t*.9)+0.12*Math.sin(y*.06+t*1.2)+0.08*Math.sin((x+y)*.11+t*1.7))}
 wp.needsUpdate=true;if((GL.f++)%4==0)wt.geometry.computeVertexNormals();nrm.offset.set(t*.006,t*.003);
 if(camV=='cabin'){
  orbitControls.enabled=false;
  if(cm.fov!=62){cm.fov=62;cm.updateProjectionMatrix();}
  cm.position.copy(cg.localToWorld(V(-3.5,10.3,-1.8)));cm.up.set(0,1,0);cm.lookAt(hk);
 }else{
  orbitControls.enabled=true;
  if(cm.fov!=50){cm.fov=50;cm.updateProjectionMatrix();}
  orbitControls.update();
 }
 r.render(scn,cm);
}

// ---------- Signalman (standard crane hand signals) ----------
const sg=document.getElementById('sig').getContext('2d'),mg=document.getElementById('sigMini'),mc=mg.getContext('2d'),sb=document.getElementById('sigBtns');
let sigSel='hoist',live=false;
const UP=[0,-1],DN=[0,1],LF=[-1,0],RT=[1,0],REST={A:{t:[-94,202],h:'fist'},B:{t:[94,202],h:'fist'}};
const SIGS={
 hoist:{n:"1. HOIST",c:"Hoist up (↑)",d:"Upper arm extended sideways, forearm vertical, index finger up. Make small circles.",f:t=>({A:{t:[-182+Math.cos(t*5)*12,-82+Math.sin(t*5)*5],h:'point',v:UP},cue:['c',-182,-112]})},
 lower:{n:"2. LOWER",c:"Hoist down (↓)",d:"Arm extended downward, index finger down. Make small circles.",f:t=>({A:{t:[-162+Math.cos(t*5)*12,102+Math.sin(t*5)*5],h:'point',v:DN},cue:['c',-162,136]})},
 luffIn:{n:"5. RAISE BOOM / JIB",c:"Luff in: jib up, radius decreases (W)",d:"Arm extended horizontally, fingers closed, thumb up.",f:t=>({A:{t:[-276,-4],h:'thumbUp'}})},
 luffOut:{n:"6. LOWER BOOM / JIB",c:"Luff out: jib down, radius increases (S)",d:"Arm extended horizontally, fingers closed, thumb down.",f:t=>({A:{t:[-276,-4],h:'thumbDown'}})},
 slewL:{n:"8. SWING LEFT",c:"Slew left (←)",d:"Arm extended horizontally, index finger points in the direction the boom/jib is to swing.",f:t=>({A:{t:[-278,-4],h:'point',v:LF},cue:['l',-216,-40]})},
 slewR:{n:"8. SWING RIGHT",c:"Slew right (→)",d:"Arm extended horizontally, index finger points in the direction the boom/jib is to swing.",f:t=>({B:{t:[278,-4],h:'point',v:RT},cue:['r',216,-40]})},
 stop:{n:"11. STOP",c:"Stop the motion (release the levers)",d:"One arm extended horizontally, palm facing down. Move arm back and forth horizontally.",f:t=>({A:{t:[-270+Math.sin(t*6)*12,-4],h:'palm'},cue:['h',-216,-40]})},
 estop:{n:"12. EMERGENCY STOP",c:"Emergency stop (Esc)",d:"Both arms extended horizontally, palms facing down. Move arms back and forth horizontally.",f:t=>({A:{t:[-270+Math.sin(t*6)*12,-4],h:'palm'},B:{t:[270-Math.sin(t*6)*12,-4],h:'palm'},cue:['e',0,-40]})},
 hold:{n:"HOLD",c:"Hold position; no movement",d:"Both hands clasped in front of the body.",f:t=>({A:{t:[-14,126],h:'fist'},B:{t:[14,126],h:'fist'}})},
 slow:{n:"7. MOVE SLOWLY",c:"Low speed, small lever movement",d:"One hand gives the desired motion signal, while the other hand is held motionless in front of it.",f:t=>({A:{t:[-126+Math.cos(t*5)*8,-86+Math.sin(t*5)*3],h:'point',v:UP},B:{t:[-54,-18],h:'palm'},cue:['c',-126,-116]})},
 mainHook:{n:"3. USE MAIN HOIST",c:"Use the main 40 t hook block",d:"Tap top of head, then use regular signal.",f:t=>({A:{t:[-42,-112+10*Math.abs(Math.sin(t*6))],h:'palm'}})}
};
function sigPose(id,t,slow){const b=SIGS[id].f(t),p=Object.assign({},REST,b);
 if(slow&&!['slow','mainHook','hold','stop','estop'].includes(id)){if(b.A)p.B={t:[b.A.t[0]+10,b.A.t[1]+55],h:'palm'};else if(b.B)p.A={t:[b.B.t[0]-10,b.B.t[1]+55],h:'palm'}}
 return p}
function guide(){
 const Rr=R(S.a),swl=swlAtRadius(Rr);
 if(S.es)return{s:'estop',m:"Emergency stop is active. Release it and restart the motor."};
 if(!S.power||S.start>0)return{s:'hold',m:S.power?"Motor is starting. Wait.":"Start the motor (P) before any movement."};
 if(flags.oilc)return{s:'stop',m:"Oil temperature cut-out. Stop and wait."};
 if(S.c&&(S.c.m>swl*1.1||(!S.grab&&S.c.m>P.swl40&&(Rr>P.rMax45+0.05||Rr<P.rMin45-0.05))))return{s:'stop',m:"Overload cut-out ("+S.c.m+" t vs "+swl+" t SWL at "+Rr.toFixed(1)+" m). Land or luff into safe range."};
 const onB=k=>k.x>=16&&k.x<=34&&Math.abs(k.y)<=25,c=S.c||cargo.find(k=>k.m<=P.swl45&&!onB(k));
 if(!c)return{s:'stop',m:"All cargo is on the barge. Job done."};
 if(!S.c&&c.m>swl)return{s:'mainHook',m:"Change to the main 45/40 t hook (Hook button) for the "+c.n.toLowerCase()+"."};
 const i=cargo.indexOf(c),targetZone=c.m>P.swl40?zones[1]:zones[i%3],Tg=S.c?{x:targetZone[0],y:targetZone[1]}:{x:c.x,y:c.y};
 const[hx,hy]=pos(Rr,S.th),tth=Math.atan2(Tg.x,Tg.y)/D,dth=((tth-S.th)%360+540)%360-180,lat=Rr*dth*D,dr=Math.hypot(Tg.x,Tg.y)-Rr;
 const goal=S.c?"to the barge":"to the "+c.n.toLowerCase();
 if(Math.abs(lat)>0.8||Math.abs(dr)>0.6){
  if(S.z<7.7)return{s:'hoist',m:"Hoist to clear the deck before moving "+goal+"."};
  if(Math.abs(lat)>=Math.abs(dr))return{s:lat>0?'slewR':'slewL',slow:Math.abs(lat)<4,m:"Slew "+(lat>0?"right":"left")+", "+Math.abs(lat).toFixed(1)+" m to go "+goal+"."};
  return{s:dr>0?'luffOut':'luffIn',slow:Math.abs(dr)<3,m:"Luff "+(dr>0?"out":"in")+", "+Math.abs(dr).toFixed(1)+" m to go "+goal+"."}}
 if(S.z-floorAt(hx,hy)>0.4)return{s:'lower',slow:S.z-floorAt(hx,hy)<3,m:S.c?"Lower the cargo onto the barge.":"Lower the hook onto the "+c.n.toLowerCase()+"."};
 return{s:'hold',m:S.c?"Landed. Release the cargo (Space).":"Hook is on the cargo. Attach (Space)."}}
function ik(S0,T){const l1=108,l2=102;let dx=T[0]-S0[0],dy=T[1]-S0[1],d=Math.hypot(dx,dy);const mx=l1+l2-1;if(d>mx){dx*=mx/d;dy*=mx/d;d=mx}if(d<44){const k=44/(d||1);dx=dx*k||0;dy=dy*k||44;d=44}
 const an=Math.atan2(dy,dx),a=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),e1=[S0[0]+l1*Math.cos(an+a),S0[1]+l1*Math.sin(an+a)],e2=[S0[0]+l1*Math.cos(an-a),S0[1]+l1*Math.sin(an-a)];
 return{e:e1[1]>e2[1]?e1:e2,h:[S0[0]+dx,S0[1]+dy]}}
function hand(c,x,y,h,v){
 c.save();
 c.translate(x,y);
 const gLight='#f4f7fa',gMid='#dce4ec',gShade='#9aa8b6',gStroke='#2a3642';
 if(h=='palm'){
  const g=c.createLinearGradient(0,-10,0,10);g.addColorStop(0,gLight);g.addColorStop(.65,gMid);g.addColorStop(1,gShade);
  c.fillStyle=g;c.strokeStyle=gStroke;c.lineWidth=2;
  c.beginPath();c.ellipse(0,0,28,10,0,0,Math.PI*2);c.fill();c.stroke();
  c.strokeStyle='rgba(42,54,66,.45)';c.lineWidth=1.4;
  [-12,-4,4,12].forEach(fx=>{c.beginPath();c.moveTo(fx,-7);c.lineTo(fx,7);c.stroke();});
  c.restore();return;
 }
 if(h=='point'){
  const vx=v?v[0]:0,vy=v?v[1]:-1,ang=Math.atan2(vy,vx);
  // Flip hand chirality so the index finger is always on the thumb/inner edge (never centered like a middle finger)
  const flipY=(vx<0||vy>0)?-1:1;
  c.save();c.rotate(ang);c.scale(1,flipY);
  // Palm base
  const pg=c.createLinearGradient(-15,-14,14,15);pg.addColorStop(0,gLight);pg.addColorStop(.65,gMid);pg.addColorStop(1,gShade);
  c.fillStyle=pg;c.strokeStyle=gStroke;c.lineWidth=2;
  c.beginPath();c.roundRect(-16,-14,28,28,9);c.fill();c.stroke();
  // Extended INDEX finger flush along the top (thumb-side) edge of the hand
  const fg=c.createLinearGradient(0,-14,42,-3);fg.addColorStop(0,gLight);fg.addColorStop(1,gMid);
  c.fillStyle=fg;
  c.beginPath();c.roundRect(4,-14,37,10.5,5.2);c.fill();c.stroke();
  // Three curled fingers (middle, ring, pinky) stacked cleanly on the opposite side
  c.fillStyle=gMid;
  c.beginPath();c.roundRect(2,-3.2,15,6.2,3);c.fill();c.stroke();
  c.beginPath();c.roundRect(1,3.0,14,5.8,2.9);c.fill();c.stroke();
  c.beginPath();c.roundRect(-1,8.8,13,5.4,2.7);c.fill();c.stroke();
  // Thumb tucked neatly over the curled middle finger (inner side)
  c.fillStyle=gLight;
  c.beginPath();c.roundRect(-5,-6.5,14,7.5,3.7);c.fill();c.stroke();
  c.restore();c.restore();return;
 }
 if(h=='thumbUp'||h=='thumbDown'){
  const dir=h=='thumbUp'?-1:1;
  c.fillStyle=gLight;c.strokeStyle=gStroke;c.lineWidth=2;
  // Extended gloved thumb
  c.beginPath();c.roundRect(-6.5,dir<0?-40:10,13,30,6);c.fill();c.stroke();
  // Clenched white rigger glove fist
  const fg=c.createLinearGradient(-16,-15,16,15);fg.addColorStop(0,gLight);fg.addColorStop(.7,gMid);fg.addColorStop(1,gShade);
  c.fillStyle=fg;c.beginPath();c.roundRect(-16,-15,32,30,11);c.fill();c.stroke();
  c.strokeStyle='rgba(42,54,66,.45)';c.lineWidth=1.5;
  [-6,0,6].forEach(fy=>{c.beginPath();c.moveTo(-11,fy);c.lineTo(11,fy);c.stroke();});
  c.restore();return;
 }
 // Clenched white rigger glove fist
 const fg=c.createRadialGradient(-4,-4,2,0,0,18);fg.addColorStop(0,gLight);fg.addColorStop(.7,gMid);fg.addColorStop(1,gShade);
 c.fillStyle=fg;c.strokeStyle=gStroke;c.lineWidth=2;
 c.beginPath();c.roundRect(-16,-15,32,30,11);c.fill();c.stroke();
 c.strokeStyle='rgba(42,54,66,.42)';c.lineWidth=1.4;
 [-6,0,6].forEach(fx=>{c.beginPath();c.moveTo(fx,-9);c.lineTo(fx,7);c.stroke();});
 c.restore();
}
function drawPerson(c,p,bg){
 // Waist-up OSHA 29 CFR 1926 Subpart CC style signalman portrait
 const OX=350,OY=226;
 if(bg){
  // Clean marine-tech dark card backdrop (high contrast for orange coverall, yellow helmet, white gloves & red arrows)
  const g=c.createRadialGradient(350,210,30,350,250,420);
  g.addColorStop(0,'#13314a');g.addColorStop(.65,'#091d30');g.addColorStop(1,'#05111e');
  c.fillStyle=g;c.fillRect(0,0,700,520);
  // Subtle technical deck grid lines
  c.strokeStyle='rgba(90,175,220,.08)';c.lineWidth=1;
  for(let x=0;x<700;x+=40){c.beginPath();c.moveTo(x,64);c.lineTo(x,380);c.stroke();}
  for(let y=80;y<380;y+=40){c.beginPath();c.moveTo(0,y);c.lineTo(700,y);c.stroke();}
 }

 // Waist-up torso: Hi-Vis Safety Orange Coverall Jacket (matches OSHA chart)
 const jacket=c.createLinearGradient(264,196,436,410);
 jacket.addColorStop(0,'#ff922e');jacket.addColorStop(.45,'#ff7214');jacket.addColorStop(1,'#c94900');
 c.fillStyle=jacket;c.strokeStyle='#5e2404';c.lineWidth=2.2;
 c.beginPath();
 c.moveTo(276,206);c.quadraticCurveTo(312,188,350,192);c.quadraticCurveTo(388,188,424,206);
 c.lineTo(436,392);c.lineTo(264,392);c.closePath();
 c.fill();c.stroke();

 // Jacket collar (dark navy inner shirt + orange folded collar flaps)
 c.fillStyle='#1c2a38';
 c.beginPath();c.moveTo(324,192);c.lineTo(350,234);c.lineTo(376,192);c.closePath();c.fill();
 c.fillStyle='#ff8520';c.strokeStyle='#6d2c06';c.lineWidth=1.8;
 c.beginPath();c.moveTo(318,192);c.lineTo(346,232);c.lineTo(334,238);c.lineTo(306,202);c.closePath();c.fill();c.stroke();
 c.beginPath();c.moveTo(382,192);c.lineTo(354,232);c.lineTo(366,238);c.lineTo(394,202);c.closePath();c.fill();c.stroke();

 // Center button/zipper placket
 c.fillStyle='rgba(94,36,4,.22)';c.fillRect(344,230,12,162);
 c.strokeStyle='rgba(70,26,4,.55)';c.lineWidth=1.6;
 c.beginPath();c.moveTo(350,230);c.lineTo(350,392);c.stroke();

 // Silver-white 3M reflective stripes (vertical shoulder straps + twin horizontal waist bands)
 const refl=c.createLinearGradient(268,0,432,0);
 refl.addColorStop(0,'#b8c7d4');refl.addColorStop(.5,'#f7fbff');refl.addColorStop(1,'#aebfcc');
 c.fillStyle=refl;c.strokeStyle='rgba(60,75,90,.35)';c.lineWidth=1;
 // Vertical shoulder reflective bands
 c.fillRect(300,196,15,96);c.strokeRect(300,196,15,96);
 c.fillRect(385,196,15,96);c.strokeRect(385,196,15,96);
 // Chest flap pockets
 c.fillStyle='#f0650a';c.strokeStyle='#6d2c06';c.lineWidth=1.5;
 c.beginPath();c.roundRect(284,254,48,36,3);c.roundRect(368,254,48,36,3);c.fill();c.stroke();
 c.fillStyle='#ff8826';
 c.beginPath();c.roundRect(284,254,48,12,2);c.roundRect(368,254,48,12,2);c.fill();c.stroke();
 // Horizontal reflective bands across lower chest & waist
 c.fillStyle=refl;c.strokeStyle='rgba(60,75,90,.35)';c.lineWidth=1;
 c.fillRect(268,298,164,15);c.strokeRect(268,298,164,15);
 c.fillRect(266,348,168,15);c.strokeRect(266,348,168,15);

 // Neck & well-proportioned shaded head
 c.fillStyle='#c99066';c.strokeStyle='#7a4d2e';c.lineWidth=1.5;
 c.beginPath();c.roundRect(334,162,32,38,8);c.fill();c.stroke();
 // Ears
 c.fillStyle='#d1996e';
 c.beginPath();c.ellipse(316,138,6,10,0,0,Math.PI*2);c.ellipse(384,138,6,10,0,0,Math.PI*2);c.fill();c.stroke();
 // Face & jawline
 const skin=c.createRadialGradient(342,128,8,350,136,42);skin.addColorStop(0,'#f2c9a2');skin.addColorStop(1,'#c78d62');
 c.fillStyle=skin;
 c.beginPath();c.ellipse(350,136,33,38,0,0,Math.PI*2);c.fill();c.stroke();

 // Dark wrap-around safety sunglasses (just like the OSHA poster!)
 c.fillStyle='#141c24';c.strokeStyle='#05080c';c.lineWidth=1.8;
 c.beginPath();c.roundRect(321,126,26,15,[4,4,7,7]);c.roundRect(353,126,26,15,[4,4,7,7]);c.fill();c.stroke();
 // Bridge & temple arms
 c.lineWidth=2.6;c.beginPath();c.moveTo(347,131);c.lineTo(353,131);c.moveTo(318,131);c.lineTo(321,131);c.moveTo(379,131);c.lineTo(382,131);c.stroke();
 // Subtle specular glint on lenses
 c.fillStyle='rgba(255,255,255,.22)';
 c.beginPath();c.moveTo(325,129);c.lineTo(334,129);c.lineTo(329,137);c.lineTo(324,137);c.closePath();
 c.moveTo(357,129);c.lineTo(366,129);c.lineTo(361,137);c.lineTo(356,137);c.closePath();c.fill();

 // Nose & calm mouth
 c.strokeStyle='rgba(110,64,36,.6)';c.lineWidth=1.7;
 c.beginPath();c.moveTo(350,141);c.lineTo(348,150);c.lineTo(353,151);c.stroke();
 c.beginPath();c.moveTo(340,159);c.quadraticCurveTo(350,163,360,159);c.stroke();

 // Yellow Safety Hard Hat (matches OSHA poster)
 const hat=c.createLinearGradient(310,82,390,124);
 hat.addColorStop(0,'#fff066');hat.addColorStop(.5,'#f7cb15');hat.addColorStop(1,'#c79600');
 c.fillStyle=hat;c.strokeStyle='#6b5000';c.lineWidth=2;
 c.beginPath();c.arc(350,121,39,Math.PI,0);c.closePath();c.fill();c.stroke();
 // Top center ridge
 c.fillStyle='#ffe84d';c.beginPath();c.roundRect(343,81,14,34,5);c.fill();c.stroke();
 // Helmet front brim
 c.fillStyle='#f7cb15';c.beginPath();c.roundRect(306,116,88,10,5);c.fill();c.stroke();

 // Articulated Hi-Vis Orange Sleeves with Twin Silver Reflective Arm Bands
 const hs=[];
 for(const k of['A','B']){
  const S0=[OX+(k=='A'?-72:72),OY],q=p[k],r=ik(S0,[OX+q.t[0],OY+q.t[1]]);
  // Dark outline + bright hi-vis orange sleeve
  c.lineCap='round';c.lineJoin='round';
  c.strokeStyle='#6b2a05';c.lineWidth=36;c.beginPath();c.moveTo(S0[0],S0[1]);c.lineTo(r.e[0],r.e[1]);c.lineTo(r.h[0],r.h[1]);c.stroke();
  c.strokeStyle='#ff7a18';c.lineWidth=31;c.beginPath();c.moveTo(S0[0],S0[1]);c.lineTo(r.e[0],r.e[1]);c.lineTo(r.h[0],r.h[1]);c.stroke();
  // Upper-arm & forearm silver reflective bands
  const drawBand=(p1,p2,dist)=>{
   const ux=p2[0]-p1[0],uy=p2[1]-p1[1],ul=Math.hypot(ux,uy)||1;
   const x1=p2[0]-(ux/ul)*(dist+12),y1=p2[1]-(uy/ul)*(dist+12),x2=p2[0]-(ux/ul)*dist,y2=p2[1]-(uy/ul)*dist;
   c.strokeStyle='#eef6fc';c.lineWidth=31;c.lineCap='butt';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  };
  drawBand(S0,r.e,24);
  drawBand(r.e,r.h,22);
  hs.push([r.h,q]);
 }
 hs.forEach(([h,q])=>hand(c,h[0],h[1],q.h,q.v));

 // Bold Crimson-Red OSHA Directional Motion Arrows
 if(p.cue){
  const[t,x,y]=p.cue,cx=OX+x,cy=OY+y;
  c.save();
  c.strokeStyle='#e02424';c.fillStyle='#e02424';c.lineWidth=4;c.lineCap='round';
  const arrowHead=(ax,ay,ang)=>{
   c.save();c.translate(ax,ay);c.rotate(ang);
   c.beginPath();c.moveTo(0,0);c.lineTo(-12,-6);c.lineTo(-12,6);c.closePath();c.fill();
   c.restore();
  };
  if(t=='c'){
   // Small red circular motion arrow around fingertip
   c.beginPath();c.ellipse(cx,cy,32,12,0,0.35,Math.PI*1.85);c.stroke();
   arrowHead(cx+29,cy-6,-0.55);
  }else if(t=='l'){
   c.beginPath();c.moveTo(cx+44,cy);c.lineTo(cx-44,cy);c.stroke();
   arrowHead(cx-48,cy,Math.PI);
  }else if(t=='r'){
   c.beginPath();c.moveTo(cx-44,cy);c.lineTo(cx+44,cy);c.stroke();
   arrowHead(cx+48,cy,0);
  }else if(t=='h'){
   // Double-headed horizontal arrow (STOP)
   c.beginPath();c.moveTo(cx-44,cy);c.lineTo(cx+44,cy);c.stroke();
   arrowHead(cx-48,cy,Math.PI);arrowHead(cx+48,cy,0);
  }else if(t=='e'){
   // Twin curved double-headed red arrows over both arms (EMERGENCY STOP)
   [-190,190].forEach(ox=>{
    const ex=OX+ox,ey=OY-46;
    c.beginPath();c.moveTo(ex-44,ey+8);c.quadraticCurveTo(ex,ey-12,ex+44,ey+8);c.stroke();
    arrowHead(ex-48,ey+10,Math.PI-0.35);arrowHead(ex+48,ey+10,0.35);
   });
  }
  c.restore();
 }
}
function wrapT(c,t,x,y,w,lh){const ws=t.split(' ');let l='';for(const q of ws){const n=l?l+' '+q:q;if(c.measureText(n).width>w&&l){c.fillText(l,x,y);y+=lh;l=q}else l=n}c.fillText(l,x,y)}
function sigState(){const t=performance.now()/1000;if(live){const g=guide();return{id:g.s,slow:!!g.slow,msg:g.m,t}}return{id:sigSel,slow:false,msg:"",t}}
function drawSig(){const st=sigState(),sd=SIGS[st.id],c=sg;c.clearRect(0,0,700,520);drawPerson(c,sigPose(st.id,st.t,st.slow),true);
 // OSHA-style dark-navy top banner header
 c.fillStyle='#0d3560';c.fillRect(0,0,700,58);
 c.strokeStyle='rgba(53,224,255,.45)';c.lineWidth=1.5;c.beginPath();c.moveTo(0,58);c.lineTo(700,58);c.stroke();
 c.fillStyle='#ffffff';c.font='bold 24px sans-serif';c.textAlign='center';
 c.fillText(sd.n+(st.slow?" (SLOW)":""),350,38);
 c.textAlign='left';
 if(live){c.fillStyle='#e02424';c.beginPath();c.roundRect(612,16,74,26,13);c.fill();c.fillStyle='#fff';c.font='bold 12px sans-serif';c.fillText("● LIVE",624,33)}
 // Clean bottom instruction footer band
 c.fillStyle='rgba(5,16,28,.92)';c.fillRect(0,392,700,128);
 c.strokeStyle='rgba(53,224,255,.32)';c.lineWidth=1.2;c.beginPath();c.moveTo(0,392);c.lineTo(700,392);c.stroke();
 c.fillStyle='#7ecae3';c.font='bold 11px sans-serif';c.fillText("OSHA 29 CFR 1926 HAND SIGNAL",20,414);c.fillText(live?"LIVE SIGNALMAN GUIDANCE":"CRANE RESPONSE",370,414);
 c.fillStyle='#e8f5fa';c.font='14px sans-serif';wrapT(c,sd.d+(st.slow?" Other hand held motionless in front of it.":""),20,436,326,19);
 c.fillStyle=live?'#48e6a0':'#e8f5fa';wrapT(c,live?st.msg+" ("+sd.c+")":sd.c,370,436,312,19);
 c.fillStyle='#89adc0';c.font='11px sans-serif';c.fillText("Arm left on screen = operator's left · Training reference based on OSHA 29 CFR 1926 Subpart CC",20,506)}
function drawMini(){const st=sigState(),sd=SIGS[st.id];mc.setTransform(1,0,0,1,0,0);mc.clearRect(0,0,215,240);
 const bg=mc.createLinearGradient(0,0,0,240);bg.addColorStop(0,'#0e2942');bg.addColorStop(1,'#05111e');
 mc.fillStyle=bg;mc.fillRect(0,0,215,240);
 mc.setTransform(.44,0,0,.44,-46.5,14);
 drawPerson(mc,sigPose(st.id,st.t,st.slow),false);
 mc.setTransform(1,0,0,1,0,0);
 mc.fillStyle='#0d3560';mc.fillRect(0,0,215,28);
 mc.fillStyle='#e02424';mc.beginPath();mc.arc(13,14,4,0,Math.PI*2);mc.fill();
 mc.fillStyle='#ffffff';mc.font='bold 12px sans-serif';mc.fillText(sd.n+(st.slow?" (SLOW)":""),24,18);
 mc.fillStyle='rgba(4,14,24,.9)';mc.fillRect(0,202,215,38);
 mc.fillStyle='#dff4ff';mc.font='11px sans-serif';wrapT(mc,st.msg,6,216,203,13)}
function syncSig(){bLive.classList.toggle('act',live);[...sb.children].forEach(b=>b.classList.toggle('act',!live&&b.dataset.k==sigSel));mg.style.display=live&&mode!='sig'&&mode!='elec'?'block':'none'}
Object.keys(SIGS).forEach(k=>{const b=document.createElement('button');b.textContent=SIGS[k].n;b.dataset.k=k;b.onclick=()=>{sigSel=k;live=false;syncSig()};sb.appendChild(b)});
bLive.onclick=()=>{live=!live;syncSig();log(live?"Live signalman on. Follow his signals (small window, or Signalman tab).":"Live signalman off.","k")};
syncSig();
build3D();
let last=performance.now();
function loop(t){const dt=Math.min(0.05,(t-last)/1000);last=t;const spEl=opMode==='hard'&&hardSp?hardSp:sp;const n=+(spEl?spEl.value:1);for(let i=0;i<n;i++)update(dt);if(mode=='sig')drawSig();else{if(mode=='side')drawSide();else render3D();if(live)drawMini()}drawPlan();hud();requestAnimationFrame(loop)}
reset();requestAnimationFrame(loop);


/* ==========================================================================
   Main Menu Navigation, Crane Parts Explorer & Electrical Diagram Explorer
   ========================================================================== */

// script[3] 
// Main-menu navigation: pages are physically removed from layout when inactive.
// The simulator is shown ONLY after the top-level CRANE OPERATION tab is clicked.
function openAppPage(id, source='menu'){
  const pages = document.querySelectorAll('.appPage');
  const targetId = (id === 'operationPage' && source !== 'top-nav' && source !== 'home-card')
    ? 'homePage' : id;
  simulatorStore.getState().setActivePage(targetId);
  if (targetId === 'electricalPage') {
    restoreLiveElectricalBoard();
  } else if (targetId === 'operationPage' && mode === 'elec') {
    mountLiveElectricalBoard();
  }
  pages.forEach(page => {
    const show = page.id === targetId;
    page.hidden = !show;
    page.classList.toggle('active', show);
  });
  if(targetId === 'operationPage'){
    requestAnimationFrame(() => window.__nmfCrane3D?.resize?.());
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
// Assessment logic is handled by src/modules/assessment.ts
// Part catalogue: component descriptions follow the supplied PowerPoint; mechanical details not visible in the schematic are identified as general assembly references.
const partData={
 jib:{name:'BOOM/JIB',tag:'Luffing lattice boom structure',desc:'The boom is the long, movable arm of a marine crane that extends outward from the crane body. It supports the lifting wire rope and hook, allowing the crane to lift and transfer cargo.',items:['Main boom chords and lattice bracing','Jib-head sheave group and rope guards','Crane Flood Light (1E37.1 / 1E40.1 / 1E40.2)','Load Pin (1B10.1)','Aviation Obstruction Warning Light (1E38.2)','Luffing winch rope lead'],subComponents:[{title:'CRANE FLOOD LIGHT',img:'assets/images/part-photo-03.jpg',desc:'A floodlight is a high-intensity lighting fixture installed on a marine crane to illuminate the working area during nighttime cargo operations and low-visibility conditions.'},{title:'LOAD PIN',img:'assets/images/part-photo-02.jpg',desc:'The load pin is not necessarily visible from outside. Some marine cranes use a rope-tension measuring device elsewhere in the hoisting system. It is commonly used as part of the hook load monitoring system to determine how much weight the crane is lifting and typically installed on boom sheaves.'},{title:'AVIATION OBSTRUCTION WARNING LIGHT',img:'https://upload.wikimedia.org/wikipedia/commons/a/aa/Lanthan_HF102.jpg',fallbackImg:'https://upload.wikimedia.org/wikipedia/commons/0/04/Hindernisfeuer-Kraftwerkkamin.jpg',desc:'A red warning light installed on cranes to make them visible to aircraft and helicopters, especially at night or during poor visibility.'}],svg:'jib'},
 hookBlock:{name:'Hook Block',tag:'Lower pulley & load-handling assembly',desc:'A heavy-duty lower pulley assembly suspended from the hoisting wire rope at the jib head. It carries the cargo hook, safety latch, and moving sheaves.',items:['Forged cargo hook and safety latch','Hook nut / swivel assembly','Block side plates and cheek weights','Moving sheave wheels, bearings, and pins','Multi-fall wire rope reeving path'],svg:'hook'},
 wireRope:{name:'Wire Rope',tag:'Hoisting & luffing steel wire ropes',desc:'High-strength marine steel wire ropes reeved between the hoisting/luffing winch drums, top head sheaves, jib-head sheaves, and bottom hook block. Regular inspection against OEM discard criteria (NMF Manual Section 5.7) and greasing are mandatory.',items:['Hoisting wire rope (multi-fall reeving to hook block)','Luffing wire rope (tower head sheaves to jib)','Rope end connections, sockets, and swivels','Rear head sheaves and jib-head sheaves','Slack-rope switch monitoring (1S12.1)'],svg:'sheave'},
 cabin:{name:"Operator's Control Cabin",tag:'Operator control station',desc:"The operator's cabin is the enclosed control room where the crane operator sits and operates the crane. It contains the operating controls, electrical displays, monitoring instruments, alarms, and safety-related indicators.",sections:[{heading:'LEFT AND RIGHT OPERATING DESK',items:['Left Panel handles Slewing and Luffing, system initialization, main motor starting and general status monitoring.','Right Panel manages Hoisting, Capacity Selection, fast speed mode, working lights, and cabin accessories.']},{heading:'CABIN ENVIRONMENT — Accessories',items:['Heater (1R39.1/2)','Thermostat (1B39.1)','Wiper (1M31.1)']}],items:['Left Panel — Slewing & Luffing, system initialization, main motor starting & status monitoring','Right Panel — Hoisting, Capacity Selection, fast speed mode, working lights & cabin accessories','Heater (1R39.1/2)','Thermostat (1B39.1)','Wiper (1M31.1)'],svg:'cabin'},
 slewingPlatform:{name:'Slewing Platform',tag:'Rotating upper base · Slewing Platform & Machinery Housing',desc:"The slewing platform is the rotating structure mounted above the pedestal. It supports the crane house, boom, machinery, and operator's cabin. When the operator moves the slewing joystick, the platform rotates left or right. The machinery housing is the enclosed area containing the crane's mechanical, hydraulic, and electrical equipment.",sections:[{heading:'MAIN ELECTRIC MOTOR',items:["The primary electric motor that drives the hydraulic pump or other main crane machinery, depending on the crane's design. On an electro-hydraulic pedestal crane, it commonly drives the main hydraulic pump, which supplies pressurized hydraulic oil for crane movements."]},{heading:'MAIN ELECTRICAL CABINET',items:['The primary enclosure housing the electrical control, power distribution, and protection components responsible for operating and monitoring the crane.']},{heading:'GEAR CAM LIMIT SWITCHES',items:['Electromechanical position switches used to monitor and limit the rotational or linear movement of crane mechanisms, preventing equipment from moving beyond predetermined operating limits.','a) Hoisting Winch Limit Switches (HW1–HW6)','b) Luffing Winch Limit Switches (WW0–WW7)']},{heading:'ROTARY POSITION TRANSDUCER / ENCODER',items:["An instrument used to measure the rotational position and movement of the crane's slewing and winch structures, providing position feedback to the crane control system / PLC.",'Hoisting Drum Encoder (1G9.1) & Luffing Drum Encoder (1G9.2)']},{heading:'HEELING / TRIM SENSOR',items:["Provides heel and trim angle information to the crane control system so that crane operation can account for the vessel's inclination and comply with operational limitations. Generally installed on a fixed reference structure depending on whether vessel or crane inclination is measured."]},{heading:'HYDRAULIC SOLENOID VALVES AND PROTECTION SENSORS',items:['Key components of the hydraulic control and safety systems that control hydraulic movements and monitor operating conditions to protect the crane and personnel.','a) Brake Release Solenoids (for Hoisting 3.8, Luffing 4.6, and Slewing 5.5 Brake Valves)','b) Slack Rope Inductive Proximity Switch (1S12.1)','c) Hydraulic Pressure Monitoring — Pressure Switches','d) Oil Reservoir Protection — Float Level Switch (2.5) & PT100 Temperature Sensors (1B32.1 / 1B32.2)']}],items:['Main Electric Motor','Main Electrical Cabinet','Gear Cam Limit Switches (HW1–HW6, WW0–WW7)','Rotary Position Encoders (1G9.1, 1G9.2)','Heeling / Trim Sensor (1A7.1)','Hydraulic Solenoid Valves & Protection Sensors'],svg:'pedestal'},
 machinery:{name:'Machinery Housing',tag:'Enclosed mechanical, hydraulic & electrical house',desc:"The slewing platform is the rotating structure mounted above the pedestal. It supports the crane house, boom, machinery, and operator's cabin. When the operator moves the slewing joystick, the platform rotates left or right. The machinery housing is the enclosed area containing the crane's mechanical, hydraulic, and electrical equipment.",sections:[{heading:'MAIN ELECTRIC MOTOR',items:["The primary electric motor that drives the hydraulic pump or other main crane machinery, depending on the crane's design. On an electro-hydraulic pedestal crane, it commonly drives the main hydraulic pump, which supplies pressurized hydraulic oil for crane movements."]},{heading:'MAIN ELECTRICAL CABINET',items:['The primary enclosure housing the electrical control, power distribution, and protection components responsible for operating and monitoring the crane.']},{heading:'GEAR CAM LIMIT SWITCHES',items:['Electromechanical position switches used to monitor and limit the rotational or linear movement of crane mechanisms, preventing equipment from moving beyond predetermined operating limits.','a) Hoisting Winch Limit Switches (HW1–HW6)','b) Luffing Winch Limit Switches (WW0–WW7)']},{heading:'ROTARY POSITION TRANSDUCER / ENCODER',items:["An instrument used to measure the rotational position and movement of the crane's slewing and winch structures, providing position feedback to the crane control system / PLC.",'Hoisting Drum Encoder (1G9.1) & Luffing Drum Encoder (1G9.2)']},{heading:'HEELING / TRIM SENSOR',items:["Provides heel and trim angle information to the crane control system so that crane operation can account for the vessel's inclination and comply with operational limitations. Generally installed on a fixed reference structure depending on whether vessel or crane inclination is measured."]},{heading:'HYDRAULIC SOLENOID VALVES AND PROTECTION SENSORS',items:['Key components of the hydraulic control and safety systems that control hydraulic movements and monitor operating conditions to protect the crane and personnel.','a) Brake Release Solenoids (for Hoisting 3.8, Luffing 4.6, and Slewing 5.5 Brake Valves)','b) Slack Rope Inductive Proximity Switch (1S12.1)','c) Hydraulic Pressure Monitoring — Pressure Switches','d) Oil Reservoir Protection — Float Level Switch (2.5) & PT100 Temperature Sensors (1B32.1 / 1B32.2)']}],items:['Main Electric Motor','Main Electrical Cabinet','Gear Cam Limit Switches (HW1–HW6, WW0–WW7)','Rotary Position Encoders (1G9.1, 1G9.2)','Heeling / Trim Sensor (1A7.1)','Hydraulic Solenoid Valves & Protection Sensors'],svg:'motor'},
 rearSheave:{name:'Rear sheave assembly',tag:'Hoisting / rope lead sheave',desc:'The sheave guides the hoist wire rope and changes its direction as the rope travels between the winch and boom head. Confirm exact reeving and internal bearing arrangement with the mechanical manual.',items:['Sheave wheel and machined rope groove','Shaft / axle and retaining hardware','Rolling-element bearings and seals','Side plates / cheek plates and rope guards','Load pin (1B10.1) load-sensing measurement point'],svg:'sheave'},
 jibHeadSheave:{name:'Jib-head sheave group',tag:'Boom tip / rope guidance',desc:'The jib-head sheaves guide the hoist rope at the boom tip alongside the load pin (1B10.1), floodlights, and warning light.',items:['Sheave wheel and rope groove','Sheave shaft / pin, bearings, spacers and seals','Rope guards and side plates','Load pin 1B10.1 & jib floodlights'],svg:'sheave'},
 pedestal:{name:'Pedestal',tag:'Fixed crane column base / deck foundation & slip ring',desc:"The pedestal is the large vertical steel supporting structure between the ship's deck and the crane's rotating upper structure. It supports the crane's weight and lifting forces and provides the foundation for crane rotation.",sections:[{heading:'SLIP RING ASSEMBLY',items:["It is an electrical rotary connection device that allows a crane's rotating structure to receive electrical power and transmit control signals while continuously rotating 360°."]},{heading:'ACCESS LADDER E-STOP BUTTON (1S4.2)',items:['Its primary function is to prevent accidental or unintended crane operation while personnel are accessing the crane for inspection, maintenance, or other servicing activities. Activation of the interlock inhibits crane operation to ensure personnel safety and prevent unexpected crane movement during maintenance activities.']},{heading:'DECK / FOUNDATION E-STOP BUTTON (SR8–SR9)',items:['It is installed at an accessible location on the crane deck or pedestal area. Its purpose is to immediately stop crane operation when an emergency or hazardous situation occurs.']}],items:['Slip Ring Assembly (SR0–SR17)','Access Ladder E-Stop Button (1S4.2)','Deck / Foundation E-Stop Button (SR8–SR9)'],svg:'pedestal'}
};
function partSvg(type){
 if(type==='sheave')return `<svg viewBox="0 0 520 190"><g fill="none" stroke="#b9d1df" stroke-width="8"><path d="M45 28H475M45 162H475"/><path d="M80 28V162M440 28V162"/></g><circle cx="260" cy="95" r="70" fill="#263f52" stroke="#56d6e8" stroke-width="8"/><circle cx="260" cy="95" r="48" fill="#07121d" stroke="#8ba6b8" stroke-width="9"/><circle cx="260" cy="95" r="16" fill="#ffb84a" stroke="#ffe0a0" stroke-width="4"/><path d="M190 95 Q260 160 330 95" stroke="#e4edf2" stroke-width="7" fill="none"/><path d="M260 95L360 40" stroke="#ffb84a" stroke-width="3" stroke-dasharray="6 5"/><text x="370" y="36" fill="#ffcf78" font-size="13">Pin / load sensor*</text><text x="260" y="184" text-anchor="middle" fill="#a9c3d2" font-size="12">Illustrative sheave assembly — not to scale</text></svg>`;
 if(type==='hook')return `<svg viewBox="0 0 520 190"><g stroke="#9fb9c8" stroke-width="8" fill="none"><path d="M250 5V50M180 50H320M190 50V125M310 50V125"/></g><rect x="170" y="55" width="180" height="80" rx="10" fill="#263f52" stroke="#56d6e8" stroke-width="5"/><circle cx="220" cy="94" r="27" fill="#081520" stroke="#9fb9c8" stroke-width="7"/><circle cx="300" cy="94" r="27" fill="#081520" stroke="#9fb9c8" stroke-width="7"/><path d="M260 135V153Q260 183 290 177Q308 171 300 157" fill="none" stroke="#ffb84a" stroke-width="12"/><text x="260" y="188" text-anchor="middle" fill="#a9c3d2" font-size="12">Hook block assembly — illustrative</text></svg>`;
 if(type==='jib')return `<svg viewBox="0 0 520 190"><path d="M30 145L450 25L475 42L50 165Z" fill="#9aafbb" opacity=".25" stroke="#6ccddd" stroke-width="3"/><path d="M35 145L455 27M50 165L475 42M85 132L102 151M150 114L167 132M220 94L238 113M290 74L308 94M360 54L378 74" stroke="#a9c5d3" stroke-width="5"/><path d="M450 27V90" stroke="#ffb84a" stroke-width="3"/><text x="260" y="188" text-anchor="middle" fill="#a9c3d2" font-size="12">Lattice boom / jib — illustrative</text></svg>`;
 if(type==='cabin')return `<svg viewBox="0 0 520 190"><path d="M120 145V55L300 35L365 65V145Z" fill="#29475a" stroke="#61d7e8" stroke-width="5"/><path d="M145 70L275 55V115H145Z" fill="#8ec5d4" opacity=".45" stroke="#b7d9e4" stroke-width="3"/><path d="M295 58L345 75V118H295Z" fill="#8ec5d4" opacity=".35" stroke="#b7d9e4" stroke-width="3"/><path d="M130 145H385M165 145V170M350 145V170" stroke="#a9c5d3" stroke-width="6"/><text x="260" y="188" text-anchor="middle" fill="#a9c3d2" font-size="12">Operator cabin — illustrative</text></svg>`;
 if(type==='motor')return `<svg viewBox="0 0 520 190"><rect x="120" y="55" width="180" height="90" rx="18" fill="#29475a" stroke="#56d6e8" stroke-width="5"/><path d="M140 55V145M160 55V145M180 55V145M200 55V145" stroke="#9ab4c2" stroke-width="5"/><circle cx="300" cy="100" r="28" fill="#0a1724" stroke="#ffb84a" stroke-width="6"/><path d="M328 100H420" stroke="#a9c5d3" stroke-width="12"/><text x="260" y="188" text-anchor="middle" fill="#a9c3d2" font-size="12">Motor / pump drive — illustrative</text></svg>`;
 return `<svg viewBox="0 0 520 190"><path d="M160 20H360V165H160Z" fill="#344e60" stroke="#56d6e8" stroke-width="5"/><path d="M160 80H360M200 20V165M320 20V165" stroke="#a9c5d3" stroke-width="5"/><circle cx="260" cy="92" r="35" fill="#0a1724" stroke="#ffb84a" stroke-width="7"/><text x="260" y="188" text-anchor="middle" fill="#a9c3d2" font-size="12">Pedestal / rotary interface — illustrative</text></svg>`;
}
function showPart(key){const d=partData[key];if(!d)return;document.querySelectorAll('.hotspot,.crane-part-zone').forEach(b=>b.classList.toggle('active',b.dataset.part===key));document.querySelectorAll('.part-chip').forEach(b=>b.classList.toggle('active',b.dataset.part===key));document.getElementById('partDetail').innerHTML=`<div class="translation">${d.tag}</div><h3>${d.name}</h3><div class="part-illustration">${partSvg(d.svg)}</div><p>${d.desc}</p><b>Assembly / related components</b><ul>${d.items.map(x=>`<li>${x}</li>`).join('')}</ul>`;}
document.querySelectorAll('.hotspot').forEach(b=>b.addEventListener('click',()=>showPart(b.dataset.part)));
const craneMapEl=document.getElementById('cranePartsMap'),craneHoverLabel=document.getElementById('cranePartHoverLabel');
document.querySelectorAll('.crane-part-zone').forEach(z=>{
 const label=z.dataset.label||partData[z.dataset.part]?.name||'';
 const positionLabel=(clientX,clientY)=>{
  if(!craneMapEl||!craneHoverLabel)return;
  const r=craneMapEl.getBoundingClientRect();
  const x=Math.max(72,Math.min(r.width-72,clientX-r.left));
  const y=Math.max(38,Math.min(r.height-12,clientY-r.top));
  craneHoverLabel.style.left=x+'px';
  craneHoverLabel.style.top=y+'px';
 };
 z.addEventListener('pointerenter',e=>{if(craneHoverLabel){craneHoverLabel.textContent=label;positionLabel(e.clientX,e.clientY);craneHoverLabel.classList.add('visible');}});
 z.addEventListener('pointermove',e=>positionLabel(e.clientX,e.clientY));
 z.addEventListener('pointerleave',()=>{if(craneHoverLabel)craneHoverLabel.classList.remove('visible');});
 z.addEventListener('focus',()=>{if(!craneMapEl||!craneHoverLabel)return;const zr=z.getBoundingClientRect();craneHoverLabel.textContent=label;positionLabel(zr.left+zr.width/2,zr.top+zr.height/2);craneHoverLabel.classList.add('visible');});
 z.addEventListener('blur',()=>{if(craneHoverLabel)craneHoverLabel.classList.remove('visible');});
 z.addEventListener('click',()=>showPart(z.dataset.part));
 z.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showPart(z.dataset.part);}});
});
const idx=document.getElementById('partsIndex');Object.entries(partData).forEach(([k,v])=>{const b=document.createElement('button');b.className='part-chip';b.dataset.part=k;b.textContent=v.name;b.onclick=()=>showPart(k);idx.appendChild(b)});
// Electrical schematic flow follows the lever direction and simulator permissives.
const motionMeta={hu:{label:'HOIST UP',sheet:'hoist',out:'Hook-up valve 2.1.1a · 1X4:15–16',pot:'3R33.1 · hoist lever',desc:'Hoist-up command: lever potentiometer → hoisting controller 1A33.1 → hook-up output → valve coil 2.1.1a.'},hd:{label:'HOIST DOWN',sheet:'hoist',out:'Hook-down valve 2.1.1b · 1X4:17–18',pot:'3R33.1 · hoist lever',desc:'Hoist-down command: lever potentiometer → hoisting controller 1A33.1 → hook-down output → valve coil 2.1.1b.'},hf:{label:'FAST HOIST UP',sheet:'hoist',out:'Fast-speed valve 3.10 · 1X4:19–20',pot:'3R33.1 · hoist lever + fast-speed selection',desc:'Fast hoist up: hook-up command plus separate fast-speed output Q1.1.1.1.4 through 1K26.1 contacts to valve 3.10. The fast valve is a separate speed stage.'},ju:{label:'JIB UP',sheet:'luff',out:'Jib-up valve 2.1.1a · 1X4:21–22',pot:'2R34.1 · jib lever',desc:'Jib-up command: lever potentiometer → luffing controller 1A34.1 → jib-up valve output.'},jd:{label:'JIB DOWN',sheet:'luff',out:'Jib-down valve 2.1.1b · 1X4:23–24',pot:'2R34.1 · jib lever',desc:'Jib-down command: lever potentiometer → luffing controller 1A34.1 → jib-down valve output.'},sl:{label:'SLEW LEFT',sheet:'slew',out:'Turn-left valve · 1X4:25–26',pot:'2R35.1 · slewing lever',desc:'Slew-left command: lever potentiometer → slewing controller 1A35.1 → turn-left valve output.'},sr:{label:'SLEW RIGHT',sheet:'slew',out:'Turn-right valve · 1X4:27–28',pot:'2R35.1 · slewing lever',desc:'Slew-right command: lever potentiometer → slewing controller 1A35.1 → turn-right valve output.'}};
let forcedMotion=null,elecRunning=true,elecStopped=false;
const drawImgs={hoist:'assets/images/schematic-hoist-ref.png',luff:'assets/images/schematic-luff-ref.png',slew:'assets/images/schematic-slew-ref.png'};
const oemImg=document.getElementById('oemDrawing'),potPath=document.getElementById('tracePot'),outPath=document.getElementById('traceOut'),fastPath=document.getElementById('traceFast');let shownSheet='';
function activeMotion(){if(forcedMotion)return forcedMotion;const sel=document.getElementById('motionSelect').value;if(sel!=='live')return sel;let I={l:0,s:0,h:0};try{I=inp()}catch(e){}if(Math.abs(I.h)>.12)return I.h>0?(opMode==='hard'&&(S.fastBypass||S.hs)?'hf':'hu'):'hd';if(Math.abs(I.l)>.12)return I.l>0?'ju':'jd';if(Math.abs(I.s)>.12)return I.s<0?'sl':'sr';return null;}
window.activeMotion=activeMotion;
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
const partPhotoSets={"wireRope":[{"src":"assets/images/part-photo-01.jpg","caption":"Hoist winch rope drum","note":"Photograph from the supplied NMF training presentation."},{"src":"https://www.brunnhuber.de/fileadmin/_processed_/e/e/csm_DSCN2889_bearbeitet_1b98a40eb7.jpg","caption":"Rope sheave / wire rope lead reference","note":"Generic reference photo; confirm exact NMF reeving from manual."}],"slewingPlatform":[{"src":"assets/images/part-photo-08.jpg","caption":"Main Electric Motor","note":"Drives the main hydraulic pump supplying pressurized oil (NMF photo)."},{"src":"assets/images/part-photo-07.jpg","caption":"Main Electrical Cabinet","note":"Control, power distribution & protection enclosure (NMF photo)."},{"src":"assets/images/part-photo-09.jpg","caption":"Gear Cam Limit Switches (HW1–HW6, WW0–WW7)","note":"Hoisting & luffing winch limit switch assembly (NMF photo)."},{"src":"assets/images/part-photo-10.jpg","caption":"Rotary Position Transducer / Encoder (1G9.1 / 1G9.2)","note":"Position & rotation feedback to PLC (NMF photo)."},{"src":"assets/images/part-photo-11.jpg","caption":"Heeling / Trim Sensor (1A7.1)","note":"Vessel / crane inclination monitoring sensor (NMF photo)."},{"src":"assets/images/machinery-solenoids-sensors.svg","caption":"Hydraulic Solenoid Valves & Protection Sensors","note":"Brake solenoids, 1S12.1 slack rope, pressure switches, 2.5 float & 1B32.1/2 PT100."}],"rearSheave":[{"src":"https://www.brunnhuber.de/fileadmin/_processed_/e/e/csm_DSCN2889_bearbeitet_1b98a40eb7.jpg","caption":"Rope sheave / block reference","note":"Generic reference photo; not identified as the exact NMF assembly."},{"src":"assets/images/part-photo-01.jpg","caption":"Hoist winch rope drum","note":"Photograph from the supplied NMF training presentation."},{"src":"assets/images/part-photo-02.jpg","caption":"Load pin","note":"Photograph from the supplied NMF training presentation."}],"jibHeadSheave":[{"src":"https://www.brunnhuber.de/fileadmin/_processed_/e/e/csm_DSCN2889_bearbeitet_1b98a40eb7.jpg","caption":"Boom-head sheave block reference","note":"Generic reference photo; confirm the exact NMF arrangement from the mechanical manual."},{"src":"assets/images/part-photo-02.jpg","caption":"Load pin","note":"Photograph from the supplied NMF training presentation."},{"src":"assets/images/part-photo-03.jpg","caption":"Jib floodlight","note":"Photograph from the supplied NMF training presentation."}],"hookBlock":[{"src":"https://www.chinacranemanufacturer.com/uploads/201814733/sinokocranes-lifting-hook-assembly31295549033.jpg","caption":"Multi-sheave hook block","note":"Generic reference photo; not the exact NMF hook block."},{"src":"assets/images/part-photo-02.jpg","caption":"Load pin","note":"Photograph from the supplied NMF training presentation."}],"jib":[{"src":"assets/images/part-photo-04.jpg","caption":"NMF lattice boom / jib","note":"Cropped from the NMF crane photograph in the supplied presentation."},{"src":"assets/images/part-photo-03.jpg","caption":"Jib floodlight","note":"Photograph from the supplied NMF training presentation."},{"src":"assets/images/part-photo-05.jpg","caption":"Complete NMF crane","note":"Photograph from the supplied NMF training presentation."}],"cabin":[{"src":"assets/images/cabin-interior.png","caption":"Operator's Control Cabin (Left & Right Desks)","note":"OEM NMF Board Crane DK II Instruction Manual (Illustration 10)."},{"src":"assets/images/cabin-panel-left.png","caption":"Left Operating Desk","note":"Slewing & Luffing, system initialization, main motor starting & status monitoring (OEM Illustration 12)."},{"src":"assets/images/cabin-panel-right.png","caption":"Right Operating Desk","note":"Hoisting, Capacity Selection, fast speed mode, working lights & cabin accessories (OEM Illustration 11)."},{"src":"assets/images/part-photo-06.jpg","caption":"Cabin exterior & windscreen wiper (1M31.1)","note":"NMF crane operator cabin photograph."}],"machinery":[{"src":"assets/images/part-photo-08.jpg","caption":"Main Electric Motor","note":"Drives the main hydraulic pump supplying pressurized oil (NMF photo)."},{"src":"assets/images/part-photo-07.jpg","caption":"Main Electrical Cabinet","note":"Control, power distribution & protection enclosure (NMF photo)."},{"src":"assets/images/part-photo-09.jpg","caption":"Gear Cam Limit Switches (HW1–HW6, WW0–WW7)","note":"Hoisting & luffing winch limit switch assembly (NMF photo)."},{"src":"assets/images/part-photo-10.jpg","caption":"Rotary Position Transducer / Encoder (1G9.1 / 1G9.2)","note":"Position & rotation feedback to PLC (NMF photo)."},{"src":"assets/images/part-photo-11.jpg","caption":"Heeling / Trim Sensor (1A7.1)","note":"Vessel / crane inclination monitoring sensor (NMF photo)."},{"src":"assets/images/machinery-solenoids-sensors.svg","caption":"Hydraulic Solenoid Valves & Protection Sensors","note":"Brake solenoids, 1S12.1 slack rope, pressure switches, 2.5 float & 1B32.1/2 PT100."}],"pedestal":[{"src":"assets/images/part-photo-12.jpg","caption":"NMF Pedestal & Deck Foundation","note":"Cropped from the NMF crane photograph."},{"src":"assets/images/pedestal-slip-ring.svg","caption":"Slip Ring Assembly (SR0–SR17)","note":"360° rotary electrical power & control signal interface."},{"src":"assets/images/pedestal-ladder-estop.svg","caption":"Access Ladder E-Stop Button (1S4.2)","note":"Maintenance access safety interlock (Sheet 4)."},{"src":"assets/images/pedestal-deck-estop.svg","caption":"Deck / Foundation E-Stop Button (SR8–SR9)","note":"Deck-level emergency stop via slip-ring SR8/SR9 to 1K4.1."}]};
showPart=function(key){
 const d=partData[key];if(!d)return;
 document.querySelectorAll('.hotspot,.crane-part-zone').forEach(b=>b.classList.toggle('active',b.dataset.part===key));
 document.querySelectorAll('.part-chip').forEach(b=>b.classList.toggle('active',b.dataset.part===key));
 const photos=partPhotoSets[key]||[];
 const gallery=photos.map(p=>`<figure class="part-photo-card"><img loading="lazy" src="${p.src}" alt="${p.caption}" onerror="this.style.display='none'"><figcaption>${p.caption}<small>${p.note}</small></figcaption></figure>`).join('');
 const bodyLists=d.sections?d.sections.map(s=>`<b>${s.heading}</b><ul>${s.items.map(x=>`<li>${x}</li>`).join('')}</ul>`).join(''):`<b>Assembly / related components</b><ul>${d.items.map(x=>`<li>${x}</li>`).join('')}</ul>`;
 const subHtml=Array.isArray(d.subComponents)&&d.subComponents.length
  ? `<div class="part-subcomp-section"><b>Mounted components on ${d.name}</b><div class="part-subcomp-list">${d.subComponents.map(sc=>`<article class="part-subcomp-card"><div class="part-subcomp-imgwrap"><img loading="lazy" src="${sc.img}" alt="${sc.title}" onerror="${sc.fallbackImg?`if(!this.dataset.fb){this.dataset.fb='1';this.src='${sc.fallbackImg}';}else{this.style.display='none'}`:`this.style.display='none'`}"></div><div class="part-subcomp-body"><h4>${sc.title}</h4><p>${sc.desc}</p></div></article>`).join('')}</div></div>`
  : '';
 document.getElementById('partDetail').innerHTML=`<div class="translation">${d.tag}</div><h3>${d.name}</h3><div class="part-photo-grid">${gallery}</div><p>${d.desc}</p>${subHtml}${bodyLists}<p class="safety-footnote">Photo note: images labelled NMF / OEM are taken from the supplied NMF DK II manual and training presentation.</p>`;
};
showPart('jib');
// V9 SAFETY INTERLOCK TRAINING MODEL — references and scenarios from the supplied NMF PowerPoint slides 64–74.
let safetyModel={fault:null,latched:true,craneOn:false,relayLatched:true,powerRequested:false};
window.getSafetyModel=()=>safetyModel;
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
function safetyCanStart(){
 const powOk=opMode==='hard'?!!safetyModel.powerRequested:true;
 return safetyHealthy()&&!safetyModel.latched&&safetyModel.craneOn&&powOk;
}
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
function togglePowerRequest(){
 safetyModel.powerRequested=!safetyModel.powerRequested;
 if(!safetyModel.powerRequested&&opMode==='hard')stopForSafety();
 safetyLog('Power request: '+(safetyModel.powerRequested?'GRANTED (440 V supply permitted)':'OFF (power request withdrawn)')+'.',safetyModel.powerRequested?'k':'w');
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
 const hLamp=document.getElementById('hardSafetyLamp'),hStatus=document.getElementById('hardSafetyStatus');
 if(lamp){lamp.className='safety-badge '+(fault?'tripped':ready?'ready':'waiting');lamp.textContent=fault?'TRIPPED':ready?'READY':'RESET REQUIRED'}
 if(hLamp){hLamp.className='safety-badge '+(fault?'tripped':ready?'ready':'waiting');hLamp.textContent=fault?'TRIPPED':ready?'READY':!safetyModel.powerRequested?'POWER REQ OFF':'RESET REQUIRED'}
 if(status){status.className='safety-status '+(fault?'tripped':ready?'ready':'');status.textContent=meta?meta.label+' — '+meta.detail: safetyModel.latched?'All conditions restored. Press Safety reset (1S7.4) before starting.':!safetyModel.craneOn?'Safety chain healthy. Select CRANE ON (2S7.2), then start the motor.':'All pre-start interlocks healthy. Crane is ready for start.'}
 if(hStatus){hStatus.className='safety-status '+(fault?'tripped':ready?'ready':'');hStatus.textContent=meta?meta.label+' — '+meta.detail: !safetyModel.powerRequested?'Request crane power (Power request), select CRANE ON, and reset safety before starting.':safetyModel.latched?'All conditions restored. Press Safety reset (1S7.4) before starting.':!safetyModel.craneOn?'Safety chain healthy. Select CRANE ON (2S7.2), then start the motor.':'All pre-start interlocks healthy. Hard Mode crane is ready for start.'}
 const sel=document.getElementById('craneSelector');if(sel){sel.textContent='Crane selector: '+(safetyModel.craneOn?'ON':'OFF');sel.classList.toggle('active',safetyModel.craneOn)}
 const hSel=document.getElementById('hardCraneSelector');if(hSel){hSel.textContent='Crane selector: '+(safetyModel.craneOn?'ON':'OFF');hSel.classList.toggle('active',safetyModel.craneOn)}
 const hPerm=document.getElementById('hardStartPermBtn');if(hPerm)hPerm.classList.toggle('active',!!safetyModel.powerRequested);
 document.querySelectorAll('[data-safety-fault]').forEach(b=>b.classList.toggle('active',b.dataset.safetyFault===fault));
 document.querySelectorAll('[data-hard-safety-fault]').forEach(b=>b.classList.toggle('active',b.dataset.hardSafetyFault===fault));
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
document.querySelectorAll('[data-hard-safety-fault]').forEach(b=>b.addEventListener('click',()=>triggerSafetyFault(b.dataset.hardSafetyFault)));
document.getElementById('safetyRestore')?.addEventListener('click',restoreSafetyFault);
document.getElementById('safetyReset')?.addEventListener('click',resetSafety);
document.getElementById('craneSelector')?.addEventListener('click',toggleCraneSelector);
document.getElementById('hardSafetyRestore')?.addEventListener('click',restoreSafetyFault);
document.getElementById('hardSafetyReset')?.addEventListener('click',resetSafety);
document.getElementById('hardCraneSelector')?.addEventListener('click',toggleCraneSelector);
const v8Power=power;
power=function(){if(S.power){v8Power();return}if(!safetyCanStart()){safetyLog('START BLOCKED: '+(safetyModel.fault?safetyFaults[safetyModel.fault].label:opMode==='hard'&&!safetyModel.powerRequested?'Power request is OFF.':safetyModel.latched?'Safety reset is required.':'Crane selector is OFF (2S7.2).'),'e');updateSafetyUi();return}v8Power()};
bPow.onclick=power;if(hardPow)hardPow.onclick=power;
const v8Estop=estop;
estop=function(){v8Estop();if(S.es){safetyModel.fault='estop-panel';safetyModel.latched=true;stopForSafety()}else{if(safetyModel.fault==='estop-panel')safetyModel.fault=null;safetyModel.latched=true;stopForSafety()}updateSafetyUi()};
bEs.onclick=estop;if(hardEs)hardEs.onclick=estop;
const v8Update=update;
update=function(dt){if(!safetyCanStart()&&S.power)stopForSafety();if(!safetyCanStart())S.v={l:0,s:0,h:0};v8Update(dt)};
const v8Reset=reset;
reset=function(){v8Reset();safetyModel={fault:null,latched:true,craneOn:false,relayLatched:true,powerRequested:false};updateSafetyUi()};
bRst.onclick=reset;if(hardRst)hardRst.onclick=reset;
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
   const activeTab=board.querySelector('[data-dbtab].selected')?.dataset.dbtab||tab;
   if($('dbMotionLabel'))$('dbMotionLabel').textContent='COMMAND: '+(labels[k]||'NEUTRAL')+' · '+(enabled?'OUTPUT ENERGIZED':cmd?'INHIBITED':'NO OUTPUT');
   if(activeTab==='control'){
     const isHoist=k==='hu'||k==='hd'||k==='hf', isJib=k==='ju'||k==='jd', isSlew=k==='sl'||k==='sr';
     const ctrlSub=board.querySelector('#dbOemControl [data-oem-control].active')?.dataset.oemControl||'hoist';
     const ctrlTitle=isHoist?'HOISTING · 1A33.1 · SHEET 33':isJib?'JIB / LUFFING · 1A34.1 · SHEET 34':isSlew?'SLEWING · 1A35.1 · SHEET 35':ctrlSub==='jib'?'JIB / LUFFING · 1A34.1 · SHEET 34':ctrlSub==='slew'?'SLEWING · 1A35.1 · SHEET 35':'HOISTING · 1A33.1 · SHEET 33';
     if($('dbCircuitName'))$('dbCircuitName').textContent=ctrlTitle;
     if($('c-output-tag'))$('c-output-tag').textContent=enabled?(fast?'Q1.1.1.4 / FAST VALVE':'Direction output ON'):'Q output: OFF';
     if($('c-coil-tag'))$('c-coil-tag').textContent=enabled?'Coil energized / angezogen':'Coil de-energized / abgefallen';
     if($('c-limit-tag'))$('c-limit-tag').textContent=limit?'Limit reached / Endschalter betätigt':'Normal / contact in normal state';
     ['c-pos','c-neg','c-pot-supply','c-pot-return','c-plc-supply'].forEach(id=>wire(id,cmd?'live':'idle'));
     wire('c-pot-signal',cmd?'live':'idle');wire('c-plc-do',enabled?'live':cmd?'blocked':'idle');wire('c-valve-wire',enabled?'live':cmd?'blocked':'idle');wire('c-valve-return',enabled?'live':'idle');
     wire('c-fast-feed',fast&&enabled?'live':fast?'blocked':'idle');wire('c-fast-return',fast&&enabled?'live':'idle');wire('c-limit-wire',limit?'blocked':'idle');
     device('c-lever',cmd?'on':'');device('c-plc',cmd?'on':'');device('c-output',enabled?'on':cmd?'block':'');device('c-valve',enabled?'on':cmd?'block':'');device('c-fast',fast&&enabled?'on':fast?'block':'');device('c-limit',limit?'block':'');
     if($('dbFoot'))$('dbFoot').textContent=enabled?(fast?'Fast hoisting selected: direction output plus the separate fast-speed branch are highlighted. The fast-speed relay/valve is shown separately from the hook-up direction valve.':'Lever command active: the lever supply/signal wiring, controller output and selected valve coil are highlighted.'):cmd?'Command detected but output inhibited by STOP, E-stop, power state or limit condition.':'Neutral lever: no directional valve coil is energized.';
   } else if(activeTab==='safety'){
     const safetySub=board.querySelector('#dbSafety [data-safety-subtab].active')?.dataset.safetySubtab||'pilot';
     if($('dbCircuitName'))$('dbCircuitName').textContent=safetySub==='estop'?'SAFETY CIRCUIT · EMERGENCY STOP CIRCUIT · SHEET 4':safetySub==='jiblimit'?'SAFETY CIRCUIT · LIMIT SWITCH JIB (WW0–WW7) · SHEET 16':'SAFETY CIRCUIT · PILOT PRINT CARD 1A36.1 · SHEET 36';
     const f=(typeof safetyModel!=='undefined')?safetyModel.fault:null;
     const estop=!!(f&&safetyFaults[f]&&safetyFaults[f].type==='estop');
     if($('dbFoot'))$('dbFoot').textContent=safetySub==='jiblimit'?'OEM sheet 16 shown above: 24 VDC (+1A3_1) feeds jib luffing limit switches WW0–WW7 into PLC digital input module 1A14.1 (I0.0.4.1.0–.7). Luff the jib or attach cargo to watch contacts open/close live.':estop?'OEM sheet 4 shown above: an emergency-stop contact or deck-stop branch is tripped. The cyan current path stops at the opened contact; reset is required.':'OEM sheet 4 shown above: the original series E-stop wiring and separate deck slip-ring branch are displayed. Animated overlays indicate the simulated circuit state without changing the source drawing.';
   } else {
     if($('dbCircuitName'))$('dbCircuitName').textContent='MAIN MOTOR POWER · SHEET 1';
     const ok=!!(S&&S.power&&!S.es);
     ['p-feed1','p-feed2','p-feed3','p-to-contactor','p-motor-wires','p-coupling'].forEach(id=>wire(id,ok?'live':'idle'));
     ['p-breaker','p-contactor','p-motor','p-pump'].forEach(id=>device(id,ok?'on':''));
     if($('dbFoot'))$('dbFoot').textContent=ok?'Main motor power path energized in the training simulation. Directional valve coils remain in the separate 24 V DC control circuit.':'Main motor power path de-energized.';
   }
 }
 const oldRefresh=window.refreshElectrical;
 if(typeof oldRefresh==='function')window.refreshElectrical=function(){oldRefresh();refresh()};
 setInterval(refresh,120);board.addEventListener('click',()=>setTimeout(refresh,0));showTab('control');refresh();
})();

// script[5] — Live Electrical tab status sync (board mounting handled by setMode)
(function(){
 setInterval(syncLedCommand,120);
})();

// script[6] — Sync live electrical command header without switching outer tabs
(function(){
 function check(){
  const label=document.getElementById('dbMotionLabel');
  const status=document.getElementById('ledCommand');
  if(label&&status)status.textContent=label.textContent;
 }
 setInterval(check,100);
})();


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
  // #dbCircuitName and #dbMotionLabel are owned exclusively by script[4] to prevent timer flicker.
  $('dbSupplyLabel').textContent='24 V DC CONTROL · '+(powered?'SUPPLY ENABLED':'DRIVE STOPPED')+(limit?' · LIMIT ACTIVE':'');
  // Keep tab highlighting under the main showTab() handler; do not force Control active.
 }
 // Update while the levers are being moved; do not modify the simulator's own control logic.
 setInterval(refresh,80);
 refresh();
})();

// script[8] (removed: OEM Relay page removed)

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
})();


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
  // #dbSafetyFlowOverlay is updated exclusively by the Sheet 4 v34 runtime below.
  const relay=$('exactSafetyReadout');
  if(relay){
   const label=panel?'2S4.1 control-panel E-stop is OPEN':ladder?'1S4.2 access-ladder E-stop is OPEN':board?'1S4.3 switchboard E-stop is OPEN':deck?'Slip-ring SR8/SR9 deck E-stop branch has dropped relay 1K4.1':'All three series NC E-stop contacts are CLOSED';
   relay.textContent=label+'. '+(isEstop?'Safety relay 1A4.1 is de-energized; downstream safety permissive is removed and reset is required.':safetyModel.latched?'Loop is healthy but reset remains required.':'Loop healthy: monitored input path to 1A4.1 is available.');
  }
 }
 function renderPilot(){
  const supplyAvailable=opMode==='hard'?!!(typeof safetyModel!=='undefined'&&safetyModel.powerRequested):true;
  setPath('pilotSupply24vFlow',supplyAvailable);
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
 document.addEventListener('click',e=>{if(e.target.closest('#safetyReset,#safetyRestore,#craneSelector,[data-safety-fault],#bPow,#bEs,#bRst,#hardSafetyReset,#hardSafetyRestore,#hardCraneSelector,#hardStartPermBtn,[data-hard-safety-fault],#hardPow,#hardEs,#hardRst'))setTimeout(render,0)});
 setInterval(render,100);setTimeout(render,300);render();
})();

// script[13] id="v18SafetyDrawingVisibilityRuntime"
(function(){
  const board=document.getElementById('nmfDraftingBoard');
  const mount=document.getElementById('ledBoardMount');
  const safety=document.getElementById('dbSafety');
  if(!board||!mount||!safety)return;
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

// script[14] id="v19OemControlFlowRuntime" — superseded by src/schematics/oemControlController.ts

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
     const selected=board.querySelector('[data-dbtab].selected')?.dataset.dbtab||'control';
     if(selected==='control'||selected==='safety')show(selected);
   });
 });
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
 // Motor flow & readout are owned exclusively by v32OemSafetyAndMotorRuntime below (prevents conflicting timer toggles).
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
  const isHardTab=String(which||'').startsWith('hard');
  ['control','safety','power'].forEach(k=>{const el=$('db'+k[0].toUpperCase()+k.slice(1));if(el){const on=k===which;el.classList.toggle('hidden',!on);el.style.display=on?'block':'none';el.style.visibility=on?'visible':'hidden';el.style.opacity=on?'1':'0';}});
  const oc=$('dbOemControl'); if(oc){oc.classList.toggle('hidden',which!=='control');oc.style.display=which==='control'?'block':'none';}
  const hs=$('dbHardSheets'); if(hs){hs.classList.toggle('hidden',!isHardTab);hs.style.display=isHardTab?'block':'none';hs.style.visibility=isHardTab?'visible':'hidden';hs.style.opacity=isHardTab?'1':'0';}
  const legacy=$('dbControl'); if(legacy)legacy.classList.add('hidden');
  tabs.forEach(b=>b.classList.toggle('selected',b.dataset.dbtab===which));
  if(isHardTab&&typeof window.__nmfShowHardSheetGroup==='function'){window.__nmfShowHardSheetGroup(which);}
  if(which==='power'){const c=$('dbOemMotorCanvas'),im=$('dbOemMotorImage'),ov=$('dbMotorFlowOverlay');[c,im,ov].forEach(e=>{if(e){e.style.display='block';e.style.visibility='visible';e.style.opacity='1';}});}
 }
 tabs.forEach(b=>b.addEventListener('click',e=>{e.stopImmediatePropagation();show(b.dataset.dbtab);},{capture:true}));
 const open=$('liveElectricalTab'); if(open)open.addEventListener('click',()=>{const selected=board.querySelector('[data-dbtab].selected')?.dataset.dbtab||'control';setTimeout(()=>show(selected),120);},{capture:true});
 window.__nmfV30ShowElectricalTab=show;
 // The motor flow state engine remains tied to the simulator's actual start/stop and safety state.
 const extra=['dbMotorSupplyL1','dbMotorSupplyL2','dbMotorSupplyL3'];
 function syncSupply(){
  const hardPowerOff=opMode==='hard'&&!safetyModel?.powerRequested;
  if(hardPowerOff){
   extra.forEach(id=>{const el=$(id);if(el){el.classList.remove('live','blocked','dead');}});
   return;
  }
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
 const setBlade=(id,closed)=>{const e=$(id);if(!e)return;const x=Number(e.dataset.x||0),y=Number(e.dataset.y||0);e.setAttribute('d',closed?`M${x} ${y-12} L${x} ${y+12}`:`M${x} ${y+12} L${x-8} ${y-12}`);e.classList.toggle('closed',!!closed);e.classList.toggle('open',!closed)};
 // The contact blade coordinates are defined in the OEM sheet's 1458 x 1030 coordinate system.
 const bladeDefs={
  dbMotorMainBlade1:[611.5,472],dbMotorMainBlade2:[636,472],dbMotorMainBlade3:[660.5,472],
  dbMotorDeltaBlade1:[807.5,348],dbMotorDeltaBlade2:[832,348],dbMotorDeltaBlade3:[856.5,348],
  dbMotorStarBlade1:[1003.5,348],dbMotorStarBlade2:[1028,348],dbMotorStarBlade3:[1052.5,348]
 };
 Object.entries(bladeDefs).forEach(([id,[x,y]])=>{const e=$(id);if(e){e.dataset.x=String(x);e.dataset.y=String(y)}});
 function safeState(){
  let safe=true;try{safe=typeof safetyCanStart==='function'?!!safetyCanStart():true}catch(e){}
  const st=(typeof S!=='undefined'?S:(window.S||{}));
  const fault=!!board.querySelector('[data-safety-fault].active');
  return {st,safe:safe&&!fault&&!st.es};
 }
 function safetyRender(){
  // Superseded by the Sheet 4 v34 runtime below (prevents conflicting timer toggles / blinking).
 }
  function motorRender(){
  const {st,safe}=safeState();
  const hardPowerOff=opMode==='hard'&&!safetyModel?.powerRequested;
  const powered=!hardPowerOff&&!!st.power, starting=powered&&!st.es&&safe&&Number(st.start)>0, running=powered&&!st.es&&safe&&!starting;
  const inhibited=!!st.es||!safe;
  const main=powered&&safe&&!st.es;
  // Incoming 440 V / 60 Hz supply (L1, L2, L3): in Hard Mode absent until Power Request is granted.
  ['dbMotorBusL1','dbMotorBusL2','dbMotorBusL3','dbMotorSupplyL1','dbMotorSupplyL2','dbMotorSupplyL3','dbMotorDeltaFeed1','dbMotorDeltaFeed2','dbMotorDeltaFeed3'].forEach(id=>setLive(id,!hardPowerOff,false));
  // Downstream of 1K5.7 (motor U1/V1/W1) is energized only when main contactor 1K5.7 is closed.
  ['dbMotorOut1','dbMotorOut2','dbMotorOut3'].forEach(id=>setLive(id,main,false));
  // Downstream of delta contactor 1K5.8 is energized only in Delta Run stage.
  ['dbMotorDelta1','dbMotorDelta2','dbMotorDelta3','dbMotorDeltaPole1','dbMotorDeltaPole2','dbMotorDeltaPole3'].forEach(id=>setLive(id,running,false));
  // Star-point contactor 1K5.9 branch is energized only during Star Start stage.
  ['dbMotorStar1','dbMotorStar2','dbMotorStar3','dbMotorStarPole1','dbMotorStarPole2','dbMotorStarPole3','dbMotorStarBus'].forEach(id=>setLive(id,starting,false));
  ['dbMotorMainBlade1','dbMotorMainBlade2','dbMotorMainBlade3'].forEach(id=>setBlade(id,main));
  ['dbMotorStarBlade1','dbMotorStarBlade2','dbMotorStarBlade3'].forEach(id=>setBlade(id,starting));
  ['dbMotorDeltaBlade1','dbMotorDeltaBlade2','dbMotorDeltaBlade3'].forEach(id=>setBlade(id,running));
  const read=$('dbMotorReadout');
  if(read){
   if(hardPowerOff)read.textContent='POWER REQUEST OFF · No 440 V main supply flow in Hard Mode. Click Power request to energize the incoming L1/L2/L3 supply.';
   else if(inhibited)read.textContent='START INHIBITED · 440 V L1/L2/L3 supply is live up to 1K5.7 and 1K5.8. Emergency-stop / safety permissive is open; all motor contactors remain OPEN.';
   else if(starting)read.textContent='STAR START · Main contactor 1K5.7 CLOSED; star contactor 1K5.9 CLOSED; delta contactor 1K5.8 OPEN. Animation follows L1/L2/L3 supply, main contactor outputs and star-point branch.';
   else if(running)read.textContent='DELTA RUN · Main contactor 1K5.7 CLOSED; delta contactor 1K5.8 CLOSED; star contactor 1K5.9 OPEN. Animation follows L1/L2/L3 supply, main contactor outputs and delta branch.';
   else read.textContent='MOTOR STOPPED · 440 V L1/L2/L3 supply is live up to 1K5.7 and 1K5.8. Main contactor 1K5.7, delta 1K5.8 and star 1K5.9 are OPEN (no downstream motor flow).';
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
  // In Hard Mode, supply flow is absent until Power Request is granted.
  const supplyAvailable=opMode==='hard'?!!safetyModel.powerRequested:true;
  const deckCoilOn=supplyAvailable&&!deck;
  const deckAuxClosed=deckCoilOn;
  // S12/S22 are DOLD safety inputs fed by the three series NC E-stops. They are independent of the deck SR8/SR9 coil branch.
  const s12InputOK=mainChainOK;
  const s22InputOK=mainChainOK;
  const resetComplete=opMode==='hard'?!anyEstop&&!safetyModel.relayLatched:(!safetyModel.latched&&!safetyModel.relayLatched);
  // In Hard Mode, 1A4.1 activates whenever supply is available and no E-stop is active.
  const relayOn=supplyAvailable&&s12InputOK&&s22InputOK&&deckAuxClosed&&resetComplete&&!anyEstop;
  const releaseContactsClosed=relayOn;

  // Main upper supply (1L1-1T3), lower return (1L2-1T3), DOLD 1A4.1 A1/A2 supply & jumpers, and Motor Full Protection 1A4.2 (A1/A2/T1/T2).
  setFlow('dbEsTopRail',supplyAvailable);
  setFlow('dbEsBottomRail',supplyAvailable);
  setFlow('dbEsDoldSupply',supplyAvailable);
  setFlow('dbEsDoldJumpers',supplyAvailable);
  setFlow('dbEsProtSupply',supplyAvailable);
  setFlow('dbEsProtTherm',supplyAvailable);

  // Main motor contactor 1K5.7 (13-14) feeds switchboard fan 1M4.1 and service hour counter 1P4.1 when main motor is started.
  const motorStarted=!!(typeof S!=='undefined'&&S.power&&!S.es&&!anyEstop);
  setFlow('dbEsFanFeed',supplyAvailable);
  setFlow('dbEsFanLoad',supplyAvailable&&motorStarted);

  // On OEM Sheet 4, DOLD S33 feeds 1K4.1 NO contact (14-13), which feeds the series E-stop loop 2S4.1 -> 1S4.2 -> 1S4.3 -> S12/S22.
  const loopFed=supplyAvailable&&deckAuxClosed;
  setFlow('dbEsDeckAuxFeed',supplyAvailable);
  setFlow('dbEsDeckS33Feed',loopFed);
  setFlow('dbEsFlowA',loopFed);
  setFlow('dbEsFlowB',loopFed&&!panel);
  setFlow('dbEsFlowC',loopFed&&!panel&&!ladder);
  setFlow('dbEsFlowD',loopFed&&mainChainOK);
  setFlow('dbEsFlowS12',loopFed&&s12InputOK);
  setFlow('dbEsFlowS22',loopFed&&s22InputOK);

  // Deck branch: 1L1-1T3 -> 1X2:17 -> SR8 -> NC 21-22 -> SR9 -> 1X2:18 -> 1K4.1 coil -> 1L2-1T3.
  setFlow('dbEsDeckFeed',supplyAvailable);
  setFlow('dbEsDeckToCoil',supplyAvailable&&deckCoilOn);
  setFlow('dbEsDeckCoilReturn',supplyAvailable&&deckCoilOn);
  setFlow('dbEsRelayFlow',false);

  // Mechanically actuate each contact blade on the exact 2105x1488 CAD coordinates.
  setBlade('dbBladePanel',!panel,'M444 268 V312','M444 312 L462 272');
  setBlade('dbBladeLadder',!ladder,'M444 496 V540','M444 540 L462 500');
  setBlade('dbBladeBoard',!board,'M444 636 V680','M444 680 L462 640');
  setBlade('dbBladeDeck',!deck,'M1538 384 V428','M1538 428 L1556 388');
  setBlade('dbBladeDeckAux',deckAuxClosed,'M762 204 V248','M762 248 L744 208');
  setBlade('dbBladeK57',supplyAvailable&&motorStarted,'M1148 204 V248','M1148 248 L1130 208');
  const halo=$('dbK41CoilHalo');if(halo)halo.classList.toggle('live',deckCoilOn);

  // Terminal LEDs represent live conductor state on Sheet 4.
  setTerminal('dbTermPanelA',loopFed);setTerminal('dbTermPanelB',loopFed&&!panel);
  setTerminal('dbTermLadderA',loopFed&&!panel);setTerminal('dbTermLadderB',loopFed&&!panel&&!ladder);
  setTerminal('dbTermBoardA',loopFed&&!panel&&!ladder);setTerminal('dbTermBoardB',loopFed&&mainChainOK);
  setTerminal('dbTermDeckA',supplyAvailable);setTerminal('dbTermDeckB',deckCoilOn);
  setTerminal('dbTermDeckAuxA',loopFed);setTerminal('dbTermDeckAuxB',supplyAvailable);
  setTerminal('dbTermK57A',supplyAvailable);setTerminal('dbTermK57B',motorStarted);
  setTerminal('dbTermS12',loopFed&&s12InputOK);setTerminal('dbTermS22',loopFed&&s22InputOK);setTerminal('dbTermS33',supplyAvailable);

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
 document.addEventListener('click',e=>{if(e.target.closest('#safetyReset,#safetyRestore,#craneSelector,[data-safety-fault],#bPow,#bEs,#bRst,#hardSafetyReset,#hardSafetyRestore,#hardCraneSelector,#hardStartPermBtn,[data-hard-safety-fault],#hardPow,#hardEs,#hardRst'))setTimeout(render,0)});
 document.addEventListener('change',e=>{if(e.target.closest('[data-safety-fault]'))setTimeout(render,0)});
 setInterval(render,70);
 render();
})();

// script[20] (removed: OEM Relay and 28 V DC Rectifier pages removed)

// Live Sheet 16 Jib Limit Switch (WW0–WW7 / 1A14.1) schematic overlay updater
const JL_COLS=[141,270,399,528,656,785,914,1043];
function updateJibLimitOverlay(r,m,swl,lim){
 const overlay=document.getElementById('dbJibLimitFlowOverlay');
 if(!overlay)return;
 const has24v=opMode==='hard'?!!safetyModel?.powerRequested:true;
 const topRail=document.getElementById('dbJlTopRail'),bus=document.getElementById('dbJlBus');
 if(topRail){topRail.classList.toggle('live',has24v);topRail.classList.remove('dead');}
 if(bus){bus.classList.toggle('live',has24v);bus.classList.remove('dead');}
 const st=S.ww||wwStates(r,S.a);
 const vals=[st.WW0,st.WW1,st.WW2,st.WW3,0,st.WW5,st.WW6,st.WW7];
 for(let i=0;i<8;i++){
  const closed=vals[i]===1,x=JL_COLS[i];
  const feed=document.getElementById('dbJlFeed'+i);
  const out=document.getElementById('dbJlOut'+i);
  const blade=document.getElementById('dbJlBlade'+i);
  const term=document.getElementById('dbJlTerm'+i);
  if(feed){feed.classList.toggle('live',has24v);feed.classList.remove('dead');}
  if(out){out.classList.toggle('live',has24v&&closed);out.classList.toggle('dead',has24v&&!closed&&i!==4);}
  if(blade){
   blade.classList.toggle('closed',closed);
   blade.classList.toggle('open',!closed);
   blade.setAttribute('d',closed?`M${x} 223 V234`:`M${x} 234 L${x-10} 222`);
  }
  if(term){term.classList.toggle('live',has24v&&closed);term.classList.toggle('dead',has24v&&!closed&&i!==4);}
 }
 const setTxt=(id,txt)=>{const el=document.getElementById(id);if(el)el.textContent=txt;};
 setTxt('dbJlLiveEnvelope',`${r.toFixed(1)} m (${S.a.toFixed(1)}°) · ${m.toFixed(1)} t (SWL ${swl} t)`);
 setTxt('dbJlStat0',st.WW0?'1 · OPERATING':'0 · PARKED (0°)');
 setTxt('dbJlStat1',st.WW1?'1 · INSIDE 29.5 m':'0 · AT/BEYOND 29.5 m');
 setTxt('dbJlStat2',st.WW2?'1 · INSIDE 26.5 m (45 t)':'0 · AT/BEYOND 26.5 m (40 t)');
 setTxt('dbJlStat3',st.WW3?'1 · INSIDE 24.0 m':'0 · AT/BEYOND 24.0 m');
 setTxt('dbJlStat5',st.WW5?'1 · FULL SPEED (> 6.0 m)':'0 · SLOW ZONE (≤ 6.0 m)');
 setTxt('dbJlStat6',st.WW6?'1 · OUTSIDE 4.0 m (45 t)':'0 · AT/INSIDE 4.0 m (40 t)');
 setTxt('dbJlStat7',st.WW7?'1 · OUTSIDE 3.5 m':'0 · AT 3.5 m MIN LIMIT');
}

// script[21] & script[22] — Safety Circuit sub-tabs (Pilot Print Card 1A36.1, Emergency Stop Sheet 4, Limit Switch Jib Sheet 16)
(function(){
  let activeSubtab='pilot';
  function applySafetySubtab(which){
    activeSubtab=which==='estop'?'estop':which==='jiblimit'?'jiblimit':'pilot';
    const safetyPanel=document.getElementById('dbSafety');
    const pilotCard=document.getElementById('pilotCardPanel');
    const estopPanel=document.getElementById('dbSafetyEstopPanel');
    const jibLimitPanel=document.getElementById('dbSafetyJibLimitPanel');
    if(!safetyPanel) return;
    if(pilotCard) pilotCard.classList.toggle('hidden',activeSubtab!=='pilot');
    if(estopPanel) estopPanel.classList.toggle('hidden',activeSubtab!=='estop');
    if(jibLimitPanel) jibLimitPanel.classList.toggle('hidden',activeSubtab!=='jiblimit');
    safetyPanel.querySelectorAll('[data-safety-subtab]').forEach(btn=>{
      const on=btn.dataset.safetySubtab===activeSubtab;
      btn.classList.toggle('active',on);
      btn.setAttribute('aria-selected',on?'true':'false');
    });
    const activePanel=activeSubtab==='estop'?estopPanel:activeSubtab==='jiblimit'?jibLimitPanel:null;
    if(activePanel){
      const img=activePanel.querySelector('.db-oem-sheet-img');
      if(img){img.style.display='block';img.style.visibility='visible';img.style.opacity='1';}
    }
  }
  function setupSafetySubtabs(){
    const safetyPanel=document.getElementById('dbSafety');
    const pilotCard=document.getElementById('pilotCardPanel');
    const estopPanel=document.getElementById('dbSafetyEstopPanel');
    if(!safetyPanel || !pilotCard) return;

    const tab=document.querySelector('.db-tabs [data-dbtab="safety"]');
    if(tab) tab.textContent='SAFETY CIRCUIT';

    const heading=safetyPanel.querySelector('.db-oem-sheet-head b');
    if(heading) heading.textContent='EMERGENCY STOP CIRCUIT · OEM DRAWING 824-0700-141 (4) · SHEET 4';

    const meta=safetyPanel.querySelector('.db-oem-sheet-head span');
    if(meta) meta.textContent='Original emergency-stop wiring geometry and DIN symbols preserved · 230 V AC / 60 Hz';

    if(estopPanel && pilotCard.parentElement !== safetyPanel){
      safetyPanel.insertBefore(pilotCard, estopPanel);
    }else if(estopPanel && pilotCard.nextElementSibling !== estopPanel){
      safetyPanel.insertBefore(pilotCard, estopPanel);
    }
    pilotCard.setAttribute('role','tabpanel');

    if(!safetyPanel.dataset.safetySubtabsBound){
      safetyPanel.dataset.safetySubtabsBound='1';
      safetyPanel.querySelectorAll('[data-safety-subtab]').forEach(btn=>{
        btn.addEventListener('click',()=>applySafetySubtab(btn.dataset.safetySubtab));
      });
    }

    applySafetySubtab(activeSubtab);
  }
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',setupSafetySubtabs,{once:true});
  }else setupSafetySubtabs();
  window.addEventListener('load',setupSafetySubtabs,{once:true});
})();


  // Periodic lightweight Zustand telemetry sync from live crane state
  window.setInterval(() => {
    try {
      simulatorStore.getState().patchCrane({
        powered: Boolean(S?.power),
        estop: Boolean(S?.es || window.estop),
        slewDeg: Number((S?.th ?? 0).toFixed(1)),
        luffDeg: Number((S?.a ?? 45).toFixed(1)),
        radiusM: Number(R(S?.a ?? 45).toFixed(1)),
        loadT: Number((S?.c?.m ?? 0).toFixed(1)),
        hookHeightM: Number((S?.z ?? 12).toFixed(1)),
      });
    } catch {
      // Ignore before first frame
    }
  }, 250);
}
