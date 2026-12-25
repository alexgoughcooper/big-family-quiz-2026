const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
// The real quiz is just the main address. In the test quiz everyone gets their own copy, with a code in its address.
const ROOM=(location.pathname.match(/^\/([A-Z]{5})(\/tv|\/host)?$/)||[])[1]||"",BASE=ROOM?"/r/"+ROOM:"",HOME=ROOM?"/"+ROOM:"/",HOST=(ROOM?"/"+ROOM:"")+"/host",HOSTKEY="quizTv"+ROOM;
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches,BANG=calm?0:750;
const TISSUE=[["#ff8f45","#e0702a","orange"],["#ffd23f","#e2b11a","yellow"],["#a9d84f","#86b62f","green"],["#2cc4b0","#17a08e","teal"],["#5bb8ff","#3595de","blue"],["#a98bff","#8767e6","purple"],["#ff7fb0","#e2598f","pink"],["#ff6257","#dd4037","red"]];
// A folded tissue-paper hat
const crown=i=>{const[a,b]=TISSUE[i]||TISSUE[0];return`<svg class="crown" viewBox="0 0 48 40" aria-hidden="true"><path fill="${a}" d="M3 37V13l7 9 7-17 7 17 7-17 7 17 7-9v24z"/><path fill="${b}" d="M10 22l7-17v32h-7zM24 22l7-17v32h-7zM38 22l7-9v24h-7z"/></svg>`;};
// A player's photo, or their initials on a colour. The initials sit underneath, so they also show if a photo doesn't load.
const initials=n=>{const w=String(n||"?").trim().split(/\s+/);return(w.length>1?[...w[0]][0]+[...w[1]][0]:[...w[0]].slice(0,2).join("")).toUpperCase();};
const face=p=>`<svg class="face" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" fill="${(TISSUE[p.crown]||TISSUE[0])[0]}"/><text x="24" y="31" text-anchor="middle">${esc(initials(p.name||p.t))}</text>${p.pic?`<image href="${BASE}/photo/${esc(p.pic)}" width="48" height="48" preserveAspectRatio="xMidYMid slice"/>`:""}</svg>`;
// Who's answered, as faces: grey while we wait for them, in colour once they're in, in the order they answered.
const popped={at:"",ids:[]};
function faces(box,at,list){
  if(popped.at!==at){popped.at=at;popped.ids=[];}if(box.dataset.at!==at){box.dataset.at=at;box.innerHTML="";}
  const old=new Map([...box.children].map(e=>[e.dataset.id,e]));let just=0;
  for(const p of list){let e=old.get(p.id);old.delete(p.id);
    if(!e||e.dataset.pic!==(p.pic||"")){const n=document.createElement("span");n.dataset.id=p.id;n.dataset.pic=p.pic||"";n.title=p.name;n.innerHTML=face(p);if(e)e.replaceWith(n);else box.append(n);e=n;}
    if(p.in&&!popped.ids.includes(p.id)){popped.ids.push(p.id);just++;e.classList.add("just");}
    e.classList.toggle("in",!!p.in);e.style.order=p.in?popped.ids.indexOf(p.id):99;}
  old.forEach(e=>e.remove());box.classList.toggle("lots",list.length>12);return just;
}
// ---- the live leaderboard. It starts as it was, the points count up, then people slide into their new places.
const liveBoard=(l,me,fast,still)=>`<ol class="table live ${still?"moved":""}">${l.map(p=>{const w=1+l.filter(x=>x.score-x.gain>p.score-p.gain).length;
  return`<li data-id="${p.id}" class="${p.id===me?"me":""} ${p.online?"":"away"}"><span class="rank">${p.rank}</span>${face(p)}<b>${esc(p.name)}</b>${fast===p.id?`<small>Fastest</small>`:""}<em class="move">${p.rank<w?"▲ "+(w-p.rank):p.rank>w?"▼ "+(p.rank-w):""}</em>${p.gain?`<em class="plus">+${p.gain}</em>`:""}<span class="pts">${p.score}</span></li>`;}).join("")}</ol>`;
function climb(ol,l,from,wait=300,ms=900,done){if(calm||!l.length){ol.classList.add("moved");return;}
  const lis=l.map(p=>$(`[data-id="${p.id}"]`,ol)),pts=lis.map(e=>$(".pts",e)),y=lis.map(e=>e.offsetTop),old=[...l].sort((a,b)=>from(b)-from(a)||a.name.localeCompare(b.name));
  lis.forEach((e,i)=>{e.style.transform=`translateY(${y[old.indexOf(l[i])]-y[i]}px)`;$(".rank",e).textContent=1+l.filter(x=>from(x)>from(l[i])).length;pts[i].textContent=from(l[i]);});
  const t0=performance.now();(function f(t){if(!ol.isConnected)return;const u=Math.min(1,Math.max(0,(t-t0-wait)/ms)),e=1-(1-u)**3;pts.forEach((x,i)=>x.textContent=Math.round(from(l[i])+(l[i].score-from(l[i]))*e));if(u>0)ol.classList.add("count");
    if(u<1)requestAnimationFrame(f);else{ol.classList.add("moved");lis.forEach((x,i)=>{x.classList.add("slide");x.style.transform="";$(".rank",x).textContent=l[i].rank;});if(done)done();}})(t0);
}
// A quick burst when a question is worth double
function doubled(){if(calm)return;const d=document.createElement("div");d.className="dbl";d.setAttribute("aria-hidden","true");d.innerHTML=`<b>×2</b><span>Double points</span>`;document.body.append(d);[523,659,784,1047].forEach((f,i)=>Sound.tone(f,i*.09,.14,"square",.07));setTimeout(()=>d.remove(),1300);}
const points=n=>n+(n===1?" point":" points");
// Half a cracker, pointing right
const HALF=`<svg viewBox="0 0 200 120" aria-hidden="true"><path fill="#ffd23f" d="M4 14l34 20v52L4 106l9-15-9-15 9-16-9-15 9-16z"/><path fill="#e2b11a" d="M38 34l16 14v24L38 86z"/><path fill="#ff6257" d="M54 48l22-24h112l-10 12 10 12-10 12 10 12-10 12 10 12H76L54 72z"/><path fill="#ffd23f" d="M96 24h12v72H96zM150 24h12v72h-12z"/></svg>`;
const ordinal=n=>n+(["th","st","nd","rd"][(n%100>10&&n%100<14)?0:n%10]||"th");
function chain(el){ // paper chain along the top
  const W=1600,swags=4,n=80;let back="",front="";
  for(let i=0;i<=n;i++){const x=i*W/n,u=(x/(W/swags))%1,y=12+4*34*u*(1-u),c=TISSUE[i*3%8],wide=i%2;
    const slope=34*4*(1-2*u)/(W/swags),deg=Math.atan(slope)*57.3;
    const s=`<ellipse cx="${x}" cy="${y}" rx="${wide?14:12}" ry="${wide?9:3.5}" transform="rotate(${deg} ${x} ${y})" fill="none" stroke="${wide?c[0]:c[1]}" stroke-width="5"/>`;if(wide)back+=s;else front+=s;}
  el.innerHTML=`<svg viewBox="0 0 ${W} 62" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${back}${front}</svg>`;
  lights(el);
}
// ---- sound, made in the browser
const Sound={ctx:null,on:localStorage.quizMute!=="1",
  wake(){try{this.ctx=this.ctx||new(window.AudioContext||window.webkitAudioContext)();if(this.ctx.state!=="running")this.ctx.resume();}catch(e){}},
  ready(){return!!this.ctx&&this.ctx.state==="running";},
  tone(f,at=0,len=.15,type="triangle",vol=.2,to){if(!this.on||!this.ready())return;const c=this.ctx,t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(c.destination);o.start(t);o.stop(t+len+.02);},
  bang(at=0){if(!this.on||!this.ready())return;const c=this.ctx,t=c.currentTime+at,n=c.sampleRate*.35,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,5);const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=.7;s.connect(g).connect(c.destination);s.start(t);this.tone(170,at,.25,"sine",.6,45);},
  join(){this.tone(660,0,.12);this.tone(990,.09,.2);},
  lock(){this.tone(440,0,.07,"square",.06);this.tone(660,.06,.1,"square",.06);},
  tick(){this.tone(880,0,.07,"square",.07);},last(){this.tone(1320,0,.16,"square",.09);},
  right(){[523,659,784,1047].forEach((f,i)=>this.tone(f,i*.09,.22));},
  wrong(){this.tone(233,0,.28,"sawtooth",.1,208);this.tone(196,.3,.5,"sawtooth",.1,147);},
  rise(){[392,523,659].forEach((f,i)=>this.tone(f,i*.07,.14));},
  bells(){const E=659,G=784,C=523,D=587;[[E,0],[E,.2],[E,.4],[E,.8],[E,1],[E,1.2],[E,1.6],[G,1.8],[C,2],[D,2.3],[E,2.4]].forEach(([f,t],i)=>{this.tone(f,t,i>9?.9:.3,"triangle",.22);this.tone(f*2,t,.18,"sine",.08);});},
  win(){[523,523,523,698,880,784,698,880,1047].forEach((f,i)=>this.tone(f,[0,.12,.24,.36,.6,.84,.96,1.08,1.32][i],i>7?1.2:.26,"triangle",.24));}
};
addEventListener("pointerdown",()=>Sound.wake());addEventListener("keydown",()=>Sound.wake());
// ---- paper confetti
function confetti(n=120,x=.5,y=.45){if(calm)return;
  const c=document.createElement("canvas");c.className="confetti";c.width=innerWidth;c.height=innerHeight;document.body.append(c);const g=c.getContext("2d"),k=Math.max(1,innerHeight/720);
  const p=Array.from({length:n},()=>{const a=Math.random()*6.28,v=(4+Math.random()*13)*k;return{x:x*c.width,y:y*c.height,vx:Math.cos(a)*v*1.5,vy:Math.sin(a)*v-5*k,r:Math.random()*6,s:(5+Math.random()*8)*k,c:TISSUE[Math.random()*8|0][0]};});
  const t0=performance.now();let last=t0;(function f(t){const d=Math.min(3,(t-last)/16.7);last=t;g.clearRect(0,0,c.width,c.height);
    for(const o of p){o.vy+=.32*k*d;o.vx*=Math.pow(.98,d);o.x+=o.vx*d;o.y+=o.vy*d;o.r+=.12*d;g.save();g.translate(o.x,o.y);g.rotate(o.r);g.fillStyle=o.c;g.fillRect(-o.s/2,-o.s/4,o.s,o.s/2*(.4+Math.abs(Math.sin(o.r*2))));g.restore();}
    if(t-t0<3200)requestAnimationFrame(f);else c.remove();})(t0);}
// ---- talking to the quiz
async function post(url,data){try{const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});return await r.json();}catch(e){return{error:"Can't reach the quiz. Check your connection."};}}
function listen(url,on){let es,again;const open=()=>{clearTimeout(again);if(es)es.close();es=new EventSource(url());
    es.onmessage=e=>{document.body.classList.remove("lost");const s=JSON.parse(e.data);if(s.out)es.close();on(s);};
    es.addEventListener("fun",e=>onFun(JSON.parse(e.data)));
    es.onerror=()=>{document.body.classList.add("lost");if(es.readyState===2){clearTimeout(again);again=setTimeout(open,1500);}};};
  open();document.addEventListener("visibilitychange",()=>{if(!document.hidden&&url())open();});return{close(){clearTimeout(again);es.close();},open};}
// ---- the clock on this screen follows the server's
const Clock={end:0,total:1,on:false,left:0,set(c){if(!c){this.on=false;return;}this.total=c.total;this.on=c.running;this.left=c.left;this.end=performance.now()+c.left;},now(){return this.on?Math.max(0,this.end-performance.now()):this.left;}};

// ---- keeps the screen on while the quiz is open (only works on https)
function stayAwake(){if(!navigator.wakeLock)return;const w=()=>{if(!document.hidden)navigator.wakeLock.request("screen").catch(()=>{});};w();document.addEventListener("visibilitychange",w);addEventListener("pointerdown",w,{once:true});}
