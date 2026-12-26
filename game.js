// The game itself: rules, scoring and what each screen is allowed to see.
// server.js runs it on a Mac, worker.js runs it on Cloudflare.
const crypto=require("crypto"),{qr}=require("./qr"),{botAnswer,botNames}=require("./bots");
const id=n=>crypto.randomBytes(n).toString("hex");
const CROWNS=8,shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};

const names=l=>l.length<2?l.join(""):l.slice(0,-1).join(", ")+" and "+l[l.length-1];
// ---- typed answers: ignores capitals, accents, punctuation and small words, and allows a few typos
const norm=s=>String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/&/g," and ").replace(/[^a-z0-9]+/g," ").trim().split(" ").filter(w=>w&&!["the","a","an","and","of"].includes(w)).join("");
function dist(a,b){let p=Array.from({length:b.length+1},(_,k)=>k);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[b.length];}
const matches=(t,list)=>{t=norm(t);return!!t&&list.some(a=>{const w=norm(a);return dist(t,w)<=(w.length<=3?0:w.length<=6?1:w.length<=10?2:3);});};


// address(): where phones join. save(state): keeps the game safe. saved: a game to carry on with.
// resume: whether a question that was running carries on by itself, or waits, paused.
// photos: where players' pictures are kept, put(id,bytes) and del(id). Players only carry the id.
// test: a practice quiz with made-up players, where any screen can be jumped to.
function createGame({content,address,code="",save,saved,resume,test=false,photos={put(){},del(){}}}){
const R=content.rounds;
const fresh=(players=[])=>({phase:"lobby",ri:0,qi:0,opts:null,answers:{},result:null,remain:0,paused:false,remote:null,joker:null,
  players:players.map(p=>({...p,score:0,base:0,gain:0,shown:0,prev:0,fast:0,close:0,votes:0,bump:{}}))});
let S=saved||fresh(),endsAt=0,timer=null,allIn=null,frozen=false,botTimers=[];
const streams=new Set();
const round=()=>R[S.ri],quest=()=>round().questions[S.qi],byToken=t=>typeof t==="string"&&t?S.players.find(p=>p.token===t):null;
// A locked phone keeps its connection open, so phones say when they're put away. After 8 seconds they count as gone.
const AWAY=8000,away=new Map();
const online=p=>!!p.bot||[...streams].some(s=>s.pid===p.id)&&!(Date.now()-away.get(p.id)>=AWAY);
// The family vote needs at least three people, so it's skipped with fewer.
const playable=i=>R[i]&&(R[i].type!=="vote"||S.players.length>=3);
const nextRound=()=>{for(let i=S.ri+1;i<R.length;i++)if(playable(i))return i;return -1;};

// ---- the clock
function stopClock(){clearTimeout(timer);clearTimeout(allIn);timer=allIn=null;botTimers.forEach(clearTimeout);botTimers=[];}
function runClock(ms){stopClock();S.remain=ms;endsAt=Date.now()+ms;timer=frozen?null:setTimeout(finish,ms+300);if(test)botsPlay(ms);}
const left=()=>timer?Math.max(0,endsAt-Date.now()):S.remain;
function ask(){
  const r=round(),q=quest();S.phase="question";S.answers={};S.result=null;S.paused=false;
  S.players.forEach(p=>{p.base=p.score;p.gain=0;p.bump={};});
  S.opts=r.type==="choice"?shuffle(q.opts.map((t,k)=>({t,ok:k===0}))):r.type==="tf"?(r.labels||["True","Tinsel"]).map((t,k)=>({t,ok:q.a===!k})):r.type==="vote"?S.players.map(p=>({t:p.name,pid:p.id,crown:p.crown})):null;
  runClock(r.time*1000);
}
function checkAllIn(){
  if(S.phase!=="question"||S.paused||frozen||allIn)return;
  const here=S.players.filter(online);
  if(here.length&&here.every(p=>S.answers[p.id]))allIn=setTimeout(()=>{allIn=null;finish();},900);
}
function finish(){if(S.phase!=="question")return;stopClock();S.remain=0;S.paused=false;S.phase="reveal";grade();push();}

// ---- scoring: 1 point for a right answer, and 1 more for whoever got there first. The last questions of each round are
// worth double: 2 for right, plus the same 1 for the fastest. Can run again, when a typed answer is marked by hand.
const doubles=r=>r.questions.length>4?2:1;
const worth=(r,i)=>i>=r.questions.length-doubles(r)?2:1;
function grade(){
  const r=round(),q=quest(),x2=worth(r,S.qi),A=S.answers,gain={},bump={},res={fact:q.fact||""};
  const give=(pid,n)=>gain[pid]=(gain[pid]||0)+n,stat=(pid,k,n=1)=>{(bump[pid]=bump[pid]||{})[k]=n;};
  const entries=Object.entries(A).filter(([pid])=>S.players.some(p=>p.id===pid));
  if(r.type==="guess"){
    const l=entries.map(([pid,a])=>({pid,v:a.v,off:Math.abs(a.v-q.a)})).sort((x,y)=>x.off-y.off);
    l.forEach(x=>{const place=l.filter(y=>y.off<x.off).length;x.place=place+1;if(place<2)give(x.pid,place?x2:x2+1);if(!x.off)give(x.pid,1);if(!place)stat(x.pid,"close");});
    res.answer=q.a.toLocaleString("en-GB");res.unit=q.unit;res.guesses=l.map(x=>({pid:x.pid,v:x.v.toLocaleString("en-GB"),place:x.place}));
  }else if(r.type==="vote"){
    const n=S.opts.map((o,k)=>entries.filter(([,a])=>a.v===k).length),top=Math.max(0,...n);
    const won=top>=2?S.opts.filter((o,k)=>n[k]===top):[];
    entries.forEach(([pid,a])=>{if(top>=2&&n[a.v]===top)give(pid,x2);});S.opts.forEach((o,k)=>{if(n[k])stat(o.pid,"votes",n[k]);});
    res.counts=n;res.winners=won.map(o=>o.pid);res.answer=won.length?names(won.map(o=>o.t)):"No agreement at all";res.right=S.opts.map((o,k)=>top>=2&&n[k]===top);
    res.fact=won.length?(won.length>1?"It's a tie. ":"")+top+(won.length>1?" votes each.":" votes. The family has spoken."):"Nobody got more than one vote, so there are no points.";
  }else{
    if(r.type==="emoji")entries.forEach(([,a])=>{if(a.marked===undefined)a.ok=matches(a.v,[q.a,...(q.alias||[])]);else a.ok=a.marked;});
    else entries.forEach(([,a])=>{a.ok=S.opts[a.v].ok;});
    const right=entries.filter(([,a])=>a.ok).sort((x,y)=>x[1].ms-y[1].ms);
    right.forEach(([pid],k)=>{give(pid,k?x2:x2+1);if(!k)stat(pid,"fast");});res.fastest=right[0]?right[0][0]:null;
    if(r.type==="emoji"){res.answer=q.a;res.typed=entries.sort((x,y)=>x[1].ms-y[1].ms).map(([pid,a])=>({pid,t:a.v,ok:a.ok}));}
    else{res.right=S.opts.map(o=>!!o.ok);res.answer=S.opts.find(o=>o.ok).t;res.counts=S.opts.map((o,k)=>entries.filter(([,a])=>a.v===k).length);}
  }
  if(S.opts&&r.type!=="vote")res.picks=S.opts.map((o,k)=>entries.filter(([,a])=>a.v===k).map(([pid])=>pid));
  S.players.forEach(p=>{for(const k in p.bump||{})p[k]-=p.bump[k];p.bump=bump[p.id]||{};for(const k in p.bump)p[k]+=p.bump[k];p.gain=gain[p.id]||0;p.score=p.base+p.gain;});
  S.result=res;
}

// ---- moving through the night: one button does it all
function next(){
  if(S.phase==="lobby"){if(!S.players.length)return"Nobody has joined yet.";S.ri=0;S.qi=0;S.phase="intro";}
  else if(S.phase==="intro"){S.qi=0;ask();}
  else if(S.phase==="question")finish();
  else if(S.phase==="reveal"){if(S.qi<round().questions.length-1){S.qi++;ask();}else scores();}
  else if(S.phase==="scores"){const n=nextRound();if(n<0){S.phase="final";S.doneAt=Date.now();}else{S.ri=n;S.qi=0;S.phase="intro";}S.players.forEach(p=>p.gain=0);}
  else if(S.phase==="final"){const r=S.remote;S=fresh(S.players);S.remote=r;}
}
function scores(){S.phase="scores";S.joker=null;S.players.forEach(p=>{p.prev=p.shown;p.shown=p.score;});const l=S.players.filter(online);if(l.length)S.joker=l[crypto.randomInt(l.length)].id;}
const label=()=>({lobby:"Start the quiz",intro:"Start the round",question:"Show the answer",reveal:S.qi>=round().questions.length-1?"See the scores":worth(round(),S.qi+1)>1?"Next: double points":"Next question",scores:nextRound()<0?"Crown the winner":"Next: "+R[nextRound()].title,final:"Play again"})[S.phase];
function act(b){
  switch(b.type){
    // "at" is where the screen was when the button was pressed, so a double tap never skips a question
    case"next":return b.at!==where()?"stale":next();
    case"pause":if(S.phase!=="question")return"stale";if(S.paused){S.paused=false;runClock(S.remain);checkAllIn();}else{const l=left();stopClock();S.remain=l;S.paused=true;}return;
    case"skip":if(!["intro","question","reveal"].includes(S.phase))return"stale";stopClock();S.paused=false;if(S.phase==="question")S.players.forEach(p=>p.gain=0);scores();return;
    case"mark":{const a=S.answers[b.pid];if(S.phase!=="reveal"||round().type!=="emoji"||!a)return"stale";a.marked=!a.ok;grade();return;}
    case"kick":{const p=S.players.find(x=>x.id===b.pid);if(p)setPhoto(p,null);S.players=S.players.filter(p=>p.id!==b.pid);if(S.remote===b.pid)S.remote=null;if(S.phase==="reveal")grade();checkAllIn();for(const s of [...streams])if(s.pid===b.pid){streams.delete(s);send(s,{out:true});s.end();}return;}
    case"give":if(!S.players.some(p=>p.id===b.pid))return"stale";S.remote=b.pid;return;
    // Empty the waiting room, apart from the host
    case"clear":{const was=S.remote;S.players.filter(p=>p.id!==was).forEach(p=>act({type:"kick",pid:p.id}));stopClock();S=fresh(S.players);S.remote=was;return;}
    case"reset":{const was=S.remote;stopClock();S=fresh(S.players);S.remote=was;return;}
  }
  return"Unknown button.";
}
const where=()=>[S.phase,S.ri,S.qi].join(".");

// ---- what each screen is allowed to see. Answers are only sent once they've been revealed.
let qrFor="",qrGrid=null;
function view(pid,withQr){
  const list=S.players.map(p=>({id:p.id,name:p.name,crown:p.crown,pic:p.pic,score:p.score,gain:p.gain,online:online(p),in:!!S.answers[p.id]&&S.phase==="question",rank:1+S.players.filter(x=>x.score>p.score).length,from:p.prev,was:1+S.players.filter(x=>x.prev>p.prev).length})).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
  const o={title:content.title,phase:S.phase,at:where(),players:list,label:label(),paused:S.paused,remote:S.remote,tv:[...streams].some(s=>s.boss)};
  if(test)o.test={rounds:R.map(r=>r.title),frozen,bots:S.players.filter(p=>p.bot).length,playing:playable(R.findIndex(r=>r.type==="vote"))};
  if(S.phase!=="lobby"&&S.phase!=="final"){const r=round(),order=R.map((_,i)=>i).filter(playable);
    o.round={n:order.indexOf(S.ri)+1,of:order.length,type:r.type,title:r.title,kicker:r.kicker,how:[...r.how,doubles(r)>1?"The last two questions are worth double.":"The last question is worth double."],count:r.questions.length};}
  if(S.phase==="question"||S.phase==="reveal"){const q=quest();
    o.q={n:S.qi+1,mult:worth(round(),S.qi),of:round().questions.length,text:q.q||"",emoji:q.emoji||"",hint:q.hint||"Name the movie",note:q.note||"",unit:q.unit||"",opts:S.opts&&S.opts.map(x=>({t:x.t,crown:x.crown,pic:x.pid&&(S.players.find(p=>p.id===x.pid)||{}).pic}))};
    o.clock={total:round().time*1000,left:left(),running:!!timer};}
  if(S.phase==="reveal")o.result=S.result;
  if(S.phase==="scores"&&S.joker){const j=S.players.find(p=>p.id===S.joker);if(j)o.joker=j.name;}
  if(S.phase==="final"){const best=(k,t,s)=>{const m=Math.max(0,...S.players.map(p=>p[k]));return m?{t,who:names(S.players.filter(p=>p[k]===m).map(p=>p.name)),s:s(m)}:null;};
    o.awards=[best("fast","Fastest fingers",m=>"First in "+m+(m>1?" times":" time")),best("close","Best guesser",m=>"Closest "+m+(m>1?" times":" time")),best("votes","Talk of the room",m=>m+(m>1?" votes":" vote"))].filter(Boolean);}
  if(pid){const me=S.players.find(p=>p.id===pid),a=S.answers[pid];if(!me)return{out:true};
    o.me={...list.find(p=>p.id===pid),remote:S.remote===pid};
    if(a&&(S.phase==="question"||S.phase==="reveal"))o.me.answer=a.v;
    if(S.phase==="scores"&&S.joker===pid)o.me.joke=content.jokes[S.ri%content.jokes.length];
  }
  o.url=address();o.code=code;if(withQr||!pid&&S.phase==="lobby"){if(qrFor!==o.url){qrFor=o.url;try{qrGrid=qr(o.url);}catch(e){qrGrid=null;}}o.qr=qrGrid;}
  return o;
}
const send=(s,o)=>s.write("data: "+JSON.stringify(o)+"\n\n");
function push(){save({...S,remain:left(),endsAt});for(const s of [...streams]){send(s,view(s.pid,!!s.pid&&!s.hasQr));s.hasQr=true;}}
// A finished quiz clears itself, names and photos included, so the next people start fresh: 15 minutes after the winner
// is crowned, or once everyone has gone and a minute has passed.
function tidy(){
  if(S.phase!=="final"||test)return;const t=Date.now()-(S.doneAt||0);
  if(t>15*60e3||t>60e3&&!streams.size){S.remote=null;act({type:"clear"});push();}
}
const ping=()=>{tidy();for(const s of [...streams])s.write(": hi\n\n");};

// A photo arrives as a small square JPEG, already shrunk by the phone.
function readPhoto(d){const m=/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof d==="string"?d:""),b=m&&Buffer.from(m[1],"base64");return b&&b.length>100&&b[0]===255&&b[1]===216&&b[2]===255?b:null;}
function setPhoto(p,bytes){if(p.pic)photos.del(p.pic);delete p.pic;if(bytes){p.pic=id(8);photos.put(p.pic,bytes);}}
// Everyone gets a colour, for their jumper and paper hat, and behind their initials if they have no photo. They are all different until they run out.
const colour=()=>{const n=Array(CROWNS).fill(0);S.players.forEach(p=>n[p.crown]++);const low=n.map((x,i)=>i).filter(i=>n[i]===Math.min(...n));return low[crypto.randomInt(low.length)];};
function join(b,boss){
  const name=String(b.name||"").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g,"").replace(/\s+/g," ").trim().slice(0,14).trim();
  if(!name)return{error:"Type your name first."};
  const pic=b.photo?readPhoto(b.photo):null;if(b.photo&&!pic)return{error:"That photo didn't work. Try another one."};
  const old=S.players.find(p=>p.name.toLowerCase()===name.toLowerCase());
  if(old&&old.id===S.remote&&!boss)return{error:"That's the host's name. Try another."};
  if(old){if(online(old))return{error:"There's already a "+old.name+" playing. Try a nickname."};old.token=id(12);if(pic)setPhoto(old,pic);return{token:old.token};} // same name coming back on another phone
  if(S.players.length>=30)return{error:"The room is full."};
  const p={id:id(4),token:id(12),name,crown:colour(),score:0,base:0,gain:0,shown:0,prev:0,fast:0,close:0,votes:0,bump:{}};if(pic)setPhoto(p,pic);S.players.push(p);return{token:p.token};
}
function answer(p,b){
  if(S.phase!=="question"||S.paused||b.at!==where())return"Too late for that one.";if(S.answers[p.id])return"You already answered.";
  const t=round().type,ms=round().time*1000-left();let v=b.v;
  if(t==="emoji"){v=String(v==null?"":v).replace(/\s+/g," ").trim().slice(0,60);if(!v)return"Type an answer first.";}
  else if(t==="guess"){v=typeof v==="string"?parseFloat(v.replace(/[^0-9.]/g,"")):NaN;if(!(v>=0&&v<1e15))return"Type a number.";}
  else if(!Number.isInteger(v)||v<0||v>=S.opts.length)return"Pick one of the answers.";
  S.answers[p.id]={v,ms};checkAllIn();
}
// A screen starts listening. It's told everything from then on, until close(s).
function open(s,token,boss){
  tidy();
  const me=byToken(token);s.pid=me?me.id:null;s.boss=!me&&!!boss;if(me)away.delete(me.id);s.write("retry: 1000\n\n");
  if(token!==null&&!me){send(s,{out:true});s.end();return;}
  streams.add(s);if(s.pid||s.boss)push();else send(s,view(null));
}
function close(s){if(!streams.delete(s))return;checkAllIn();if(s.pid||s.boss)push();}
// Everything a screen can ask for. boss: it has the host's key. Returns [status, reply].
function handle(what,b,boss){
  tidy();
  const me=byToken(b.token);
  if(what==="join"){const r=join(b,boss);if(!r.error){const p=byToken(r.token);if(boss&&b.host)S.remote=p.id;push();}return[r.error?400:200,r];}
  if(what==="act"){if(!(me&&S.remote===me.id)&&!(!b.token&&boss))return[403,{error:"Only the host can do that."}];
    const e=act(b);if(e)return[400,{error:e}];push();return[200,{}];}
  if(!me)return[401,{error:"Join first."}];
  if(what==="test"&&test){const e=testing(me,b);if(e)return[400,{error:e}];push();return[200,{}];}
  if(what==="away"){const t=Date.now();away.set(me.id,t);setTimeout(()=>{if(away.get(me.id)===t){checkAllIn();push();}},AWAY+50);return[200,{}];}
  if(what==="answer"){const e=answer(me,b);if(e)return[400,{error:e}];push();return[200,{}];}
  if(what==="photo"){const pic=b.photo?readPhoto(b.photo):null;if(b.photo&&!pic)return[400,{error:"That photo didn't work. Try another one."}];setPhoto(me,pic);push();return[200,{}];}
  if(what==="fun"){const to=S.players.find(p=>p.id===b.to);if(!to)return[400,{error:"stale"}];toss(me,to);return[200,{}];}
  if(what==="leave"){if(S.phase!=="lobby")return[400,{error:"The quiz has started."}];act({type:"kick",pid:me.id});push();return[200,{}];}
  if(what==="remote"){if(!boss)return[403,{error:"Log in as the host first."}];S.remote=me.id;push();return[200,{}];}
  return[404,{error:"Not found"}];
}
// Snowballs, and dancing when you tap yourself. Just for show: nothing is saved, and it can't change the scores.
const thrown=new Map();
function toss(from,to){const t=Date.now();if(t-(thrown.get(from.id)||0)<350)return;thrown.set(from.id,t);
  for(const s of [...streams])s.write("event: fun\ndata: "+JSON.stringify({from:from.id,to:to.id})+"\n\n");
  if(to.bot&&!from.bot)setTimeout(()=>toss(to,Math.random()<.75?from:to),900);}
// ---- the practice quiz: made-up players who answer by themselves, and a way to jump to any screen
function setBots(n){
  const bots=S.players.filter(p=>p.bot);bots.slice(n).forEach(b=>{S.players.splice(S.players.indexOf(b),1);if(S.remote===b.id)S.remote=null;});
  botNames.filter(t=>!S.players.some(p=>p.name===t)).slice(0,Math.max(0,Math.min(n-bots.length,30-S.players.length))).forEach(name=>S.players.push({id:id(4),token:id(12),name,crown:colour(),bot:true,score:0,base:0,gain:0,shown:0,prev:0,fast:0,close:0,votes:0,bump:{}}));
}
const botAct=p=>{if(S.phase==="question"&&!S.paused&&!S.answers[p.id]&&S.players.includes(p))answer(p,{at:where(),v:botAnswer(round(),quest(),S.opts)});};
function botsPlay(ms){botTimers=S.players.filter(p=>p.bot&&!S.answers[p.id]).map((p,i)=>setTimeout(()=>{botAct(p);push();},Math.min(ms-200,1500+Math.random()*(i%4?6000:13000))));}
function testing(me,b){
  if(b.type==="host"){S.remote=b.on?me.id:(S.players.find(p=>p.bot)||{}).id||null;return;}
  if(b.type==="freeze"){if(S.phase==="question"&&!S.paused){const l=left();stopClock();frozen=!!b.on;runClock(l);}else frozen=!!b.on;return;}
  if(b.type==="next"){if(b.at!==where())return"stale";return next();}
  if(b.type==="bots"){setBots(Math.max(0,Math.min(29,b.n|0)));if(S.phase==="lobby")return;if(!playable(S.ri))S.ri=0;b={ri:S.ri,to:S.phase};}
  else if(b.type!=="jump")return"Unknown button.";
  const ri=Math.max(0,Math.min(R.length-1,b.ri|0)),remote=S.remote,to=b.to;
  if(!["lobby","intro","question","reveal","scores","final"].includes(to))return"Unknown screen.";
  if(to!=="lobby"&&to!=="final"&&!playable(ri))return"That round needs three players.";
  stopClock();S=fresh(S.players);S.remote=remote;if(to==="lobby")return;
  S.ri=to==="final"?R.length-1:ri;
  // Made-up scores from the rounds before this one
  S.players.forEach(p=>{const n=S.ri*3;for(let i=0;i<n;i++)if(Math.random()<.6)p.score+=Math.random()<.3?2:1;p.shown=p.prev=p.score;p.fast=crypto.randomInt(n+1)>>1;p.close=crypto.randomInt(3);p.votes=crypto.randomInt(6);});
  S.phase="intro";if(to==="intro")return;
  if(to!=="question"&&to!=="reveal")S.qi=round().questions.length-1;
  ask();if(to==="question")return;
  S.players.forEach(p=>{if(!S.answers[p.id])S.answers[p.id]={v:round().type==="guess"?+botAnswer(round(),quest(),S.opts):botAnswer(round(),quest(),S.opts),ms:1500+crypto.randomInt(9000)};});
  stopClock();S.remain=0;S.phase="reveal";grade();if(to==="reveal")return;
  scores();if(to==="final"){S.players.forEach(p=>p.gain=0);S.phase="final";}
}
if(test&&!saved){setBots(3);S.remote=S.players[0].id;}
if(saved&&S.phase==="question"&&!S.paused){if(resume)runClock(Math.max(0,(saved.endsAt||0)-Date.now()));else S.paused=true;}
return{open,close,handle,ping,streams};
}
module.exports={createGame,matches,norm,id};
