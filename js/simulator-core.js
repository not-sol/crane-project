/* ==========================================================================
   NMF DKII 3D Marine Crane Simulator Core (Three.js, Physics, CC3000, Safety)
   ========================================================================== */

// script[2] 
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), D=Math.PI/180;
// NMF DKII training geometry. OEM radius stages are documented; angle geometry is illustrative until calibrated against the mechanical manual.
const P={swl:40,swlGrab:10,L:27.8,piv:11,off:2.2,aMin:11.2,aMax:87.3,luff:(87.3-11.2)/90,slew:0.8*6,hHi:30/60,hLo:15/60,hiLimitT:0,Mmax:0,rMin:3.5,rMax:29.5,motorKW:185}; // 40 t / 29.5 m and 45 t / 26.5 m nameplate classes; speeds illustrative
const initCargo=()=>[
 {n:"Container",m:12,x:-7,y:18,w:6,d:2.6,h:2.6,c:"#4aa3df"},
 {n:"Steel coil",m:28,x:-8,y:-12,w:3.4,d:3.4,h:2,c:"#c98a4a"},
 {n:"Module",m:38,x:6,y:24,w:5,d:4,h:3,c:"#46c27a"},
 {n:"Overload test",m:52,x:-4,y:-28,w:5,d:5,h:3,c:"#e5484d"}].map(o=>(o.z=0,o));
const zones=[[25,-12],[25,0],[25,12]];
let S,cargo,flags={};
function reset(){S={power:false,start:0,es:false,hs:true,grab:false,a:30,th:0,z:8,v:{l:0,s:0,h:0},oil:38,hours:0,c:null,kw:0,block:""};cargo=initCargo();flags={};
 const l=document.getElementById('log');l.innerHTML='';log("Ready. Start the motor (P) to begin.","k");}
function log(t,k=""){const l=document.getElementById('log'),d=document.createElement('div');d.className=k;d.textContent=new Date().toLocaleTimeString()+"  "+t;l.appendChild(d);l.scrollTop=l.scrollHeight}
function flag(n,c,t,k="w"){if(c&&!flags[n])log(t,k);flags[n]=c}
// geometry
const R=a=>P.off+P.L*Math.cos(a*D), tipZ=a=>P.piv+P.L*Math.sin(a*D);
const pos=(r,th)=>[r*Math.sin(th*D),r*Math.cos(th*D)];
function ground(x,y){if(Math.abs(x)<=14&&Math.abs(y)<=45)return 0;if(x>=16&&x<=34&&Math.abs(y)<=25)return -3;return -6}
function support(x,y,ex){let g=ground(x,y);for(const k of cargo){if(k===ex)continue;if(Math.abs(x-k.x)<k.w/2&&Math.abs(y-k.y)<k.d/2)g=Math.max(g,k.z+k.h)}return g}
function floorAt(x,y){return S.c?support(x,y,S.c)+S.c.h+1.5:support(x,y)+0.5}
// input
const keys=new Set(),pad={l:0,s:0,h:0};
function inp(){const k=c=>keys.has(c)?1:0;return{l:clamp(k('KeyW')-k('KeyS')+pad.l,-1,1),s:clamp(k('ArrowRight')-k('ArrowLeft')+pad.s,-1,1),h:clamp(k('ArrowUp')-k('ArrowDown')+pad.h,-1,1)}}
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code=='Space'){e.preventDefault();attach()}else if(e.code=='KeyP')power();else if(e.code=='KeyH')toggleHs();else if(e.code=='Escape')estop();else{if(e.code.startsWith('Arrow'))e.preventDefault();keys.add(e.code)}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
const sticks=[];
function makeStick(id,ax,map){const el=document.getElementById(id),xy=ax=='xy';
 el.innerHTML='<svg viewBox="0 0 150 150" width="150" height="150" style="touch-action:none;cursor:grab">'+(xy?'<circle cx="75" cy="75" r="68" class="sb"/><text class="st" x="75" y="14">Hoist up</text><text class="st" x="75" y="144">Hoist down</text><text class="st" x="22" y="78">Slew L</text><text class="st" x="128" y="78">Slew R</text>':'<rect x="52" y="4" width="46" height="142" rx="23" class="sb"/><text class="st" x="75" y="20">Luff in</text><text class="st" x="75" y="140">Luff out</text>')+'<line class="sl" x1="75" y1="75" x2="75" y2="75"/><circle class="kn" cx="75" cy="75" r="15"/></svg>';
 const svg=el.firstChild,ln=svg.querySelector('line'),kn=svg.querySelector('.kn'),M=52;
 const mv=e=>{const r=svg.getBoundingClientRect(),k=150/r.width;let dx=xy?(e.clientX-r.left)*k-75:0,dy=(e.clientY-r.top)*k-75;
  const L=Math.hypot(dx,dy);if(L>M){dx*=M/L;dy*=M/L}
  const f=v=>Math.abs(v)<0.06?0:v;if(map[0])pad[map[0]]=f(dx/M);if(map[1])pad[map[1]]=f(-dy/M)};
 svg.addEventListener('pointerdown',e=>{svg.setPointerCapture(e.pointerId);svg.style.cursor='grabbing';mv(e)});
 svg.addEventListener('pointermove',e=>{if(svg.hasPointerCapture(e.pointerId))mv(e)});
 const up=()=>{svg.style.cursor='grab';map.forEach(m=>{if(m)pad[m]=0})};
 ['pointerup','pointercancel'].forEach(ev=>svg.addEventListener(ev,up));
 sticks.push(I=>{const vx=map[0]?I[map[0]]:0,vy=map[1]?I[map[1]]:0,x=75+vx*M,y=75-vy*M;ln.setAttribute('x2',x);ln.setAttribute('y2',y);kn.setAttribute('cx',x);kn.setAttribute('cy',y)})}
makeStick('stL','xy',['s','h']);makeStick('stR','y',[null,'l']);
function power(){if(S.es){log("Release the emergency stop first.","e");return}S.power=!S.power;S.start=S.power?3:0;log(S.power?"Main motor starting (Y/Δ start, 3 s)…":"Main motor stopped.",S.power?"":"w")}
function estop(){S.es=!S.es;if(S.es){S.power=false;S.start=0;S.v={l:0,s:0,h:0};log("EMERGENCY STOP. Motor off, brakes applied.","e")}else log("Emergency stop released. Restart motor.","k")}
function toggleHs(){S.hs=!S.hs;log("Hoist speed: "+(S.hs?"high (up to 20 t)":"low"))}
function attach(){
 const [hx,hy]=pos(R(S.a),S.th);
 if(S.c){const c=S.c;if(S.z-floorAt(hx,hy)>0.4){log("Lower the cargo to the surface before releasing.","w");return}
  c.z=support(c.x,c.y,c);log(c.n+" ("+c.m+" t) landed.","k");S.c=null;return}
 for(const k of cargo){if(Math.abs(hx-k.x)<k.w/2+0.8&&Math.abs(hy-k.y)<k.d/2+0.8){
   if(S.z-(support(hx,hy)+0.5)>0.4){log("Lower the hook onto the "+k.n.toLowerCase()+" first.","w");return}
   S.c=k;log("Slung "+k.n+" ("+k.m+" t).","k");return}}
 log("No cargo under the hook.","w")}
bPow.onclick=power;bEs.onclick=estop;bHs.onclick=toggleHs;bAtt.onclick=attach;bRst.onclick=reset;
bMode.onclick=()=>{if(S.c){log("Land the cargo before changing mode.","w");return}S.grab=!S.grab;log("Hook block: "+(S.grab?"light duty, 10 t (second line of the load diagram)":"main, 40 t, 4-fall"))};
// simulation
function ramp(v,t,rate,dt){const mx=rate/1.2*dt;return v+clamp(t-v,-mx,mx)}
function update(dt){
 if(S.power&&S.start>0)S.start-=dt;
 const ready=S.power&&!S.es&&S.start<=0, I=inp();
 const m=S.c?S.c.m:0, swl=S.grab?P.swlGrab:P.swl, ratio=m/swl, over=ratio>1, cut=ratio>1.1;
 if(S.oil>75)flags.oilc=true;if(S.oil<65)flags.oilc=false;
 const hot=flags.oilc;flag("hot",hot,"Cut-out: oil temperature too high. Wait for cooling.","e");
 const go=ready&&!hot, hs=(S.hs?P.hHi:P.hLo)*(1-0.6*Math.min(1,ratio));
 let tl=go?I.l*P.luff:0,ts=go?I.s*P.slew:0,th=go?I.h*hs:0;
 if(cut){if(th>0)th=0;if(tl<0)tl=0}
 flag("ovl",over,"Overload: "+m+" t exceeds SWL "+swl+" t.","e");
 flag("cut",cut&&I.h>0&&go,"Overload cut-out: hoist up and luff out are blocked. Land the cargo.","e");
 const v=S.v;v.l=ramp(v.l,tl,P.luff,dt);v.s=ramp(v.s,ts,P.slew,dt);v.h=ramp(v.h,th,hs,dt);
 if(S.es||!ready){v.l=v.s=v.h=0}
 S.block="";
 // luffing (level luffing: hook height stays constant)
 if(v.l){let na=S.a+v.l*dt;
  if(na>P.aMax){na=P.aMax;v.l=0;S.block="Min radius limit";flag("rmin",true,"Limit: minimum radius 5 m.")}
  else if(na<P.aMin){na=P.aMin;v.l=0;S.block="Max radius limit";flag("rmax",true,"Limit: maximum radius 36 m.")}
  else{flags.rmin=flags.rmax=false}
  const [x,y]=pos(R(na),S.th);
  if(na<S.a&&S.z>tipZ(na)-2.5){na=S.a;v.l=0;S.block="Hook block / jib head";flag("hb",true,"Limit: hook block would touch jib head. Lower the hook.")}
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
const sc=document.getElementById('side'),cx=sc.getContext('2d'),pc=document.getElementById('plan'),px=pc.getContext('2d');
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
 // limit marks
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
 const c=px,K=3.4,o=150;c.clearRect(0,0,300,300);c.fillStyle="#0e1a24";c.fillRect(0,0,300,300);
 const T=(x,y)=>[o+x*K,o-y*K];
 c.fillStyle="#17435f";c.fillRect(0,0,300,300);
 let[a,b]=T(-14,45);c.fillStyle="#4a5560";c.fillRect(a,b,28*K,90*K);
 [a,b]=T(16,25);c.fillStyle="#6b4e2f";c.fillRect(a,b,18*K,50*K);
 c.setLineDash([3,3]);c.strokeStyle="#46c27a";for(const z of zones){[a,b]=T(z[0]-4,z[1]+4);c.strokeRect(a,b,8*K,8*K)}c.setLineDash([]);
 c.strokeStyle="#ffffff44";for(const r of[P.rMin,P.rMax]){c.beginPath();c.arc(o,o,r*K,0,7);c.stroke()}
 for(const k of cargo){[a,b]=T(k.x-k.w/2,k.y+k.d/2);c.fillStyle=k.c;c.fillRect(a,b,k.w*K,k.d*K)}
 const r=R(S.a),[hx,hy]=pos(r,S.th),[ex,ey]=T(hx,hy);
 c.strokeStyle="#f2b134";c.lineWidth=3;c.beginPath();c.moveTo(o,o);c.lineTo(ex,ey);c.stroke();c.lineWidth=1;
 c.fillStyle="#fff";c.beginPath();c.arc(ex,ey,4,0,7);c.fill();
 c.fillStyle="#d8dde0";c.beginPath();c.arc(o,o,5,0,7);c.fill();
}
const lampDefs=[["POWER",s=>S.power&&S.start<=0?"on":S.power?"am":""],["Brakes set",s=>Math.abs(S.v.l)+Math.abs(S.v.s)+Math.abs(S.v.h)<1e-4?"on":""],["Overload",s=>S.c&&S.c.m>(S.grab?10:40)?"al":""],["Limit / cut-out",s=>S.block||flags.oilc||flags.cut?"am":""],["E-stop",s=>S.es?"al":""]];
const disp=document.getElementById('disp'),lamps=document.getElementById('lamps');
disp.innerHTML=["load","swl","rad","hgt","slew","luff","hspd","moment","oil","kw"].map(i=>`<div class="m" id="m_${i}"><small></small><b></b></div>`).join('');
lamps.innerHTML=lampDefs.map(l=>`<span class="lamp">${l[0]}</span>`).join('');
function hud(){
 const I=inp();sticks.forEach(f=>f(I));
 const m=S.c?S.c.m:0,swl=S.grab?10:40,r=R(S.a),mp=m*r/(40*29.5)*100,hs=S.v.h*60;
 const set=(i,l,v,w)=>{const e=document.getElementById("m_"+i);e.children[0].textContent=l;e.children[1].textContent=v;e.classList.toggle("w",!!w)};
 set("load","Load",m.toFixed(1)+" t",m>swl);set("swl","SWL",swl+" t");set("rad","Radius",r.toFixed(1)+" m");
 set("hgt","Hook height",S.z.toFixed(1)+" m");set("slew","Slew angle",((S.th%360+360)%360).toFixed(0)+"°");
 set("luff","Luff angle",S.a.toFixed(1)+"°");set("hspd","Hoist speed",hs.toFixed(0)+" m/min");
 set("moment","Load moment",mp.toFixed(0)+" %",mp>100);set("oil","Oil temp",S.oil.toFixed(0)+" °C",S.oil>65);set("kw","Motor load",S.kw.toFixed(0)+" kW");
 ov.innerHTML="RADIUS "+r.toFixed(1)+" m<br>HOOK H "+S.z.toFixed(1)+" m<br>BEARING "+((S.th%360+360)%360).toFixed(0)+"°<br>LOAD "+m.toFixed(0)+" / "+swl+" t";
 [...lamps.children].forEach((e,i)=>{e.className="lamp "+lampDefs[i][1]()});
 bPow.textContent=S.power?"Stop motor (P)":"Start motor (P)";bPow.classList.toggle("act",S.power);bEs.classList.toggle("act",S.es);
 bHs.textContent="Speed: "+(S.hs?"high (H)":"low (H)");bMode.textContent="Hook: "+(S.grab?"10 t":"40 t");
 const on=cargo.filter(k=>k.x>=16&&k.x<=34&&Math.abs(k.y)<=25&&k!==S.c).length;
 document.getElementById('mission').textContent="On barge: "+on+" of "+cargo.length+" · Running hours: "+S.hours.toFixed(3)+" h"+(on==cargo.length?" · Task complete":"");
}

// ---------- 3D view (Three.js) ----------
let mode='gl',GL=null,camV='orbit',cam={az:0.7,el:0.3,d:95};
function setMode(m){mode=m;gl.style.display=m=='gl'?'block':'none';side.style.display=m=='side'?'block':'none';sig.style.display=m=='sig'?'block':'none';camBtns.style.display=m=='gl'?'flex':'none';sigBtns.style.display=m=='sig'?'flex':'none';ov.style.display=m=='sig'?'none':'block';vGL.classList.toggle('act',m=='gl');vSide.classList.toggle('act',m=='side');vSig.classList.toggle('act',m=='sig');if(typeof syncSig=='function')syncSig()}
vGL.onclick=()=>setMode(GL?'gl':'side');vSide.onclick=()=>setMode('side');vSig.onclick=()=>setMode('sig');
camBtns.querySelectorAll('button[data-v]').forEach(b=>b.onclick=()=>{const v=b.dataset.v;camV=v=='cabin'?'cabin':'orbit';if(v=='top'){cam.el=1.5;cam.d=110}if(v=='orbit'){cam.az=0.7;cam.el=0.35;cam.d=85}});
function build3D(){
 if(typeof THREE==='undefined'){log("3D library could not load (internet needed). Using side view.","w");setMode('side');return}
 const T=THREE,cv=document.getElementById('gl'),V=(x,y,z)=>new T.Vector3(x,y,z),C=h=>new T.Color(h).convertSRGBToLinear();
 const r=new T.WebGLRenderer({canvas:cv,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(700,520,false);
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;
 const scn=new T.Scene();scn.fog=new T.Fog(C(0xbcd6e8),170,700);
 const cm=new T.PerspectiveCamera(50,700/520,0.5,1800);
 const tex=(w,h,fn,enc)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=enc||T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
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
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const dx=H(i+1,j)-H(i-1,j),dy=H(i,j+1)-H(i,j-1),l=Math.hypot(dx*.7,dy*.7,1),o=(j*w+i)*4;id.data[o]=(-dx*.7/l*.5+.5)*255;id.data[o+1]=(-dy*.7/l*.5+.5)*255;id.data[o+2]=(1/l*.5+.5)*255;id.data[o+3]=255}x.putImageData(id,0,0)},T.LinearEncoding);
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
 const ribs=tex(64,64,x=>{x.fillStyle='#808080';x.fillRect(0,0,64,64);for(let i=0;i<64;i+=8){x.fillStyle='#fff';x.fillRect(i,0,4,64)}},T.LinearEncoding);ribs.repeat.set(2,1);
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
 box(1.8,1.2,0.05,mat(0x08182a,{metalness:1,roughness:.04,transparent:true,opacity:.88}),-3.5,9.9,-2.63,cg);glowAt(0xaee8ff,3,-3.5,9.8,-1.4,cg);
 const bmat=led(0xff2030,[]),bea=box(.5,.5,.5,bmat,0,18.5,2.2,cg);glowAt(0xff2030,5,0,18.5,2.2,cg);
 const jg=new T.Group();jg.position.set(0,P.piv,-P.off);cg.add(jg);
 const jgeo=new T.CylinderGeometry(0.55,0.95,P.L,4,1);jgeo.rotateY(Math.PI/4);jgeo.rotateX(-Math.PI/2);
 const jm=new T.Mesh(jgeo,paint(0xffc400,{roughness:.32}));jm.position.z=-P.L/2;add(jm,jg);
 const js=box(0.06,0.06,P.L*0.92,cyan,0,0.57,-P.L*0.5,jg);js.rotation.x=-0.0102;
 box(1.6,1.4,1.6,mat(0x3a3f44,{metalness:.6}),0,0.3,-P.L,jg);const sv=new T.Mesh(new T.CylinderGeometry(0.75,0.75,0.5,16),mat(0x222222,{metalness:.7}));sv.rotation.z=Math.PI/2;sv.position.set(0,0.95,-P.L-0.2);jg.add(sv);
 box(0.6,0.35,0.6,led(0xffffee,EMw),0,-0.5,-P.L-0.6,jg);glowAt(0xfff3d0,7,0,-0.5,-P.L-0.6,jg);
 tag(6,0.9,0.64,0,-8,Math.PI/2,jg);tag(6,0.9,-0.64,0,-8,-Math.PI/2,jg);
 const cyls=[-1.1,1.1].map(x=>({x,body:cyl(0.3,mat(0x5d666d,{metalness:.6,roughness:.4}),null,10),rod:cyl(0.18,mat(0xdfe5ea,{metalness:.95,roughness:.15}),null,10)}));
 const wire=mat(0x1a1a1a,{metalness:.6,roughness:.5}),rope=cyl(0.04,wire),falls=[0,1,2,3].map(()=>cyl(0.04,wire));
 const hb=new T.Group();scn.add(hb);box(1.1,1.3,0.8,paint(0xffc400),0,0.9,0,hb);box(0.9,0.05,0.05,cyan,0,0.9,0.43,hb);const hookM=mat(0xb8bec3,{metalness:.8,roughness:.3});const hh=new T.Mesh(new T.BoxGeometry(0.4,0.9,0.4),hookM);hh.position.y=-0.1;hh.castShadow=true;hb.add(hh);
 const sl=[0,1,2,3].map(()=>cyl(0.04,0xdddddd));
 // ---- cargo + AR labels
 const label=k=>{const t=tex(256,80,x=>{x.fillStyle='rgba(4,12,20,.78)';x.fillRect(0,0,256,80);x.strokeStyle=k.m>P.swl*1.1?'#ff4d5a':'#35e0ff';x.lineWidth=4;x.strokeRect(2,2,252,76);x.fillStyle='#e6fbff';x.font='bold 30px sans-serif';x.fillText(k.n,14,36);x.fillStyle=k.m>P.swl?'#ff9aa2':'#35e0ff';x.font='26px monospace';x.fillText(k.m+' t',14,68)});
  const s2=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true,fog:false}));s2.scale.set(8,2.5,1);s2.renderOrder=10;scn.add(s2);return s2};
 const cargo0=initCargo();
 const cmesh=cargo0.map((k,i)=>{let m;if(i==1)m=new T.Mesh(new T.CylinderGeometry(1.7,1.7,k.h,32),mat(0xa9b0b5,{metalness:.85,roughness:.28}));else{m=new T.Mesh(new T.BoxGeometry(k.w,k.h,k.d),mat(new T.Color(k.c).getHex(),{roughness:.5,metalness:.4,bumpMap:i==0?ribs:null,bumpScale:1.5}));m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry),new T.LineBasicMaterial({color:C(0x0a0a0a)})))}add(m);return m});
 const labs=cargo0.map(label);
 // ---- holographic overlay
 const holo=new T.Group();scn.add(holo);
 [[P.rMin,1],[10,.45],[20,.45],[P.rMax,1]].forEach(a=>{const m=new T.Mesh(new T.RingGeometry(a[0]-.08,a[0]+.08,128),add3(0,0x35e0ff,.4*a[1]));m.rotation.x=-Math.PI/2;m.position.y=.08;holo.add(m)});
 {const pts=[];for(let a=0;a<360;a+=15){const q=a*D;pts.push(P.rMin*Math.sin(q),.08,-P.rMin*Math.cos(q),P.rMax*Math.sin(q),.08,-P.rMax*Math.cos(q))}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));holo.add(new T.LineSegments(g,new T.LineBasicMaterial({color:C(0x35e0ff),transparent:true,opacity:.14,blending:T.AdditiveBlending,depthWrite:false,fog:false})))}
 const plumb=new T.Mesh(new T.CylinderGeometry(0.035,0.035,1,6),add3(0,0x35e0ff,.75));scn.add(plumb);
 const mark=new T.Mesh(new T.RingGeometry(0.9,1.1,40),add3(0,0x35e0ff,.95));mark.rotation.x=-Math.PI/2;scn.add(mark);
 const setNight=n=>{GL.night=n;skyM.material.map=n?nightTex:dayTex;skyM.material.needsUpdate=true;scn.environment=n?envNight:envDay;scn.fog.color.copy(C(n?0x0a1322:0xbcd6e8));scn.fog.near=n?60:170;scn.fog.far=n?520:700;
  hemi.intensity=n?.2:.75;hemi.color.copy(C(n?0x5a78b0:0xdfeeff));dl.intensity=n?.28:1.1;dl.color.copy(C(n?0x8fa8e0:0xfff4e0));r.toneMappingExposure=n?1.25:1;
  spot.intensity=n?3.2:0;pls.forEach(p=>p.intensity=n?1.5:0);EMc.forEach(m=>m.emissiveIntensity=n?3.2:1.2);EMw.forEach(m=>m.emissiveIntensity=n?2.6:.12);GLOWS.forEach(g=>g.material.opacity=g.userData.o*(n?1:.19))};
 GL={T,V,C,r,scn,cm,cg,jg,hb,hookM,falls,rope,cyls,sl,cmesh,labs,wt,nrm,zones3,holo,plumb,mark,spot,bmat,setNight,night:false,f:0};
 bNight.onclick=()=>{setNight(!GL.night);bNight.textContent=GL.night?"Day":"Night";bNight.classList.toggle('act',GL.night)};
 bHolo.onclick=()=>{holo.visible=!holo.visible;bHolo.classList.toggle('act',holo.visible)};
 let dr=null;
 cv.addEventListener('pointerdown',e=>{dr=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing'});
 cv.addEventListener('pointermove',e=>{if(!dr)return;if(camV=='orbit'){cam.az-=(e.clientX-dr[0])*0.006;cam.el=clamp(cam.el+(e.clientY-dr[1])*0.006,-0.05,1.5)}dr=[e.clientX,e.clientY]});
 ['pointerup','pointercancel'].forEach(ev=>cv.addEventListener(ev,()=>{dr=null;cv.style.cursor='grab'}));
 cv.addEventListener('wheel',e=>{e.preventDefault();cam.d=clamp(cam.d*(1+Math.sign(e.deltaY)*0.1),25,260)},{passive:false});
}
function render3D(){
 if(!GL)return;const{V,C,r,scn,cm,cg,jg,hb,hookM,falls,rope,cyls,sl,cmesh,labs,wt,nrm,zones3,plumb,mark,spot,bmat}=GL;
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
 const gz=support(hx,hy,S.c),swl=S.grab?P.swlGrab:P.swl,under=!S.c&&cargo.some(k=>Math.abs(hx-k.x)<k.w/2+.8&&Math.abs(hy-k.y)<k.d/2+.8),onZ=S.c&&zones.some(z=>Math.abs(hx-z[0])<4&&Math.abs(hy-z[1])<4);
 const mc2=C(S.c&&S.c.m>swl?0xff4d5a:(under||onZ)?0x46ff9a:0x35e0ff);plumb.material.color.copy(mc2);mark.material.color.copy(mc2);
 link(plumb,V(hx,S.z-0.5,-hy),V(hx,gz+0.03,-hy));mark.position.set(hx,gz+0.05,-hy);mark.scale.setScalar(1+0.18*Math.sin(t*4));
 zones3.forEach((z,i)=>{const occ=cargo.some(k=>k!==S.c&&Math.abs(k.x-zones[i][0])<4.5&&Math.abs(k.y-zones[i][1])<4.5);const c2=C(occ?0x46ff9a:0x35e0ff);z.pm.color.copy(c2);z.bm.color.copy(c2);z.pm.opacity=.6+.25*Math.sin(t*2.5+i);z.bm.opacity=.06+.04*Math.sin(t*2.5+i)});
 bmat.emissiveIntensity=Math.sin(t*5)>0?3:.2;
 spot.position.copy(jg.localToWorld(V(0,-0.5,-P.L-0.6)));spot.target.position.copy(hk);
 const wp=wt.geometry.attributes.position;for(let i=0;i<wp.count;i++){const x=wp.getX(i),y=wp.getY(i);wp.setZ(i,0.2*Math.sin(x*.045+t*.9)+0.12*Math.sin(y*.06+t*1.2)+0.08*Math.sin((x+y)*.11+t*1.7))}
 wp.needsUpdate=true;if((GL.f++)%4==0)wt.geometry.computeVertexNormals();nrm.offset.set(t*.006,t*.003);
 if(camV=='cabin'){cm.fov=62;cm.updateProjectionMatrix();cm.position.copy(cg.localToWorld(V(-3.5,10.3,-1.8)));cm.up.set(0,1,0);cm.lookAt(hk)}
 else{if(cm.fov!=50){cm.fov=50;cm.updateProjectionMatrix()}const tg=V(6,9,-4),ce=Math.cos(cam.el);
  cm.position.set(tg.x+cam.d*ce*Math.sin(cam.az),tg.y+cam.d*Math.sin(cam.el),tg.z+cam.d*ce*Math.cos(cam.az));cm.up.set(0,1,0);cm.lookAt(tg)}
 r.render(scn,cm);
}

// ---------- Signalman (standard crane hand signals) ----------
const sg=document.getElementById('sig').getContext('2d'),mg=document.getElementById('sigMini'),mc=mg.getContext('2d'),sb=document.getElementById('sigBtns');
let sigSel='hoist',live=false;
const UP=[0,-1],DN=[0,1],LF=[-1,0],RT=[1,0],REST={A:{t:[-75,160],h:'fist'},B:{t:[75,160],h:'fist'}};
const SIGS={
 hoist:{n:"Hoist",c:"Hoist up (↑)",d:"Forearm vertical, forefinger pointing up, hand moves in a small horizontal circle.",f:t=>({A:{t:[-145+Math.cos(t*5)*14,-85+Math.sin(t*5)*5],h:'point',v:UP},cue:['c',-145,-85]})},
 lower:{n:"Lower",c:"Hoist down (↓)",d:"Arm extended downward, forefinger pointing down, hand moves in a small horizontal circle.",f:t=>({A:{t:[-105+Math.cos(t*5)*14,150+Math.sin(t*5)*5],h:'point',v:DN},cue:['c',-105,150]})},
 luffIn:{n:"Raise boom",c:"Luff in: jib up, radius decreases (W)",d:"Arm extended, fingers closed, thumb pointing up.",f:t=>({A:{t:[-215,0],h:'thumbUp'}})},
 luffOut:{n:"Lower boom",c:"Luff out: jib down, radius increases (S)",d:"Arm extended, fingers closed, thumb pointing down.",f:t=>({A:{t:[-215,0],h:'thumbDown'}})},
 slewL:{n:"Slew left",c:"Slew left (←)",d:"Arm extended, forefinger points in the direction of the swing (the operator's left).",f:t=>({A:{t:[-218,0],h:'point',v:LF}})},
 slewR:{n:"Slew right",c:"Slew right (→)",d:"Arm extended, forefinger points in the direction of the swing (the operator's right).",f:t=>({B:{t:[218,0],h:'point',v:RT}})},
 stop:{n:"Stop",c:"Stop the motion (release the levers)",d:"Arm extended, palm down, moved back and forth horizontally.",f:t=>({A:{t:[-216+Math.sin(t*6)*14,0],h:'palm'},cue:['h',-216,24]})},
 estop:{n:"Emergency stop",c:"Emergency stop (Esc)",d:"Both arms extended, palms down, moved back and forth horizontally.",f:t=>({A:{t:[-216+Math.sin(t*6)*14,0],h:'palm'},B:{t:[216-Math.sin(t*6)*14,0],h:'palm'}})},
 hold:{n:"Hold",c:"Hold position; no movement",d:"Both hands clasped in front of the body.",f:t=>({A:{t:[-5,168],h:'fist'},B:{t:[5,168],h:'fist'}})},
 slow:{n:"Move slowly",c:"Low speed, small lever movement",d:"One hand gives the motion signal; the other hand is held still in front of it.",f:t=>({A:{t:[-110+Math.cos(t*5)*8,-110+Math.sin(t*5)*3],h:'point',v:UP},B:{t:[-100,-52],h:'palm'},cue:['c',-110,-110]})},
 mainHook:{n:"Use main hook",c:"Use the main 40 t hook block",d:"Tap a fist on the helmet, then give the normal signals.",f:t=>({A:{t:[-15,-112+10*Math.abs(Math.sin(t*6))],h:'fist'}})}
};
function sigPose(id,t,slow){const b=SIGS[id].f(t),p=Object.assign({},REST,b);
 if(slow&&!['slow','mainHook','hold','stop','estop'].includes(id)){if(b.A)p.B={t:[b.A.t[0]+10,b.A.t[1]+55],h:'palm'};else if(b.B)p.A={t:[b.B.t[0]-10,b.B.t[1]+55],h:'palm'}}
 return p}
function guide(){
 const swl=S.grab?P.swlGrab:P.swl;
 if(S.es)return{s:'estop',m:"Emergency stop is active. Release it and restart the motor."};
 if(!S.power||S.start>0)return{s:'hold',m:S.power?"Motor is starting. Wait.":"Start the motor (P) before any movement."};
 if(flags.oilc)return{s:'stop',m:"Oil temperature cut-out. Stop and wait."};
 if(S.c&&S.c.m>swl*1.1)return{s:'stop',m:"Overload cut-out. Land the cargo and release it."};
 const onB=k=>k.x>=16&&k.x<=34&&Math.abs(k.y)<=25,c=S.c||cargo.find(k=>k.m<=P.swl&&!onB(k));
 if(!c)return{s:'stop',m:"All cargo is on the barge. Job done."};
 if(!S.c&&c.m>swl)return{s:'mainHook',m:"Change to the 40 t hook (Hook button) for the "+c.n.toLowerCase()+"."};
 const i=cargo.indexOf(c),Tg=S.c?{x:zones[i%3][0],y:zones[i%3][1]}:{x:c.x,y:c.y};
 const[hx,hy]=pos(R(S.a),S.th),Rr=R(S.a),tth=Math.atan2(Tg.x,Tg.y)/D,dth=((tth-S.th)%360+540)%360-180,lat=Rr*dth*D,dr=Math.hypot(Tg.x,Tg.y)-Rr;
 const goal=S.c?"to the barge":"to the "+c.n.toLowerCase();
 if(Math.abs(lat)>0.8||Math.abs(dr)>0.6){
  if(S.z<7.7)return{s:'hoist',m:"Hoist to clear the deck before moving "+goal+"."};
  if(Math.abs(lat)>=Math.abs(dr))return{s:lat>0?'slewR':'slewL',slow:Math.abs(lat)<4,m:"Slew "+(lat>0?"right":"left")+", "+Math.abs(lat).toFixed(1)+" m to go "+goal+"."};
  return{s:dr>0?'luffOut':'luffIn',slow:Math.abs(dr)<3,m:"Luff "+(dr>0?"out":"in")+", "+Math.abs(dr).toFixed(1)+" m to go "+goal+"."}}
 if(S.z-floorAt(hx,hy)>0.4)return{s:'lower',slow:S.z-floorAt(hx,hy)<3,m:S.c?"Lower the cargo onto the barge.":"Lower the hook onto the "+c.n.toLowerCase()+"."};
 return{s:'hold',m:S.c?"Landed. Release the cargo (Space).":"Hook is on the cargo. Attach (Space)."}}
function ik(S0,T){const l1=90,l2=80;let dx=T[0]-S0[0],dy=T[1]-S0[1],d=Math.hypot(dx,dy);const mx=l1+l2-1;if(d>mx){dx*=mx/d;dy*=mx/d;d=mx}if(d<40){const k=40/(d||1);dx=dx*k||0;dy=dy*k||40;d=40}
 const an=Math.atan2(dy,dx),a=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),e1=[S0[0]+l1*Math.cos(an+a),S0[1]+l1*Math.sin(an+a)],e2=[S0[0]+l1*Math.cos(an-a),S0[1]+l1*Math.sin(an-a)];
 return{e:e1[1]>e2[1]?e1:e2,h:[S0[0]+dx,S0[1]+dy]}}
function hand(c,x,y,h,v){c.fillStyle='#f4c20d';c.strokeStyle='#7a5c00';c.lineWidth=2;
 if(h=='palm'){c.beginPath();c.ellipse(x,y,21,9,0,0,7);c.fill();c.stroke();return}
 if(h=='point'){c.lineCap='round';c.strokeStyle='#7a5c00';c.lineWidth=11;c.beginPath();c.moveTo(x,y);c.lineTo(x+v[0]*32,y+v[1]*32);c.stroke();c.strokeStyle='#f4c20d';c.lineWidth=8;c.stroke();c.strokeStyle='#7a5c00';c.lineWidth=2}
 if(h=='thumbUp'||h=='thumbDown'){const u=h=='thumbUp';c.fillRect(x-5,y+(u?-32:10),10,22);c.strokeRect(x-5,y+(u?-32:10),10,22)}
 c.beginPath();c.arc(x,y,14,0,7);c.fill();c.stroke()}
function drawPerson(c,p,bg){
 const OX=350,OY=185;
 if(bg){const g=c.createLinearGradient(0,0,0,300);g.addColorStop(0,'#5d93c4');g.addColorStop(1,'#cfe2ee');c.fillStyle=g;c.fillRect(0,0,700,520);
  c.fillStyle='#2a79a1';c.fillRect(0,285,700,60);const cols=['#b8402f','#2f5d8a','#d9a21b','#3d7a4f','#8a8f94'];for(let i=0;i<14;i++){c.fillStyle=cols[i%5];c.fillRect(i*52,270+(i%3)*10,48,70-(i%3)*10)}
  c.fillStyle='#59656f';c.fillRect(0,340,700,180);c.fillStyle='#e8c200';c.fillRect(0,470,700,5);c.fillStyle='#4a545c';for(let i=1;i<8;i++)c.fillRect(i*100,345,2,175)}
 c.fillStyle='#22303c';c.fillRect(308,325,38,170);c.fillRect(354,325,38,170);c.fillStyle='#111';c.fillRect(300,490,50,18);c.fillRect(350,490,50,18);
 c.fillStyle='#d9a67c';c.fillRect(338,125,24,45);c.beginPath();c.arc(350,100,30,0,7);c.fill();
 c.fillStyle='#f4f4f0';c.beginPath();c.arc(350,98,34,Math.PI,0);c.fill();c.fillRect(312,96,76,8);c.fillStyle='#bbb';c.fillRect(348,66,4,28);
 c.fillStyle='#222';c.beginPath();c.arc(339,110,2.6,0,7);c.arc(361,110,2.6,0,7);c.fill();c.fillRect(342,124,16,2.5);
 c.fillStyle='#2f3e4e';c.fillRect(292,168,116,165);c.fillStyle='#ff7a1a';c.fillRect(302,170,96,160);
 c.fillStyle='#e4eaee';c.fillRect(302,232,96,12);c.fillRect(302,290,96,12);c.fillRect(322,170,12,62);c.fillRect(366,170,12,62);c.fillStyle='#111';c.fillRect(372,196,14,24);
 const hs=[];
 for(const k of['A','B']){const S0=[OX+(k=='A'?-55:55),OY],q=p[k],r=ik(S0,[OX+q.t[0],OY+q.t[1]]);
  c.lineCap='round';c.lineJoin='round';c.strokeStyle='#2f3e4e';c.lineWidth=26;c.beginPath();c.moveTo(S0[0],S0[1]);c.lineTo(r.e[0],r.e[1]);c.lineTo(r.h[0],r.h[1]);c.stroke();hs.push([r.h,q])}
 hs.forEach(([h,q])=>hand(c,h[0],h[1],q.h,q.v));
 if(p.cue){c.setLineDash([5,4]);c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=2;const[t,x,y]=p.cue;c.beginPath();
  if(t=='c')c.ellipse(OX+x,OY+y,24,9,0,0,7);else{c.moveTo(OX+x-34,OY+y);c.lineTo(OX+x+34,OY+y)}c.stroke();c.setLineDash([])}
}
function wrapT(c,t,x,y,w,lh){const ws=t.split(' ');let l='';for(const q of ws){const n=l?l+' '+q:q;if(c.measureText(n).width>w&&l){c.fillText(l,x,y);y+=lh;l=q}else l=n}c.fillText(l,x,y)}
function sigState(){const t=performance.now()/1000;if(live){const g=guide();return{id:g.s,slow:!!g.slow,msg:g.m,t}}return{id:sigSel,slow:false,msg:"",t}}
function drawSig(){const st=sigState(),sd=SIGS[st.id],c=sg;c.clearRect(0,0,700,520);drawPerson(c,sigPose(st.id,st.t,st.slow),true);
 c.fillStyle='rgba(11,18,24,.78)';c.fillRect(12,12,300,44);c.fillStyle='#f2b134';c.font='bold 26px sans-serif';c.fillText(sd.n+(st.slow?" (slow)":""),22,44);
 c.fillStyle='rgba(11,18,24,.78)';c.fillRect(12,352,276,156);c.fillRect(412,352,276,156);
 c.fillStyle='#8da0ad';c.font='12px sans-serif';c.fillText("Signal",22,372);c.fillText(live?"Signalman says":"Crane response",422,372);
 c.fillStyle='#e6ecef';c.font='14px sans-serif';wrapT(c,sd.d+(st.slow?" Other hand held still in front of it.":""),22,392,256,18);
 c.fillStyle=live?'#46c27a':'#e6ecef';wrapT(c,live?st.msg+"  ("+sd.c+")":sd.c,422,392,256,18);
 if(live){c.fillStyle='#e5484d';c.fillRect(620,18,60,24);c.fillStyle='#fff';c.font='bold 14px sans-serif';c.fillText("LIVE",635,35)}
 c.fillStyle='#e6ecef';c.font='11px sans-serif';c.fillText("Arm left on screen = operator's left",22,502-0)}
function drawMini(){const st=sigState(),sd=SIGS[st.id];mc.setTransform(1,0,0,1,0,0);mc.clearRect(0,0,215,240);mc.setTransform(.5,0,0,.5,-67.5,-20);
 drawPerson(mc,sigPose(st.id,st.t,st.slow),false);mc.fillStyle='#f2b134';mc.font='bold 26px sans-serif';mc.fillText(sd.n+(st.slow?" (slow)":""),142,78);
 mc.setTransform(1,0,0,1,0,0);mc.fillStyle='rgba(0,0,0,.6)';mc.fillRect(0,210,215,30);mc.fillStyle='#fff';mc.font='11px sans-serif';wrapT(mc,st.msg,4,223,207,12)}
function syncSig(){bLive.classList.toggle('act',live);[...sb.children].forEach(b=>b.classList.toggle('act',!live&&b.dataset.k==sigSel));mg.style.display=live&&mode!='sig'?'block':'none'}
Object.keys(SIGS).forEach(k=>{const b=document.createElement('button');b.textContent=SIGS[k].n;b.dataset.k=k;b.onclick=()=>{sigSel=k;live=false;syncSig()};sb.appendChild(b)});
bLive.onclick=()=>{live=!live;syncSig();log(live?"Live signalman on. Follow his signals (small window, or Signalman tab).":"Live signalman off.","k")};
syncSig();
build3D();
let last=performance.now();
function loop(t){const dt=Math.min(0.05,(t-last)/1000);last=t;const n=+sp.value;for(let i=0;i<n;i++)update(dt);if(mode=='sig')drawSig();else{if(mode=='side')drawSide();else render3D();if(live)drawMini()}drawPlan();hud();requestAnimationFrame(loop)}
reset();requestAnimationFrame(loop);
