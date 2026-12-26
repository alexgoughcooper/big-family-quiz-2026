chain($("#chain"));
const app=$("#app"),KEY=new URLSearchParams(location.search).get("key")||localStorage[HOSTKEY]||"",boss=!!KEY||!ROOM&&["localhost","127.0.0.1","[::1]"].includes(location.hostname);
let S=null,key="",seen=new Set(),beep=0,crowdKey="";
const act=async(type,d={})=>{const r=await post(BASE+"/api/act",{type,key:KEY,...d});if(/^Only the host/.test(r.error||""))location.href=HOST;return r;}; // an old login
listen(()=>BASE+"/events"+(KEY?"?key="+encodeURIComponent(KEY):""),s=>{if(s.out){location.href="/";return;}const first=!S;S=s;Clock.set(s.clock);draw(first);setStage();});

const names=(ids,f=p=>p.name)=>ids.map(i=>S.players.find(p=>p.id===i)).filter(Boolean).map(f);
const ring=()=>`<div class="ring" role="timer"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/><circle class="run" cx="50" cy="50" r="43" pathLength="100"/></svg><b></b></div>`;
const head=clock=>`<header class="qhead"><div><p class="kick">${esc(S.round.title)}${S.q.mult>1?` <b class="x2">Double points</b>`:""}</p><div class="segs" aria-label="Question ${S.q.n} of ${S.q.of}">${Array.from({length:S.q.of},(_,i)=>`<i class="${i<S.q.n?"on":""}"></i>`).join("")}</div></div>${clock?ring():""}</header>`;

function draw(first){
  const p=S.phase;controls();crowd();
  if(p==="lobby")return lobby(first);
  const k=S.at+"|"+(p==="reveal"?JSON.stringify([S.result,S.players.map(x=>x.gain)]):p==="scores"?"":p==="final"?"":S.paused);if(k===key)return;
  const same=key.split("|")[0]===S.at;if(!same)Sound.hush();key=k;document.body.dataset.phase=p;
  if(p==="intro"){app.innerHTML=`<section class="intro">${mascot(S.round.n-1)}<p class="kick">Round ${S.round.n} of ${S.round.of}</p><h1>${esc(S.round.title)}</h1><p class="sub">${esc(S.round.kicker)}</p><ul>${S.round.how.map(h=>`<li>${esc(h)}</li>`).join("")}</ul></section>`;if(!first){santa();Sound.bells();}}
  else if(p==="question"){const q=S.q,t=S.round.type;beep=0;
    app.innerHTML=`<section class="ques ${S.paused?"paused":""}">${head(true)}<div class="mid">${q.emoji?`<p class="emoji">${q.emoji}</p><p class="sub">${esc(q.hint)}</p>`:`<h2>${esc(q.text)}</h2>${q.note?`<p class="sub">${esc(q.note)}</p>`:""}`}</div>${q.opts?`<div class="opts ${t} ${q.opts.length>8?"many":""}">${q.opts.map((o,i)=>`<div class="opt c${i%4}">${t==="vote"?face(o):t==="choice"?`<i>${"ABCD"[i]}</i>`:""}<span>${esc(o.t)}</span></div>`).join("")}</div>`:`<p class="typeit">Type your ${t==="guess"?"guess":"answer"} on your phone</p>`}${S.paused?`<p class="pausedtag">Paused</p>`:""}</section>`;if(!same){Sound.rise();if(S.q.mult>1&&!first)doubled();}}
  else if(p==="reveal")reveal(same||first);
  else if(p==="scores")board(first);
  else final(first);
}
function lobby(first){
  if(key!=="lobby"+S.url){key="lobby"+S.url;document.body.dataset.phase="lobby";seen=new Set();const n=S.qr?S.qr.length:0;
    const qr=S.qr?`<svg class="qr" viewBox="-3 -3 ${n+6} ${n+6}" shape-rendering="crispEdges" role="img" aria-label="QR code to join"><rect x="-3" y="-3" width="${n+6}" height="${n+6}" fill="#fff"/><path fill="#2a0820" d="${S.qr.map((r,y)=>r.map((c,x)=>c?`M${x} ${y}h1v1h-1z`:"").join("")).join("")}"/></svg>`:"";
    app.innerHTML=`<section class="lobby"><div class="ticket">${qr}<p>${S.code?"<b>Scan to join</b>":`Scan to join, or open<br><b>${esc(S.url.replace(/^https?:\/\//,""))}</b>`}</p></div><div><h1>${esc(S.title)}</h1><p class="sub">${S.code||location.protocol==="https:"?"Everyone plays on their own phone. Point your camera at the QR code to join.":"Everyone plays on their own phone. Join this house's Wi-Fi first."}</p><div class="room"></div><div data-spot></div></div></section>`;}
  $(".room").classList.toggle("full",S.players.length>10);
  if(few()&&S.players.length)$(".room").innerHTML="";else $(".room").innerHTML=S.players.length?S.players.map(p=>`<span class="seat ${seen.has(p.id)?"":"new"} ${p.online?"":"away"}">${face(p)}<b>${esc(p.name)}</b></span>`).join(""):`<p class="sub">Waiting for the first player…</p>`;
  let n=0;S.players.forEach(p=>{if(!seen.has(p.id)){seen.add(p.id);n++;}});if(n&&!first)Sound.join();
}
function reveal(still){
  const r=S.result,t=S.round.type,q=S.q,won=S.players.filter(p=>p.gain>0);let extra="";
  if(t==="vote"){const max=Math.max(1,...r.counts);extra=`<div class="votes">${q.opts.map((o,i)=>({o,n:r.counts[i],w:r.right[i]})).filter(x=>x.n).sort((a,b)=>b.n-a.n).slice(0,6).map(x=>`<div class="${x.w?"w":""}">${face(x.o)}<b>${esc(x.o.t)}</b><i style="--w:${x.n/max}"></i><em>${x.n}</em></div>`).join("")}</div>`;}
  if(t==="guess")extra=`<div class="said">${r.guesses.map(g=>`<span class="${g.place<3?"w":""}"><b>${names([g.pid],p=>esc(p.name))[0]||""}</b> ${g.v}</span>`).join("")}</div>`;
  if(t==="emoji")extra=`<div class="said">${r.typed.slice(0,12).map(x=>`<button type="button" data-p="${x.pid}" class="${x.ok?"w":""}" ${boss?`title="Mark as ${x.ok?"wrong":"right"}"`:"disabled"}><b>${names([x.pid],p=>esc(p.name))[0]||""}</b> ${esc(x.t)}</button>`).join("")}</div>`;
  const half=HALF;
  app.innerHTML=`<section class="reveal ${still?"still":""}">${head(false)}<p class="was ${q.emoji?"em":""}">${q.emoji||esc(q.text)}</p><div class="cracker"><div class="half l">${half}</div><div class="half r">${half}</div><div class="flash"></div><div class="slip"><p class="ans ${r.answer.length>18?"long":""}">${esc(r.answer)}${r.unit?` <small>${esc(r.unit)}</small>`:""}</p>${r.fact?`<p>${esc(r.fact)}</p>`:""}</div></div><div class="after">${extra}</div><aside style="--rows:${S.players.length}"><h2>Leaderboard</h2>${liveBoard(S.players,"",r.fastest,still)}${won.length?"":`<p class="sub">No points for anyone</p>`}</aside></section>`;
  if(boss)$$(".said button").forEach(b=>b.onclick=()=>act("mark",{pid:b.dataset.p}));
  if(!still){climb($(".live"),S.players,p=>p.score-p.gain,2300,1000,()=>won.length&&Sound.right());holdStage(BANG);Sound.bang(BANG/1000-.1);setTimeout(()=>confetti(won.length?130:40,.5,.45),Math.max(0,BANG-100));}
}
function board(still){
  const l=S.players,row=p=>`<li data-id="${p.id}"><span class="rank">${p.rank}</span>${face(p)}<b>${esc(p.name)}</b><em class="move">${p.rank<p.was?"▲ "+(p.was-p.rank):p.rank>p.was?"▼ "+(p.rank-p.was):""}</em><span class="pts">${still?p.score:p.from}</span></li>`;
  app.innerHTML=`<section class="board"><h1>${l.length>1&&l[0].score>l[1].score?`Out in front: ${esc(l[0].name)}`:"It's neck and neck"}</h1><ol class="${l.length>6?"two":""}" style="--rows:${l.length>6?Math.ceil(l.length/2):l.length}">${l.map(row).join("")}</ol>${S.joker?`<p class="slip jk">There's a Christmas joke on <b>${esc(S.joker)}</b>'s phone. Read it out loud!</p>`:""}</section>`;
  if(!still)Sound.tune("deck",.3);
  if(still||calm){$$(".pts").forEach((e,i)=>e.textContent=l[i].score);return;}
  // Start in last round's order, count the points up, then slide everyone to their new place
  const lis=$$(".board li"),box=lis.map(e=>e.getBoundingClientRect()),old=[...l].sort((a,b)=>b.from-a.from||a.name.localeCompare(b.name));
  lis.forEach((e,i)=>{const o=box[old.indexOf(l[i])];e.style.transform=`translate(${o.left-box[i].left}px,${o.top-box[i].top}px)`;});
  const t0=performance.now(),D=1300,pts=$$(".pts");let n=0;(function f(t){if(!pts[0].isConnected)return;const u=Math.min(1,Math.max(0,(t-t0-400)/D)),e=1-(1-u)**3;pts.forEach((x,i)=>x.textContent=Math.round(l[i].from+(l[i].score-l[i].from)*e));if(u>0&&u<1&&++n%5===0)Sound.tone(500+u*500,0,.04,"square",.03);
    if(u<1)requestAnimationFrame(f);else{lis.forEach(x=>{x.classList.add("slide");x.style.transform="";});$(".board").classList.add("moved");Sound.right();}})(t0);
}
function final(still){
  const l=S.players,top=l.slice(0,few()&&l.length===4?4:3),order=[1,0,2,3].filter(i=>top[i]),win=l.filter(p=>p.rank===1);
  app.innerHTML=`<section class="final ${still?"still":""} ${win.length>1?"ties":""}"><h1>${win.length>1?"The winners are":"The winner is"} ${win.map(p=>esc(p.name)).join(" and ")}!</h1><div class="podium">${order.map(i=>`<div class="step s${top[i].rank}" style="--d:${[2.6,1.4,.3,.1][i]}s">${few()?fig(top[i],top[i].rank===1?"win":"dance","span"):`${top[i].rank===1?crown(1):""}${face(top[i])}<b>${esc(top[i].name)}</b>`}<div><strong>${top[i].rank}</strong><span>${top[i].score} points</span></div></div>`).join("")}</div>
  <div class="awards">${S.awards.map(a=>`<p><span>${esc(a.t)}</span><b>${esc(a.who)}</b><em>${esc(a.s)}</em></p>`).join("")}</div>${l.length>top.length?`<p class="rest">${l.slice(top.length).map(p=>`${p.rank}. ${esc(p.name)} <b>${p.score}</b>`).join("<i></i>")}</p>`:""}</section>`;
  if(!still)setTimeout(()=>{if(S.phase!=="final")return;Sound.bang();Sound.tune("wish",.5);confetti(220);setTimeout(()=>confetti(120,.2,.4),700);setTimeout(()=>confetti(120,.8,.4),1200);},calm?0:3000);
}
function crowd(){const q=S.phase==="question",el=$("#crowd");if(!q||few()){el.replaceChildren();crowdKey="";return;}
  const k=S.players.map(p=>p.id+p.in+p.online+p.pic).join();if(k===crowdKey)return;const before=crowdKey;crowdKey=k;const here=S.players.filter(p=>p.online||p.in),n=here.filter(p=>p.in).length;
  if(!el.firstChild)el.innerHTML=`<b></b><div class="faces"></div>`;el.firstChild.textContent=`${n} of ${here.length} answered`;
  if(faces(el.lastChild,S.at,here)&&before)Sound.tone(520+n*40,0,.08,"triangle",.12);}

// ---- controls
function controls(){if(!boss)return;$("#controls").hidden=false;$("#next").textContent=S.label;$("#next").className=["question","final"].includes(S.phase)?"quiet":"go";$("#next").disabled=S.phase==="lobby"&&!S.players.length;$("#pause").hidden=S.phase!=="question";$("#pause").textContent=S.paused?"Carry on":"Pause";
  $("#skip").hidden=!["intro","question","reveal"].includes(S.phase);$("#menu").hidden=!S.players.length;sound();if($("#people").open)people();}
const go=async()=>{if(!S||$("#next").disabled)return;await act("next",{at:S.at});};
$("#next").onclick=e=>{e.currentTarget.blur();go();};$("#pause").onclick=e=>{e.currentTarget.blur();act("pause");};$("#skip").onclick=()=>sure("Skip the rest of this round?","Skip it","skip");
const sound=()=>{$("#sound").textContent=Sound.on&&Sound.ready()?"Sound on":"Turn sound on";};
$("#sound").onclick=()=>{const was=Sound.on&&$("#sound").textContent==="Sound on";Sound.on=!was;localStorage.quizMute=was?"1":"0";Sound.wake();setTimeout(()=>{sound();if(Sound.on)Sound.join();},120);};
$("#full").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});
document.addEventListener("fullscreenchange",()=>{$("#full").textContent=document.fullscreenElement?"Exit full screen":"Full screen";});
addEventListener("pointerdown",()=>setTimeout(()=>S&&sound(),150));
addEventListener("keydown",e=>{if(!boss||e.repeat||$("#people").open||e.target.closest("button,input"))return;if(e.key===" "||e.key==="ArrowRight"||e.key==="Enter"){e.preventDefault();go();}if(e.key==="p"&&S.phase==="question")act("pause");});
function sure(q,yes,type,d){const g=$("#people");g.innerHTML=`<h2>${esc(q)}</h2><div class="row"><button class="quiet" data-no>Cancel</button><button class="go" data-yes>${esc(yes)}</button></div>`;$("[data-no]",g).onclick=()=>g.close();$("[data-yes]",g).onclick=()=>{g.close();act(type,d);};g.dataset.mode="ask";if(!g.open)g.showModal();}
function people(){const g=$("#people");if(g.dataset.mode==="ask")return;g.innerHTML=`<h2>Players</h2><ul>${S.players.map(p=>`<li>${face(p)}<b>${esc(p.name)}</b><span>${p.online?"":"Away"}</span><button class="link" data-p="${p.id}">Remove</button></li>`).join("")}</ul><div class="row"><button class="quiet" data-new>Restart the quiz</button><button class="go" data-no>Done</button></div>`;
  $("[data-no]",g).onclick=()=>g.close();$("[data-new]",g).onclick=()=>sure("Restart from the beginning? All scores go back to zero.","Restart","reset");$$("[data-p]",g).forEach(b=>b.onclick=()=>{const p=S.players.find(x=>x.id===b.dataset.p);if(p)sure(`Remove ${p.name} and their score?`,"Remove","kick",{pid:p.id});});}
$("#menu").onclick=()=>{const g=$("#people");g.dataset.mode="list";people();if(!g.open)g.showModal();};
setInterval(()=>{const r=$(".ring");if(!r||!S||S.phase!=="question")return;const l=Clock.now(),s=Math.ceil(l/1000);$("b",r).textContent=s;$(".run",r).style.strokeDashoffset=100-100*l/Clock.total;r.classList.toggle("hot",s<=5);
  if(Clock.on&&s<=5&&s>0&&s!==beep){beep=s;s===1?Sound.last():Sound.tick();}},100);
stayAwake();
