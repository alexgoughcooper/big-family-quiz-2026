// Made-up players for the practice quiz.
const pick=a=>a[Math.floor(Math.random()*a.length)];
const botNames=["Robin","Team Sprout","Priya","Big Dave","Auntie Jo","Max","Christopher J.","Mo","The Two Kates","Fern","Uncle Bash","Otis","Noor","Granny Smith","Kit","Team Gravy","Lola","Sir Loin","Wren","DJ Turkey","Bea","Hamish","Tinsel Tim","Yuki","Cousin Vin","Posy","Rafferty","Mince Spy","Zed"];
function botAnswer(r,q,opts){
  const good=Math.random()<.6;
  if(r.type==="guess")return String(Math.max(1,Math.round(q.a*(.4+Math.random()*1.3))));
  if(r.type==="vote")return Math.random()<.45?0:Math.floor(Math.random()*opts.length);
  if(r.type==="emoji")return good?q.a:pick(["No idea","Is it Shrek?","Paddington","pass","The one with the boat"]);
  const wrong=opts.map((o,i)=>i).filter(i=>!opts[i].ok);return good?opts.findIndex(o=>o.ok):pick(wrong);
}
module.exports={botAnswer,botNames};
