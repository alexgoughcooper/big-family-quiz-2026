// The Christmas fun: snow, lights, dancing players, snowballs, Santa and the tunes.
// Loaded after shared.js and before the page's own script. With more than six players the dancers become small faces.
const few=()=>!!S&&S.players.length<=6,rnd=(a,b)=>a+Math.random()*(b-a);

// ---- decorations
const BULBS=["#ff5a4f","#ffd23f","#5be08a","#6cc4ff","#ff8fc0"];
function lights(el){ // fairy lights hanging under the paper chain
  const W=1600,swag=200,n=40;let wire="M0 6",b="";for(let x=0;x<W;x+=swag)wire+=`q${swag/2} 46 ${swag} 0`;
  for(let i=0;i<n;i++){const x=(i+.5)*W/n,u=(x/swag)%1,y=6+92*u*(1-u),c=BULBS[i%5];b+=`<g class="bulb t${i%4}" style="color:${c}"><path fill="#0b2a20" d="M${x-3.5} ${y-1}h7v6h-7z"/><path fill="${c}" d="M${x-5} ${y+5}h10c4 6-1 15-5 17-4-2-9-11-5-17z"/></g>`;}
  el.insertAdjacentHTML("beforeend",`<svg class="wire" viewBox="0 0 ${W} 60" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="${wire}" fill="none" stroke="#0b2a20" stroke-width="3"/>${b}</svg>`);
}
const pine=(x,y,s)=>{let b="";[[-14,-34],[12,-52],[-4,-74],[24,-22],[-28,-16],[6,-28],[8,-90]].forEach(([a,c],i)=>b+=`<circle class="bulb t${i%4}" style="color:${BULBS[i%5]}" cx="${a}" cy="${c}" r="4.2" fill="${BULBS[i%5]}"/>`);
  return`<g transform="translate(${x} ${y}) scale(${s})"><path fill="#5b3a21" d="M-7-6H7V12H-7z"/><path fill="#1b6b4c" d="M0-118l26 40H14l24 34H22l26 40h-96l26-40h-16l24-34h-12z"/><path fill="#fff" opacity=".85" d="M0-118l13 20q-6 6-13 1-7 5-13-1zM-14-78l-10 14q9 5 14-1zM22-44l14 21q-10 5-17-4z"/><path fill="#ffd23f" d="M0-133l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/>${b}</g>`;};
function scenery(){
  const d=document.createElement("div");d.id="scene";d.setAttribute("aria-hidden","true");
  d.innerHTML=`<div class="beams"></div><canvas></canvas><svg viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice"><path fill="#fff" opacity=".1" d="M0 300V190Q220 120 480 180T980 170T1600 150V300z"/>${pine(90,235,1.25)}${pine(215,250,.85)}${pine(530,232,.8)}${pine(1078,228,.9)}${pine(1390,246,.9)}${pine(1515,232,1.3)}<path fill="#fff" opacity=".17" d="M0 300V236Q300 190 640 236T1240 232T1600 214V300z"/></svg>`;
  document.body.prepend(d);if(calm)return;
  const c=$("canvas",d),g=c.getContext("2d");let fl=[],w,h;const size=()=>{w=c.width=innerWidth;h=c.height=innerHeight;const n=Math.min(90,Math.round(w*h/9000)),k=Math.max(1,h/900);fl=Array.from({length:n},()=>({x:rnd(0,w),y:rnd(0,h),r:rnd(1.2,4)*k,v:rnd(.35,1.1)*k,p:rnd(0,6)}));};size();addEventListener("resize",size);
  let last=0;(function f(t){requestAnimationFrame(f);if(t-last<30)return;const s=Math.min(3,(t-last)/16.7);last=t;g.clearRect(0,0,w,h);g.fillStyle="#fff";
    for(const o of fl){o.y+=o.v*s;o.x+=Math.sin(t/1400+o.p)*.35*s;if(o.y>h+6){o.y=-6;o.x=rnd(0,w);}g.globalAlpha=.25+o.r/9;g.beginPath();g.arc(o.x,o.y,o.r,0,7);g.fill();}})(0);
}

// ---- the cast: one of these introduces each round
const eyes=(x,y,d,s=3.4)=>`<g class="blink"><circle cx="${x-d}" cy="${y}" r="${s}" fill="#22120f"/><circle cx="${x+d}" cy="${y}" r="${s}" fill="#22120f"/></g><path d="M${x-d+1} ${y+9}q${d-1} 9 ${2*d-2} 0" fill="none" stroke="#22120f" stroke-width="3" stroke-linecap="round"/><circle cx="${x-d-6}" cy="${y+7}" r="4" fill="#ff7f7f" opacity=".6"/><circle cx="${x+d+6}" cy="${y+7}" r="4" fill="#ff7f7f" opacity=".6"/>`;
const legs=(a,b,y,c="#22120f")=>`<path class="lg l" d="M${a} ${y}v16h-9" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path class="lg r" d="M${b} ${y}v16h9" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
const CAST=[
  `${legs(48,72,106)}<circle cx="60" cy="68" r="43" fill="#5e3320"/><g fill="#3b1d11"><circle cx="34" cy="86" r="3.5"/><circle cx="52" cy="102" r="3"/><circle cx="84" cy="90" r="3.5"/><circle cx="72" cy="103" r="2.5"/><circle cx="26" cy="70" r="2.5"/></g><path fill="#fff" d="M18 58C20 36 38 25 60 25s40 11 42 33c-3 9-10 8-13 1-4 13-14 12-17 1-4 9-13 9-17 0-4 12-15 12-18-1-4 8-14 8-19-1z"/>${eyes(60,74,14)}<path fill="#2f9a57" d="M58 25C46 27 38 20 38 13c9-2 19 2 20 12zM62 25c12 2 20-5 20-12-9-2-19 2-20 12z"/><circle cx="60" cy="22" r="6" fill="#ff4d43"/><circle cx="54" cy="28" r="5" fill="#e2332b"/>`,
  `${legs(48,72,108)}<circle cx="60" cy="84" r="32" fill="#fff"/><circle cx="60" cy="42" r="24" fill="#fff"/><path d="M29 78L8 62m8 6l-9 3M91 78l21-18m-8 7l9 2" stroke="#6b4423" stroke-width="4" stroke-linecap="round"/><path fill="#e2332b" d="M38 58q22 12 44 0v9q-8 5-15 5l4 20H60l-2-20q-12 0-20-5z"/><circle cx="60" cy="98" r="3.4" fill="#22120f"/><circle cx="60" cy="84" r="3.4" fill="#22120f"/>${eyes(60,37,9,3)}<path fill="#ff8f45" d="M60 41l20 5-20 3z"/><path fill="#22120f" d="M40 20h40v5H40zM46 0h28v21H46z"/><path fill="#e2332b" d="M46 14h28v6H46z"/>`,
  `<path fill="#c67a3a" d="M60 6a25 25 0 0 1 18 42q3 6 8 6h15a9 9 0 0 1 0 19H86q0 8 4 16l11 24a10 10 0 0 1-18 9L70 100q-10-6-20 0l-13 22a10 10 0 0 1-18-9l11-24q4-8 4-16H19a9 9 0 0 1 0-19h15q5 0 8-6A25 25 0 0 1 60 6z"/><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M22 58v11M98 58v11M27 104l12 6M93 104l-12 6M42 16q8-7 18-7"/></g><circle cx="60" cy="66" r="4" fill="#ff4d43"/><circle cx="60" cy="80" r="4" fill="#5be08a"/>${eyes(60,28,9,3)}`,
  `${legs(50,70,104,"#c9812c")}<path fill="#7b5233" d="M60 14c30 0 46 22 46 48S86 108 60 108 14 88 14 62s16-48 46-48z"/><path fill="#ff5a3c" d="M60 26c20 0 32 14 32 32S80 88 60 88 28 76 28 58s12-32 32-32z"/><path fill="#fff" d="M36 84q24 14 48 0-6 20-24 20T36 84z"/><g class="blink"><circle cx="46" cy="48" r="4.5" fill="#22120f"/><circle cx="74" cy="48" r="4.5" fill="#22120f"/></g><path fill="#ffd23f" d="M60 50l10 7-10 9-10-9z"/><path class="wing l" fill="#5e3d25" d="M17 56q-13 14-7 34 14-3 17-20z"/><path class="wing r" fill="#5e3d25" d="M103 56q13 14 7 34-14-3-17-20z"/><path fill="#e2332b" d="M34 22Q58-14 92 6q-10 0-12 14z"/><path fill="#fff" d="M31 19q28-12 54 0v9q-27-11-54 0z"/><circle cx="93" cy="8" r="7" fill="#fff"/>`,
  `${legs(50,70,108)}<path fill="#23855c" d="M60 6l24 32H72l24 30H82l26 40H12l26-40H24l24-30H36z"/><path d="M42 40q18 12 36 0M30 70q30 16 60 0M20 98q40 18 80 0" fill="none" stroke="#ffd23f" stroke-width="3.5" stroke-linecap="round"/><circle cx="34" cy="90" r="5" fill="#ff5a4f"/><circle cx="86" cy="90" r="5" fill="#6cc4ff"/><circle cx="60" cy="100" r="5" fill="#ff8fc0"/>${eyes(60,60,11)}<path fill="#ffd23f" d="M60-8l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/>`];
const mascot=i=>`<svg class="mascot m${i%5}" viewBox="0 -12 120 140" aria-hidden="true">${CAST[i%CAST.length]}</svg>`;

// ---- the players, dancing. Their photo is the head, their colour is the jumper and paper hat.
function fig(p,mood="",tag="button"){
  const[a,b]=TISSUE[p.crown]||TISSUE[0],mine=S&&S.me&&S.me.id===p.id;
  return`<${tag} ${tag==="button"?`type="button" aria-label="${mine?"Dance":"Throw a snowball at "+esc(p.name)}"`:""} class="fig ${mood} d${Math.max(0,S?S.players.findIndex(x=>x.id===p.id):0)%4}" data-fig="${esc(p.id)}"><span class="puff">?</span><span class="doll"><svg class="body" viewBox="0 0 100 92" aria-hidden="true">
  <g class="leg l"><path d="M41 52v26" stroke="#27407a" stroke-width="13"/><path fill="#22120f" d="M47 75v14H27q0-10 9-11z"/></g><g class="leg r"><path d="M59 52v26" stroke="#27407a" stroke-width="13"/><path fill="#22120f" d="M53 75v14h20q0-10-9-11z"/></g>
  <g class="arm l"><path d="M30 17L12 37" stroke="${b}" stroke-width="13" stroke-linecap="round"/><circle cx="9" cy="40" r="7.5" fill="#fff"/></g><g class="arm r"><path d="M70 17l18 20" stroke="${b}" stroke-width="13" stroke-linecap="round"/><circle cx="91" cy="40" r="7.5" fill="#fff"/></g>
  <path fill="${a}" d="M30 6h40q9 0 8 10l-4 40q0 6-6 6H32q-6 0-6-6l-4-40q-1-10 8-10z"/><path d="M25 25l6.2 6 6.2-6 6.3 6 6.3-6 6.3 6 6.3-6 6.2 6 6.2-6" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round"/><path fill="#fff" d="M50 35l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path fill="${b}" d="M26 56h48q0 6-6 6H32q-6 0-6-6z"/></svg>
  <span class="head">${crown(p.crown)}${face(p)}<i class="cap"></i></span></span><b>${esc(p.name)}</b></${tag}>`;
}
// They stand wherever the page has left a place for them, and carry on dancing while the screen changes around them.
const stage=document.createElement("div");stage.id="stage";stage.innerHTML=`<div class="figs"></div><p class="note"></p>`;let held="",stageIn="";
function setStage(){
  if(S&&S.phase==="question")$$(".sleigh").forEach(e=>e.remove());
  const spots=$$("[data-spot]"),spot=spots.find(x=>x.closest("#app"))||spots[0];
  if(!S||!few()||!spot||S.phase==="final"){stage.remove();return;}if(stage.parentNode!==spot)spot.append(stage);
  const box=stage.firstChild,p=S.phase,me=S.me,old=new Map([...box.children].map(e=>[e.dataset.fig,e])),l=[...S.players].sort((a,b)=>a.id<b.id?-1:1),waiting=p==="reveal"&&held===S.at;
  for(const x of l){const k=[x.name,x.pic,x.crown].join("|");let e=old.get(x.id);old.delete(x.id);
    if(!e||e.dataset.k!==k){const t=document.createElement("template");t.innerHTML=fig(x,"",me?"button":"span");const n=t.content.firstElementChild;n.dataset.k=k;if(e)e.replaceWith(n);else box.append(n);e=n;}
    const mood=!x.online?"away":p==="question"?(S.paused?"idle":x.in?"dance":"think"):p==="reveal"?(waiting?"idle":x.gain>0?"win":"sad"):p==="scores"&&x.rank===1?"win":"dance";
    if(e.dataset.mood!==mood){if(e.dataset.mood)e.classList.remove(e.dataset.mood);e.dataset.mood=mood;e.classList.add(mood);}}
  old.forEach(e=>e.remove());
  const here=l.filter(x=>x.online||x.in),out=here.filter(x=>!x.in),n=here.length-out.length,done=me&&me.answer!==undefined;let t="";
  if(p==="question")t=(done?`<span class="locked">Locked in!</span> `:"")+(done&&out.length?"Waiting for "+esc(out.map(x=>x.name).join(" and ")):n+" of "+here.length+" answered");
  if(me&&(p==="lobby"||p==="question"&&done))t+=`<small>${l.length>1?"Tap someone to throw a snowball. ":""}Tap yourself to dance.</small>`;
  const note=stage.lastChild;if(note.dataset.t!==t){note.dataset.t=t;note.innerHTML=t;}
  const now=p==="question"?S.at+"|"+n:"";if(!me&&n&&now&&now!==stageIn)Sound.tone(520+n*60,0,.09,"triangle",.14);stageIn=now;
}
// On the big screen they hold their breath until the cracker goes
function holdStage(ms){held=S.at;setTimeout(()=>{held="";setStage();},ms);}

// ---- snowballs. Tap someone and everyone sees it land; tap yourself and you do a turn.
let lastToss=0;
addEventListener("click",e=>{const f=e.target.closest&&e.target.closest("button[data-fig]");if(!f||!S||!S.me||Date.now()-lastToss<380)return;lastToss=Date.now();post(BASE+"/api/fun",{token,to:f.dataset.fig});});
const fx=document.createElement("div");fx.id="fx";fx.setAttribute("aria-hidden","true");
const find=id=>$$(`[data-fig]`).find(e=>e.dataset.fig===id&&e.offsetParent),again=(e,c,ms)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c);clearTimeout(e["_"+c]);e["_"+c]=setTimeout(()=>e.classList.remove(c),ms);};
function onFun({from,to}){
  if(document.hidden||!S)return;const t=find(to),f=find(from),me=S.me&&S.me.id===to;
  if(from===to){if(t)again(t,"jig",1300);[660,880,990,1320].forEach((n,i)=>Sound.tone(n,i*.08,.1,"triangle",.1));return;}
  const hit=()=>{Sound.splat();if(t){again(t,"hit",700);again(t,"snowy",3000);}if(me&&!(S.phase==="question"&&S.me.answer===undefined))splat();}; // not while you're still working out your answer
  if(!t||calm)return hit();
  const a=f&&f.getBoundingClientRect(),h=$(".head",t).getBoundingClientRect(),x=h.left+h.width/2,y=h.top+h.height/2,sx=a?a.left+a.width/2:x<innerWidth/2?innerWidth+20:-20,sy=a?a.top+a.height*.5:innerHeight*.9,s=document.createElement("i");
  s.className="ball";fx.append(s);const up=Math.min(180,innerHeight*.2)+Math.abs(sy-y)*.2;
  s.animate([{transform:`translate(${sx}px,${sy}px) scale(.7)`,easing:"cubic-bezier(.2,.6,.5,1)"},{transform:`translate(${(sx+x)/2}px,${Math.min(sy,y)-up}px) scale(1.5)`,easing:"cubic-bezier(.5,0,.8,.5)"},{transform:`translate(${x}px,${y}px) scale(1)`}],{duration:560}).onfinish=()=>{s.remove();
    for(let i=0;i<9;i++){const b=document.createElement("i");b.className="ball bit";fx.append(b);const an=rnd(0,6.28),r=rnd(25,75);b.animate([{transform:`translate(${x}px,${y}px) scale(.6)`,opacity:1},{transform:`translate(${x+Math.cos(an)*r}px,${y+Math.sin(an)*r+30}px) scale(.15)`,opacity:0}],{duration:rnd(350,650),easing:"ease-out"}).onfinish=()=>b.remove();}hit();};
}
function splat(){ // it got you: snow on your screen for a moment. It never blocks a tap.
  if(navigator.vibrate)navigator.vibrate([70,40,120]);const m=$("main");again(m,"shake",450);
  const s=document.createElement("div");s.className="splat";s.innerHTML=Array.from({length:7},()=>`<i style="left:${rnd(0,85)}%;top:${rnd(5,85)}%;--s:${rnd(3,8)}rem;border-radius:${rnd(40,60)}% ${rnd(40,60)}% ${rnd(35,60)}% ${rnd(40,65)}%"></i>`).join("");fx.append(s);setTimeout(()=>s.remove(),1300);
}

// ---- Santa, passing over
const deer=(x,nose)=>`<g transform="translate(${x} 0)"><path class="trot" d="M10 62L4 80M16 62l4 18M38 60l-5 20M43 60l8 17" stroke="#8a5a30" stroke-width="4" stroke-linecap="round"/><path fill="#b07a45" d="M4 52q0-10 12-10h22l10-18 12 3-1 9-8 4-4 18q-3 8-13 8H16Q4 66 4 52z"/><path d="M50 24q-6-8-3-16m1 9l-7-5m13 12q2-9 9-12m-6 7l-1-9" fill="none" stroke="#7a4d28" stroke-width="3" stroke-linecap="round"/><circle cx="53" cy="29" r="2" fill="#22120f"/><circle cx="61" cy="32" r="${nose?5:2.5}" fill="${nose?"#ff3b30":"#22120f"}"/><path fill="#e2332b" d="M39 36l9 5-2 6-9-5z"/></g>`;
const SLEIGH=`<svg viewBox="0 0 340 100" aria-hidden="true"><path d="M100 52Q170 40 210 50T320 40" fill="none" stroke="#ffd23f" stroke-width="2.5"/>${deer(150)}${deer(250,true)}<path fill="#a9793d" d="M8 48Q2 14 30 12q26 0 24 34z"/><path fill="#7d5427" d="M22 13l14-6 6 8-20 3z"/><path fill="#e2332b" d="M60 24q18-4 22 12l4 22H54z"/><circle cx="72" cy="20" r="11" fill="#f1c9a5"/><path fill="#fff" d="M61 20q11 8 22 0 1 16-11 16T61 20z"/><circle cx="76" cy="18" r="1.8" fill="#22120f"/><path fill="#e2332b" d="M60 14Q68-6 86 4q-6 2-3 10z"/><path fill="#fff" d="M59 11h26v6H59z"/><circle cx="87" cy="5" r="4.5" fill="#fff"/><path d="M82 40l18 10" stroke="#e2332b" stroke-width="8" stroke-linecap="round"/><path fill="#c21f35" d="M2 44h22q4 12 20 12h38q14 0 18-16 10 0 8 12-4 24-28 24H26Q4 76 2 44z"/><path d="M8 88h96q14 0 14-12M26 76v12M84 76v12" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/></svg>`;
function santa(){if(calm||document.hidden||$(".sleigh"))return;const s=document.createElement("div");s.className="sleigh";s.innerHTML=SLEIGH;fx.append(s);for(let i=0;i<14;i++)Sound.tone(i%2?2100:2500,i*.16,.06,"sine",.025);s.onanimationend=e=>{if(e.target===s)s.remove();};setTimeout(()=>s.remove(),9000);}
setInterval(()=>{if(S&&S.phase==="lobby")santa();},28000);

// ---- tunes: old carols, played by one screen only so four phones don't clash
const N={G4:392,A4:440,B4:494,C5:523,D5:587,E5:659,F5:698,G5:784};
const TUNES={
  deck:[172,"G5 1.5 F5 .5 E5 1 D5 1 C5 1 D5 1 E5 1 C5 1 D5 .5 E5 .5 F5 .5 D5 .5 E5 1.5 D5 .5 C5 1 B4 1 C5 2"],
  wish:[164,"G4 1 C5 1 C5 .5 D5 .5 C5 .5 B4 .5 A4 1 A4 1 A4 1 D5 1 D5 .5 E5 .5 D5 .5 C5 .5 B4 1 G4 1 G4 1 E5 1 E5 .5 F5 .5 E5 .5 D5 .5 C5 1 A4 1 G4 .5 G4 .5 A4 1 D5 1 B4 1 C5 2"]};
Object.assign(Sound,{timers:[],
  splat(){if(!this.on||!this.ready())return;const c=this.ctx,t=c.currentTime,n=c.sampleRate*.18,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type="lowpass";f.frequency.value=900;g.gain.value=.8;s.connect(f).connect(g).connect(c.destination);s.start(t);this.tone(220,0,.12,"sine",.25,80);},
  hush(){this.timers.forEach(clearTimeout);this.timers=[];},
  tune(name,wait=0){this.hush();const[bpm,s]=TUNES[name],b=60/bpm,l=s.split(" ");let t=wait;const at=(sec,f)=>this.timers.push(setTimeout(f,sec*1000));
    for(let i=0;i<l.length;i+=2){const f=N[l[i]],d=+l[i+1]*b;at(t,()=>{this.tone(f,0,Math.max(.18,d*1.1),"triangle",.2);this.tone(f*2,0,.12,"sine",.06);});t+=d;}
    for(let x=wait,i=0;x<t-.01;x+=b,i++)at(x,()=>{if(i%(name==="wish"?3:2)===(name==="wish"?1:0))this.tone(120,0,.14,"sine",.35,50);else this.tone(3200,0,.03,"square",.02);});}});
const leads=()=>!S.me||S.me.remote&&!S.tv;

// ---- what people read when the answer's in
const YES=["Ho ho ho, yes!","Sleighed it!","Nice list!","Cracking!","Give that elf a rise!","Star on the tree!"],NO=["Lump of coal","Oh, sprouts!","Bah, humbug!","Naughty list","Burnt the turkey","Socks again"];
const quip=(l,at)=>{let h=0;for(const c of at+S.me.id)h=(h*31+c.charCodeAt(0))>>>0;return l[h%l.length];};
document.body.append(fx);scenery();
