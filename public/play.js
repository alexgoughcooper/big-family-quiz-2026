// The phone. Nobody needs to see another screen: the question, the answer and the scores are all here.
chain($("#chain"));
const app=$("#app"),top_=$("#top"),bar=$("#remote"),sheet=$("#sheet");
const TOKEN="quizToken"+ROOM,HOSTPASS="quizPass"+ROOM;let hosting=false,leaving=false;
let token=localStorage[TOKEN]||"",S=null,key="",feed=null,revealTimer=null,shown="",draft={at:"",v:""},qr=null;

// ---- photos: cropped square and shrunk on the phone, so only a small copy is ever sent
let snap=localStorage.quizPhoto||"";
const CAMERA=`<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M17 10l-3 5H8a4 4 0 0 0-4 4v17a4 4 0 0 0 4 4h32a4 4 0 0 0 4-4V19a4 4 0 0 0-4-4h-6l-3-5z"/><circle cx="24" cy="27" r="8.5" fill="var(--plum)"/><circle cx="24" cy="27" r="4.5" fill="currentColor"/></svg>`;
async function shrink(file){
  const url=URL.createObjectURL(file);
  try{const im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=url;});
    const w=im.naturalWidth,h=im.naturalHeight,s=Math.min(w,h),c=document.createElement("canvas"),g=c.getContext("2d");if(!s)throw 0;
    c.width=c.height=320;g.fillStyle="#fff";g.fillRect(0,0,320,320);g.drawImage(im,(w-s)/2,(h-s)*.38,s,s,0,0,320,320); // faces sit a bit above the middle
    for(const q of[.84,.7,.5,.3]){const d=c.toDataURL("image/jpeg",q);if(d.length<80000)return d;}throw 0;
  }finally{URL.revokeObjectURL(url);}
}
// Opens the selfie camera or the photo library, then hands back the small copy
const pickers={};
function pickPhoto(selfie,done){
  let i=pickers[selfie];if(!i){i=pickers[selfie]=document.createElement("input");i.type="file";i.accept="image/*";if(selfie)i.setAttribute("capture","user");i.hidden=true;document.body.append(i);}
  i.value="";i.onchange=async()=>{const f=i.files[0];if(!f)return;try{keepPhoto(await shrink(f));done("");}catch(e){done("That photo didn't open. Try another one.");}};i.click();
}
function keepPhoto(d){snap=d;try{if(d)localStorage.quizPhoto=d;else delete localStorage.quizPhoto;}catch(e){}}
const touch=matchMedia("(pointer:coarse)").matches;

// ---- getting in: Start, then your name, then the waiting room
function blank(){key="join";S=null;top_.hidden=bar.hidden=true;if(sheet.open)sheet.close();document.body.classList.remove("lost","has-remote");document.body.dataset.phase="join";}
function startScreen(msg){
  blank();app.innerHTML=`<section class="join"><div class="trio">${mascot(1)}${mascot(0)}${mascot(2)}</div><h1>The Big Family Quiz of 2026</h1><p>Everyone plays on their own phone.</p><p class="err" role="alert">${esc(msg||"")}</p><button type="button" class="go" id="start">Start</button><a class="link" href="${HOST}">Host login</a>${!ROOM&&location.protocol==="https:"?`<a class="link" href="/new">Host your own game</a>`:""}</section>`;
  $("#start").onclick=()=>{Sound.wake();joinScreen();};
}
// The host logs in with the passcode, then plays along on this phone or shows the big screen here
async function hostScreen(){
  blank();app.innerHTML="";let hint="";if(localStorage[HOSTKEY]||ROOM){const r=await post(BASE+"/api/login",{key:localStorage[HOSTKEY]||""});if(r.key)return hostReady(r);delete localStorage[HOSTKEY];if(/ended/.test(r.error||""))return startScreen(r.error);hint=r.hint||"";}
  app.innerHTML=`<form class="join"><h1>Host login</h1><label for="pass">Passcode</label><input id="pass" inputmode="numeric" maxlength="20" autocomplete="off" enterkeyhint="go">${hint?`<p class="hint">${esc(hint)}</p>`:""}<p class="err" role="alert"></p><button class="go">Log in</button><a class="link" href="${HOME}">I'm just playing</a></form>`;
  $("form").onsubmit=async e=>{e.preventDefault();const b=$(".go");b.disabled=true;const r=await post(BASE+"/api/login",{pass:$("#pass").value});b.disabled=false;if(r.error){$(".err").textContent=r.error;return;}localStorage[HOSTKEY]=r.key;hostReady(r);};
}
async function hostReady(r0){
  const pass=r0.pass||"";if(pass)localStorage[HOSTPASS]=pass;
  if(token){const r=await post(BASE+"/api/remote",{token,key:localStorage[HOSTKEY]});if(!r.error){history.replaceState(null,"",HOME);return connect();}token="";delete localStorage[TOKEN];}
  app.innerHTML=`<section class="join"><h1>You're the host</h1><p>Nothing starts until you say so.${pass?` Next, you'll get a link and a QR code to share.`:""}</p><p class="err" role="alert"></p><button type="button" class="go" id="play">Play and host on this phone</button><button type="button" class="quiet" id="big">Use this as the big screen</button></section>`;
  $("#play").onclick=()=>{hosting=true;joinScreen();};$("#big").onclick=()=>location.href=(ROOM?"/"+ROOM:"")+"/tv";
}
function joinScreen(msg){
  blank();
  app.innerHTML=`<form class="join"><h1>The Big Family Quiz of 2026</h1><label for="name">Your name</label><input id="name" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" value="${esc(localStorage.quizName||"")}">
  <p class="hint">Sharing a phone? Use a team name.</p><fieldset><legend>Your photo <span>(optional)</span></legend><div class="snap"></div></fieldset>
  <p class="err" role="alert">${esc(msg||"")}</p><button class="go">Join the quiz</button></form>`;
  const say=t=>{const e=$(".join .err");if(e)e.textContent=t;};
  const show=()=>{const el=$(".snap");if(!el)return;
    el.innerHTML=`<button type="button" class="pic ${snap?"has":""}" data-p="lib" aria-label="${snap?"Change your photo":"Add a photo"}">${snap?`<img src="${snap}" alt="Your photo">`:CAMERA}</button>${snap?crown(1):""}<div>${touch?`<button type="button" class="quiet" data-p="cam">Take a selfie</button>`:""}<button type="button" class="quiet" data-p="lib">Choose a photo</button>${snap?`<button type="button" class="link" data-p="no">Remove photo</button>`:""}</div>`;
    $$("[data-p]",el).forEach(b=>b.onclick=()=>{const d=b.dataset.p;if(d==="no"){keepPhoto("");show();}else pickPhoto(d==="cam",e=>{say(e);show();});});};
  show();
  $("form").onsubmit=async e=>{e.preventDefault();Sound.wake();const name=$("#name").value.trim(),b=$(".go");b.disabled=true;
    const r=await post(BASE+"/api/join",{name,photo:snap,...(hosting?{host:true,key:localStorage[HOSTKEY]}:{})});b.disabled=false;
    if(r.error){say(r.error);return;}localStorage[TOKEN]=token=r.token;localStorage.quizName=name;Sound.join();hosting=false;history.replaceState(null,"",HOME);connect();};
}
function connect(){key="";if(feed)feed.open();else feed=listen(()=>token?BASE+"/events?token="+encodeURIComponent(token):"",s=>{
  if(s.out){token="";delete localStorage[TOKEN];feed.close();hosting=!!(S&&S.me.remote);const again=leaving;leaving=false;if(again)joinScreen();else startScreen(s.gone?"That quiz has ended.":"");return;}S=s;if(s.qr)qr=s.qr;Clock.set(s.clock);draw();setStage();});}
const say=async(url,d={})=>{const r=await post(BASE+url,{token,...d});if(r.error&&r.error!=="stale"){const e=$(sheet.open?"#sheet .err":"#app .err");if(e)e.textContent=r.error;}return r;};
const press=(type,d)=>say("/api/act",{type,...d});

// ---- small pieces
const who=id=>S.players.find(p=>p.id===id)||{name:"?",crown:0};
const list=l=>l.length<2?l.join(""):l.slice(0,-1).join(", ")+" and "+l[l.length-1];
const label=v=>S.q.opts?S.q.opts[v].t:typeof v==="number"?v.toLocaleString("en-GB",{maximumFractionDigits:6})+" "+S.q.unit:v;
const holder=()=>S.players.find(p=>p.id===S.remote&&p.online);
const row=(p,extra="")=>`<li data-id="${p.id}" class="${p.id===S.me.id?"me":""} ${p.online?"":"away"}"><span class="rank">${p.rank}</span>${face(p)}<b>${esc(p.name)}</b>${extra}<span class="pts">${p.score}</span></li>`;
const link=()=>S.url.replace(/^https?:\/\//,"");
const canShare=!!(navigator.share||navigator.clipboard);
function invite(big){
  const n=qr?qr.length:0,code=qr?`<svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" shape-rendering="crispEdges" role="img" aria-label="QR code to join"><rect x="-3" y="-3" width="${n+6}" height="${n+6}" fill="#fff"/><path fill="#2a0820" d="${qr.map((r,y)=>r.map((c,x)=>c?`M${x} ${y}h1v1h-1z`:"").join("")).join("")}"/></svg>`:"";
  return`<section class="invite">${code}<p>${code?"Point your phone's camera here to join":`To join, go to<br><b>${esc(link())}</b>`}</p>${canShare?`<button type="button" class="${big?"go":"quiet"} share">Send the link</button>`:""}</section>`;
}
function wireShare(r){const b=$(".share",r);if(b)b.onclick=async()=>{try{if(navigator.share)await navigator.share({title:S.title,url:S.url});else{await navigator.clipboard.writeText(S.url);b.textContent="Link copied";}}catch(e){if(e.name!=="AbortError")b.textContent=link();}};}

function draw(){
  const me=S.me,p=S.phase,answered=me.answer!==undefined;document.body.dataset.phase=p;
  drawTop();drawRemote();drawSheet();if(S.test)testBar();
  const k=[S.at,answered,S.paused,p==="lobby"?JSON.stringify([me.remote,S.remote,S.players.map(x=>[x.id,x.online,x.pic])]):"",p==="reveal"?JSON.stringify([me.remote,me.gain,S.players.length,S.result.typed]):""].join("|");
  if(k===key){crowd();return;}
  if(key.split("|")[0]!==S.at)Sound.hush();
  const old=key,fresh=old.split("|")[0]!==S.at;key=k;clearTimeout(revealTimer);if(fresh)scrollTo(0,0);
  if(p==="lobby")lobby();
  else if(p==="intro"){app.innerHTML=`<section class="intro">${mascot(S.round.n-1)}<p class="kick">Round ${S.round.n} of ${S.round.of}</p><h1>${esc(S.round.title)}</h1><p class="sub">${esc(S.round.kicker)}</p><ul>${S.round.how.map(h=>`<li>${esc(h)}</li>`).join("")}</ul>${waiting()}</section>`;if(old){santa();if(leads())Sound.bells();}}
  else if(p==="question"){if(S.paused)app.innerHTML=`<section class="lead">${face(me)}<h1>Paused</h1><p>Back in a minute.</p></section>`;else{ask(answered,!fresh&&answered);if(fresh&&!answered&&S.q.mult>1)doubled();}crowd();}
  else if(p==="reveal"){if(shown===S.at||!BANG)result(shown===S.at);else{app.innerHTML=`<section class="pull" aria-label="Pulling the cracker"><div class="half l">${HALF}</div><div class="half r">${HALF}</div></section>`;Sound.bang(BANG/1000-.1);revealTimer=setTimeout(()=>{result(false);drawTop();setStage();},BANG);}}
  else if(p==="scores")board(!old);
  else if(p==="final")final(!old);
}
function drawTop(){const me=S.me,p=S.phase,hide=p==="reveal"&&shown!==S.at,was=1+S.players.filter(x=>x.score-x.gain>me.score-me.gain).length;
  const h=`${face(me)}<b>${esc(me.name)}</b>${p==="lobby"||p==="final"?"":`<span>${ordinal(hide?was:me.rank)} · ${points(hide?me.score-me.gain:me.score)}</span>`}<button type="button" class="quiet" id="more">Menu</button>`;top_.hidden=false;if(top_.dataset.h===h)return;top_.dataset.h=h;top_.innerHTML=h;$("#more").onclick=openSheet;}
// Who everyone is waiting for before the next thing happens
const waiting=()=>{const h=holder();return S.me.remote||!h?"":`<p class="wait">Waiting for ${esc(h.name)} to carry on</p>`;};

function lobby(){
  const me=S.me,h=holder(),people=`<h2>${S.players.length===1?"Just you so far":S.players.length+" players"}</h2>${few()?`<div data-spot></div>`:`<div class="seats">${S.players.map(p=>`<span class="seat ${p.online?"":"away"}">${face(p)}<b>${esc(p.name)}</b></span>`).join("")}</div>`}`;
  app.innerHTML=`<section class="lob"><h1>You're in, ${esc(me.name)}!</h1><p class="sub">${me.remote?"You're the host. Get everyone in, then press Start.":h?`Waiting for ${esc(h.name)} to start the quiz.`:"Waiting for the host to start the quiz."}</p>${me.remote?invite(true)+people:people+invite(false)}
  <p class="err" role="alert"></p><div class="stack"><button id="leave" class="link">Change my name or photo</button></div></section>`;
  wireShare(app);$("#leave").onclick=()=>{leaving=true;say("/api/leave");};
}
function ask(answered,lock){
  const t=S.round.type,q=S.q,at=S.at,me=S.me,num=t==="guess";
  const head=`<div class="qtop"><p class="kick">${esc(S.round.title)} · ${q.n} of ${q.of}${q.mult>1?` <b class="x2" title="Double points">×2</b>`:""}</p><b class="secs" role="timer"></b></div><div class="bar"><i></i></div>${q.emoji?`<p class="emoji">${q.emoji}</p><p class="hint">${esc(q.hint)}</p>`:`<h2>${esc(q.text)}</h2>`}${q.note?`<p class="hint">${esc(q.note)}</p>`:""}`;
  const crowdBox=`<p class="err" role="alert"></p><div id="crowd"></div><div data-spot></div>`;
  if(q.opts){app.innerHTML=`<section class="ask">${head}<div class="opts ${t} ${q.opts.length>8?"many":""}">${q.opts.map((o,i)=>`<button data-i="${i}" ${answered?"disabled":""} class="opt c${i%4} ${me.answer===i?"picked":""}">${t==="vote"?face(o):t==="choice"?`<i>${"ABCD"[i]}</i>`:""}<span>${esc(o.t)}</span></button>`).join("")}</div>${crowdBox}</section>`;
    $$(".opt").forEach(b=>b.onclick=async()=>{$$(".opt").forEach(x=>x.disabled=true);b.classList.add("picked");const r=await say("/api/answer",{at,v:+b.dataset.i});if(r.error)$$(".opt").forEach(x=>{x.disabled=false;x.classList.remove("picked");});});
  }else if(answered)app.innerHTML=`<section class="ask">${head}<p class="mine">${esc(label(me.answer))}</p>${crowdBox}</section>`;
  else{app.innerHTML=`<form class="ask">${head}<div class="type"><input id="ans" aria-label="Your answer" ${num?`inputmode="decimal" placeholder="Your guess"`:`placeholder="Your answer"`} autocomplete="off" autocorrect="off" spellcheck="false" maxlength="60" enterkeyhint="send">${num?`<span>${esc(q.unit)}</span>`:""}</div><button class="go">Lock it in</button>${crowdBox}</form>`;
    const f=$("form"),i=$("#ans");if(draft.at===at)i.value=draft.v;
    i.oninput=()=>{if(num){const c=i.value.replace(/[^0-9.]/g,""),[a,...d]=c.split(".");i.value=a.replace(/\B(?=(\d{3})+$)/g,",")+(d.length?"."+d.join(""):"");}draft={at,v:i.value};};
    f.onsubmit=async e=>{e.preventDefault();const b=$(".go",f);b.disabled=true;const r=await say("/api/answer",{at,v:i.value});b.disabled=false;if(!r.error)i.blur();};i.focus({preventScroll:true});}
  if(lock)Sound.lock();tick();
}
function crowd(){const el=$("#crowd");if(!el||S.phase!=="question")return;if(few()){el.replaceChildren();el.dataset.h="";return;}
  const here=S.players.filter(p=>p.online||p.in),out=here.filter(p=>!p.in),n=here.length-out.length;
  if(!el.firstChild)el.innerHTML=`<b></b><div class="faces"></div>`;
  const h=`${S.me.answer!==undefined?`<span class="locked">Locked in!</span> `:""}${S.me.answer!==undefined&&out.length&&out.length<4?"Waiting for "+esc(list(out.map(p=>p.name))):n+" of "+here.length+" answered"}`;if(el.dataset.h!==h){el.dataset.h=h;el.firstChild.innerHTML=h;}faces(el.lastChild,S.at,here);}
function result(again){
  shown=S.at;const me=S.me,r=S.result,q=S.q,t=S.round.type,won=me.gain>0,none=me.answer===undefined;let h,more="";
  if(none)h="No answer";else if(t==="vote")h=won?"You read the room":"Nobody's with you";
  else if(t==="guess"){const g=r.guesses.find(x=>x.pid===me.id);h=!g||g.place>2?"Not close enough":g.place===1?(r.answer===g.v?"Spot on!":"Closest guess!"):"Second closest";}
  else h=won?quip(YES,S.at):quip(NO,S.at);
  if(t==="choice"||t==="tf")more=`<div class="picks">${q.opts.map((o,i)=>`<div class="${r.right[i]?"w":""} ${me.answer===i?"my":""}"><b>${esc(o.t)}</b><span>${r.picks[i].map(id=>face(who(id))).join("")||"Nobody"}</span></div>`).join("")}</div>`;
  if(t==="vote"){const max=Math.max(1,...r.counts);more=`<div class="tally">${q.opts.map((o,i)=>({o,n:r.counts[i],w:r.right[i]})).filter(x=>x.n).sort((a,b)=>b.n-a.n).map(x=>`<div class="${x.w?"w":""}">${face(x.o)}<b>${esc(x.o.t)}</b><i style="--w:${x.n/max}"></i><em>${x.n}</em></div>`).join("")}</div>`;}
  if(t==="guess"&&r.guesses.length)more=`<h2>Everyone's guesses</h2><div class="marks">${r.guesses.map(g=>`<div class="${g.place<3?"ok":""}"><b>${esc(who(g.pid).name)}</b><span>${g.v}</span></div>`).join("")}</div>`;
  if(t==="emoji"&&r.typed.length)more=`<h2>What everyone put</h2>${me.remote?`<p class="hint">Marked wrong? Tap it to change it.</p>`:""}<div class="marks">${r.typed.map(x=>`<${me.remote?"button":"div"} class="${x.ok?"ok":""}" data-p="${x.pid}"><b>${esc(who(x.pid).name)}</b><span>${esc(x.t)}</span><em>${x.ok?"Right":"Wrong"}</em></${me.remote?"button":"div"}>`).join("")}</div>`;
  app.innerHTML=`<div class="res ${again?"still":""}"><section class="mark ${won?"won":"lost_"}"><h1>${h}</h1>${won?`<b class="gain">+${me.gain}</b>`:""}</section>
  <p class="was ${q.emoji?"em":""}">${q.emoji||esc(q.text)}</p>
  <section class="slip"><p class="kick">${t==="vote"?"The room says":"The answer"}</p><p class="ans">${esc(r.answer)}${r.unit?` ${esc(r.unit)}`:""}</p>${r.fact?`<p>${esc(r.fact)}</p>`:""}${none||t==="choice"||t==="tf"?"":`<p class="hint">You said ${esc(label(me.answer))}</p>`}</section>
  <h2 id="lead">Leaderboard${S.players.some(p=>p.gain)?"":` <small>No points for anyone</small>`}</h2>${liveBoard(S.players,me.id,r.fastest,again)}<div data-spot></div>${more}${waiting()}<p class="err" role="alert"></p></div>`;
  $$("button[data-p]").forEach(b=>b.onclick=()=>press("mark",{pid:b.dataset.p}));
  if(!again){climb($(".live"),S.players,p=>p.score-p.gain,1700);setTimeout(()=>follow(S&&S.at),1200);if(won){Sound.right();if(navigator.vibrate)navigator.vibrate([40,40,90]);confetti(60,.5,.3);}else if(!none)Sound.wrong();}
}
// On a small phone, bring the leaderboard up before it starts moving, unless they're already scrolling
function follow(at){const o=$(".live"),h=$("#lead");if(!o||!h||at!==shown||scrollY>4)return;
  const need=o.getBoundingClientRect().bottom+14-(bar.hidden?innerHeight:bar.getBoundingClientRect().top),most=h.getBoundingClientRect().top-10;if(need>0)scrollTo({top:Math.min(need,most),behavior:calm?"auto":"smooth"});}
function board(still){
  const me=S.me,l=S.players,tie=l.length>1&&l[0].score===l[1].score;
  app.innerHTML=`<section class="stand"><p class="kick">After round ${S.round.n} of ${S.round.of}</p><h1>${me.rank===1?(tie?"You're tied for first!":"You're in the lead!"):`You're ${ordinal(me.rank)}`}</h1>${me.joke?`<section class="slip joke"><p class="kick">You got the Christmas joke. Read it out loud!</p><p><b>${esc(me.joke[0])}</b></p><button class="quiet" id="punch">Show the punchline</button></section>`:S.joker?`<p class="slip jk"><b>${esc(S.joker)}</b> has a cracker joke to read out.</p>`:""}
  <div data-spot></div><ol class="table">${l.map(p=>row(p,`<em class="move">${p.rank<p.was?"▲ "+(p.was-p.rank):p.rank>p.was?"▼ "+(p.rank-p.was):""}</em>`)).join("")}</ol>${waiting()}</section>`;
  if(me.joke)$("#punch").onclick=e=>{const d=document.createElement("p");d.innerHTML=`<b class="punch">${esc(me.joke[1])}</b>`;e.target.replaceWith(d);};
  if(!still&&leads())Sound.tune("deck",.3);
  if(still||calm)return;
  // Start in last round's order, count the points up, then slide everyone to their new place
  climb($(".table"),l,p=>p.from);
}
function final(still){
  const me=S.me,l=S.players,win=l.filter(p=>p.rank===1),w=me.rank===1,top=l.slice(0,few()&&l.length===4?4:3),order=[1,0,2,3].filter(i=>top[i]);
  app.innerHTML=`<section class="fin ${still?"still":""}"><p class="kick">The final scores</p><h1>${w?(win.length>1?"You tied for the win!":"You won!"):`${esc(list(win.map(p=>p.name)))} ${win.length>1?"win":"wins"}!`}</h1>
  <div class="podium">${order.map(i=>`<div class="step s${top[i].rank}" style="--d:${[2.2,1.2,.3,.1][i]}s">${few()?fig(top[i],top[i].rank===1?"win":"dance"):`${top[i].rank===1?crown(1):""}${face(top[i])}<b>${esc(top[i].name)}</b>`}<div><strong>${top[i].rank}</strong><span>${top[i].score}</span></div></div>`).join("")}</div>
  <div class="later"><p class="own">${w?"The paper hat is yours to keep.":`You finished ${ordinal(me.rank)} with ${points(me.score)}.`}</p>${S.awards.length?`<div class="awards">${S.awards.map(a=>`<p><span>${esc(a.t)}</span><b>${esc(a.who)}</b><em>${esc(a.s)}</em></p>`).join("")}</div>`:""}<ol class="table">${l.map(p=>row(p)).join("")}</ol></div></section>`;
  if(!still)setTimeout(()=>{if(!S||S.phase!=="final")return;Sound.bang();confetti(w?160:80);if(leads())Sound.tune("wish",.5);else if(w)Sound.win();},calm?0:2800);
}

// ---- the host's buttons, always in reach at the bottom
let barKey="";
function drawRemote(){
  const on=S.me.remote;
  bar.hidden=!on;document.body.classList.toggle("has-remote",!bar.hidden);
  const k=on?S.at+S.paused+S.label:"";if(k===barKey)return;barKey=k;
  if(!on)return;const at=S.at,q=S.phase==="question";
  bar.innerHTML=`<div>${q?`<button class="quiet" id="rp">${S.paused?"Carry on":"Pause"}</button>`:""}<button class="${q||S.phase==="final"?"quiet":"go"}" id="rn">${esc(S.label)}</button></div>`;
  $("#rn").onclick=async e=>{e.target.disabled=true;await press("next",{at});e.target.disabled=false;};if(q)$("#rp").onclick=()=>press("pause");
}

// ---- the menu: scores, the QR code for latecomers, and the host's other jobs
let sheetKey="",sure=null,picked="";
function openSheet(){sheetKey="";sure=null;picked="";drawSheet(true);sheet.showModal();sheet.scrollTop=0;}
sheet.onclick=e=>{if(e.target===sheet)sheet.close();};
function drawSheet(force){
  if(!force&&!sheet.open)return;const me=S.me,host=me.remote,p=S.phase,hide=p==="reveal"&&shown!==S.at;
  const k=JSON.stringify([S.players.map(x=>[x.id,x.score,x.online,x.pic]),p,host,sure,picked,hide]);if(k===sheetKey)return;sheetKey=k;const y=sheet.scrollTop;
  const btn=(id,t,yes)=>`<button type="button" class="${sure===id?"go":"quiet"}" data-do="${id}">${sure===id?yes:t}</button>`;
  sheet.innerHTML=`<div class="sheethead"><h2>${host?"You're the host":"Players"}</h2><button type="button" class="quiet" data-do="close">Close</button></div><p class="err" role="alert"></p>
  <ol class="table">${(hide?[]:S.players).map(x=>row(x,(x.id===S.remote?`<em class="tag">Host</em>`:"")+(x.online?"":`<em class="tag">Away</em>`)+(host&&x.id!==me.id?`<button type="button" class="dots" data-do="pick:${x.id}" aria-expanded="${picked===x.id}" aria-label="Options for ${esc(x.name)}">•••</button>`:""))+(host&&picked===x.id?`<li class="jobs">${btn("give:"+x.id,"Make host","Tap again to make them host")}${btn("kick:"+x.id,"Remove","Tap again to remove")}</li>`:"")).join("")}</ol>
  ${invite(false)}<div class="stack">${host&&["intro","question","reveal"].includes(p)?btn("skip","Skip the rest of this round","Tap again to skip the round"):""}${host&&p!=="lobby"?btn("reset","Back to the waiting room","Tap again: all scores go back to zero"):""}${host&&S.players.length>1?btn("clear","Remove everyone else","Tap again to empty the waiting room"):""}${btn("photo",me.pic?"Change my photo":"Add my photo")}${btn("sound",Sound.on?"Turn sound off":"Turn sound on")}</div>
  <p class="hint">${host?`Want it on a laptop too? Log in at ${esc(link())}/host there.${ROOM&&localStorage[HOSTPASS]?` Your passcode is ${esc(localStorage[HOSTPASS])}. You can use it on another phone too, if yours dies.`:""}`:`<a class="link" href="${HOST}">Host login</a>`}</p>`;
  sheet.scrollTop=y;wireShare(sheet);
  $$("[data-do]",sheet).forEach(b=>b.onclick=async()=>{const[id,pid]=b.dataset.do.split(":");
    if(id==="close")return sheet.close();
    if(id==="pick"){picked=picked===pid?"":pid;sure=null;return drawSheet();}
    if(id==="sound"){Sound.on=!Sound.on;localStorage.quizMute=Sound.on?"0":"1";Sound.join();sheetKey="";return drawSheet();}
    if(id==="photo")return pickPhoto(false,async err=>{if(err){const e=$("#sheet .err");if(e)e.textContent=err;}else await say("/api/photo",{photo:snap});});
    if(sure!==b.dataset.do){sure=b.dataset.do;return drawSheet();}
    sure=null;const r=await press(id,pid?{pid}:{});if(!r.error&&id!=="kick")sheet.close();else drawSheet();});
}
function tick(){const i=$(".bar i");if(!i||!S||S.phase!=="question")return;const l=Clock.now(),s=Math.ceil(l/1000);i.style.transform=`scaleX(${l/Clock.total})`;const a=$(".ask");a.classList.toggle("hot",s<=5);const b=$(".secs");if(b.textContent!==""+s)b.textContent=s;}
setInterval(tick,100);
// The practice quiz has an extra strip along the top
function testBar(){if(document.querySelector("script[src='/test.js']"))return;const s=document.createElement("script");s.src="/test.js";s.onload=()=>S&&testBar();document.body.append(s);}
stayAwake();
document.addEventListener("visibilitychange",()=>{if(document.hidden&&token)navigator.sendBeacon(BASE+"/api/away",new Blob([JSON.stringify({token})],{type:"application/json"}));});
if(location.pathname===HOST)hostScreen();else if(token)connect();else startScreen();
