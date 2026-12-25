// Runs the quiz on this Mac: one big screen, everyone answers on their phone over the same Wi-Fi.
// Uses only what comes with Node. Run: node server.js    Practice version, with sample questions: npm test
const http=require("http"),fs=require("fs"),path=require("path"),os=require("os");
const {createGame,id}=require("./game");
const TEST=!!process.env.TEST,PORT=+process.env.PORT||(TEST?2027:2026),SAVE=process.env.SAVE_FILE||path.join(__dirname,TEST?".saved-test.json":".saved-game.json"),KEY=process.env.TV_KEY||id(16);
// The host's passcode for /host is in host-passcode.txt. It's made the first time, and you can change it to anything.
const PASS=path.join(__dirname,"host-passcode.txt");if(!fs.existsSync(PASS))fs.writeFileSync(PASS,String(require("crypto").randomInt(100000,1000000))+"\n",{mode:0o600});
let tries=0;setInterval(()=>tries=0,60000).unref();
function login(b){if(b.key===KEY)return[200,{key:KEY}];if(!b.pass)return[400,{error:"Type the passcode."}];if(++tries>20)return[429,{error:"Too many tries. Wait a minute."}];
  return String(b.pass).replace(/\s/g,"")===(TEST?"1234":fs.readFileSync(PASS,"utf8").trim())?[200,{key:KEY}]:[403,{error:"That's not the passcode."}];}
const content=JSON.parse(fs.readFileSync(path.join(__dirname,TEST?"questions.sample.json":"questions.json"),"utf8"));
function address(){
  const l=Object.entries(os.networkInterfaces()).flatMap(([n,a])=>a.filter(x=>x.family==="IPv4"&&!x.internal&&!x.address.startsWith("169.254")).map(x=>({n,ip:x.address})));
  const best=l.find(x=>/^en\d/.test(x.n))||l[0];return"http://"+(best?best.ip:"localhost")+":"+PORT;
}
// Closing the laptop or restarting picks the game up where it was.
let saved=null;try{if(Date.now()-fs.statSync(SAVE).mtimeMs<6*3600e3)saved=JSON.parse(fs.readFileSync(SAVE,"utf8"));}catch(e){}
const PHOTOS=SAVE.replace(/\.json$/,"")+"-photos",photo=n=>path.join(PHOTOS,n+".jpg");
fs.mkdirSync(PHOTOS,{recursive:true,mode:0o700});
// Photos from an earlier quiz go once nobody in this one uses them
for(const f of fs.readdirSync(PHOTOS))if(/^[a-f0-9]{16}\.jpg$/.test(f)&&!(saved&&saved.players.some(p=>p.pic+".jpg"===f)))fs.rmSync(path.join(PHOTOS,f),{force:true});
const game=createGame({content,address,saved,test:TEST,photos:{put:(n,b)=>fs.writeFileSync(photo(n),b,{mode:0o600}),del:n=>fs.rmSync(photo(n),{force:true})},save:s=>fs.writeFile(SAVE,JSON.stringify(s),{mode:0o600},()=>{})});
setInterval(game.ping,15000).unref();

// ---- web server
const FILES={"/":"play.html","/tv":"tv.html","/host":"play.html","/play.js":"play.js","/tv.js":"tv.js","/shared.js":"shared.js","/fun.js":"fun.js","/test.js":"test.js","/style.css":"style.css"};
const MIME={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"};
const json=(res,code,o)=>{res.writeHead(code,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify(o));};
const local=req=>/^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress||"");
function body(req,max){return new Promise((ok,no)=>{let s="";req.on("data",d=>{s+=d;if(s.length>max){no(new Error("big"));req.destroy();}});req.on("end",()=>{try{const b=JSON.parse(s);ok(b&&typeof b==="object"?b:{});}catch(e){no(e);}});req.on("error",no);});}
const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,"http://x"),p=u.pathname;
  try{
    if(req.method==="GET"){
      if(FILES[p]){const f=path.join(__dirname,"public",FILES[p]);res.writeHead(200,{"Content-Type":MIME[path.extname(f)],"Cache-Control":"no-store"});return res.end(fs.readFileSync(f));}
      const m=/^\/photo\/([a-f0-9]{16})$/.exec(p);
      if(m&&fs.existsSync(photo(m[1]))){res.writeHead(200,{"Content-Type":"image/jpeg","X-Content-Type-Options":"nosniff","Cache-Control":"private, max-age=86400, immutable"});return res.end(fs.readFileSync(photo(m[1])));}
      if(p==="/events"){res.writeHead(200,{"Content-Type":"text/event-stream","Cache-Control":"no-store","X-Accel-Buffering":"no"});
        const s={write:t=>{if(!res.writableEnded)res.write(t);},end:()=>res.end()};res.on("error",()=>{});res.on("close",()=>game.close(s));
        return game.open(s,u.searchParams.get("token"),local(req)||u.searchParams.get("key")===KEY);}
      res.writeHead(404);return res.end("Not found");
    }
    if(req.method!=="POST"||!/^application\/json/.test(req.headers["content-type"]||""))return json(res,405,{error:"No"});
    if(!p.startsWith("/api/"))return json(res,404,{error:"Not found"});
    const b=await body(req,/^\/api\/(join|photo)$/.test(p)?90000:4096);if(p==="/api/login")return json(res,...login(b));return json(res,...game.handle(p.slice(5),b,local(req)||b.key===KEY));
  }catch(e){if(!res.headersSent)json(res,400,{error:"That didn't work. Try again."});}
});
server.on("error",e=>{console.log(e.code==="EADDRINUSE"?"\nThe quiz is already running. Open http://localhost:"+PORT+"/tv\n":e.message);process.exit(1);});
server.listen(PORT,()=>console.log("\n  "+content.title+"\n\n  Big screen on this Mac:   http://localhost:"+PORT+"/tv\n  Big screen elsewhere:     "+address()+"/tv?key="+KEY+"\n  Phones (same Wi-Fi):      "+address()+"\n  Host login:               "+address()+"/host  (passcode in host-passcode.txt)\n\n  Keep this window open while you play. Ctrl+C stops the quiz.\n"));
