// The strip along the top of the practice quiz: move on, hold the clock, or jump to any screen.
const strip=document.createElement("div"),jump=document.createElement("dialog");strip.id="strip";jump.className="jump";document.body.prepend(strip);document.body.append(jump);
const tell=(type,d)=>say("/api/test",{type,...d});
const spot=()=>{const n=S.phase;return n==="lobby"?"Lobby":n==="final"?"Final":`Round ${S.round.n} `+({intro:"intro",question:`question ${S.q&&S.q.n}`,reveal:`answer ${S.q&&S.q.n}`,scores:"scores"})[n];};
testBar=function(){
  strip.innerHTML=`<b>Test</b><span>${spot()}</span><button type="button" data-t="jump">Jump to…</button><button type="button" data-t="next" class="nx">Next</button>`;
  $("[data-t=next]",strip).onclick=()=>tell("next",{at:S.at});$("[data-t=jump]",strip).onclick=()=>{menu();jump.showModal();};if(jump.open)menu();
};
let menuKey="";
function menu(){
  const t=S.test,k=JSON.stringify([t,S.me.remote]);if(k===menuKey&&jump.open)return;menuKey=k;const sizes=[[0,"Just me"],[2,"3"],[3,"4"],[7,"8"],[15,"16"],[29,"30"]];
  const seg=(name,l)=>`<div class="seg" role="group" aria-label="${name}"><b>${name}</b><div>${l.map(([d,t,on])=>`<button type="button" aria-pressed="${on}" data-go='${JSON.stringify(d)}'>${t}</button>`).join("")}</div></div>`;
  jump.innerHTML=`<div class="sheethead"><h2>Test controls</h2><button type="button" class="quiet" data-x>Close</button></div>
  ${seg("You are",[[{type:"host",on:false},"A player",!S.me.remote],[{type:"host",on:true},"The host",S.me.remote]])}
  ${seg("Clock",[[{type:"freeze",on:false},"Running",!t.frozen],[{type:"freeze",on:true},"Held",t.frozen]])}
  ${seg("Players",sizes.map(([n,l])=>[{type:"bots",n},l,t.bots===n]))}
  <h2>Jump to a screen</h2><div class="grid"><button type="button" data-go='{"type":"jump","to":"lobby","x":1}'>Lobby</button><button type="button" data-go='{"type":"jump","to":"final","x":1}'>Final</button></div>
  ${t.rounds.map((r,ri)=>`<p class="hint">${ri+1}. ${esc(r)}</p><div class="grid">${[["intro","Intro"],["question","Question"],["reveal","Answer"],["scores","Scores"]].map(([to,l])=>`<button type="button" data-go='${JSON.stringify({type:"jump",ri,to,x:1})}'>${l}</button>`).join("")}</div>`).join("")}
  <p class="err" role="alert"></p>${S.code?`<p><a class="link" href="/${S.code}/tv" target="_blank">Open the laptop screen</a> <a class="link" href="/">Start again</a></p>`:""}`;
  $("[data-x]",jump).onclick=()=>jump.close();
  $$("[data-go]",jump).forEach(b=>b.onclick=async()=>{const{x,type,...d}=JSON.parse(b.dataset.go);if(x)shown="";const r=await tell(type,d);if(r.error)$(".err",jump).textContent=r.error;else if(x)jump.close();});
}
jump.onclick=e=>{if(e.target===jump)jump.close();};
