// Runs the quiz on Cloudflare. The main address is one room: everyone waits there until the host starts it. The host logs in
// at /host with the passcode (a secret, HOST_PASSCODE) and gets the room's key, which runs the quiz.
// At /new anyone can start their own game: a separate room with a 5-letter code in the address, and its own passcode.
// The test quiz (TEST) only has rooms like that.
import {DurableObject} from "cloudflare:workers";
import {createGame,id} from "./game.js";
// The real quiz gets questions.json and the test one gets questions.sample.json (see "alias" in the two wrangler files)
import content from "quiz-questions";
const LETTERS="BCDFGHJKLMNPQRSTVWXZ",DAY=24*3600e3;
const json=(o,status=200)=>Response.json(o,{status,headers:{"Cache-Control":"no-store"}});

export class Room extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.game=null;this.tick=null;this.alarmAt=0;
    ctx.blockConcurrencyWhile(async()=>{const room=await ctx.storage.get("room");if(room)this.start(room,await ctx.storage.get("state"));});}
  start(room,saved){this.room=room;
    this.game=createGame({content,code:room.code,address:()=>room.origin+(room.code?"/"+room.code:""),test:!!this.env.TEST,saved,resume:true,save:s=>{this.ctx.storage.put("state",s);this.keep();},
      photos:{put:(n,b)=>{this.ctx.storage.put("photo:"+n,new Uint8Array(b));},del:n=>{this.ctx.storage.delete("photo:"+n);}}});}
  // Rooms, and the names and photos in them, are deleted a day after they were last used.
  keep(){const at=Date.now()+DAY;if(at-this.alarmAt>3600e3){this.alarmAt=at;this.ctx.storage.setAlarm(at);}}
  async alarm(){if(this.game&&this.game.streams.size){this.alarmAt=0;this.keep();return;}this.game=null;await this.ctx.storage.deleteAll();}
  async create(code,origin){if(this.game)return null;const room={code,origin,key:id(16),pass:code&&!this.env.TEST?String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000):""};this.start(room);await this.ctx.storage.put("room",room);this.keep();return room.key;}
  // The main room is always there: it opens itself when someone turns up
  async open(origin){if(!this.game)await this.create("",origin);}
  async login(b,ip){
    const ok=()=>json({key:this.room.key,pass:this.room.pass||""}),own=!!this.room.code&&!this.env.TEST;
    if(b.key&&b.key===this.room.key)return ok();if(!b.pass)return json({error:"Type the passcode.",hint:own?"It's in the menu on the host's phone.":this.env.TEST?"In the test quiz it's 1234.":""},400);
    const{success}=await this.env.NEW_ROOMS.limit({key:"login "+ip});if(!success)return json({error:"Too many tries. Wait a minute."},429);
    const want=this.env.TEST?"1234":own?this.room.pass:this.env.HOST_PASSCODE;return want&&String(b.pass).replace(/\s/g,"")===want.trim()?ok():json({error:"That's not the passcode."},403);
  }
  exists(){return!!this.game;}
  async fetch(req){
    const u=new URL(req.url),what=u.pathname.split("/").slice(3).join("/");
    if(what==="events"&&req.method==="GET")return this.listen(u.searchParams.get("token"),u.searchParams.get("key"));
    if(!this.game)return json({error:"That quiz has ended."},404);
    if(req.method==="GET"&&/^photo\/[a-f0-9]{16}$/.test(what)){const b=await this.ctx.storage.get("photo:"+what.slice(6));
      return b?new Response(b,{headers:{"Content-Type":"image/jpeg","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex","Cache-Control":"private, max-age=86400, immutable"}}):json({error:"Not found"},404);}
    if(req.method!=="POST"||!what.startsWith("api/")||!/^application\/json/.test(req.headers.get("content-type")||""))return json({error:"Not found"},404);
    let b;try{const t=await req.text();if(t.length>(/^api\/(join|photo)$/.test(what)?90000:4096))throw 0;b=JSON.parse(t);if(!b||typeof b!=="object")throw 0;}catch(e){return json({error:"That didn't work. Try again."},400);}
    if(what==="api/login")return this.login(b,req.headers.get("cf-connecting-ip")||"local");
    const[status,o]=this.game.handle(what.slice(4),b,b.key===this.room.key);return json(o,status);
  }
  // Writing to a phone that has gone is how we find out, so the ping is what marks people as away.
  listen(token,key){
    const enc=new TextEncoder(),game=this.game;let s,ctl,done=false;
    const shut=()=>{if(done)return;done=true;if(game)game.close(s);if(game&&!game.streams.size){clearInterval(this.tick);this.tick=null;}};
    const body=new ReadableStream({start(c){ctl=c;},cancel(){shut();}});
    s={write(t){if(done)return;try{ctl.enqueue(enc.encode(t));}catch(e){shut();}},end(){if(done)return;done=true;try{ctl.close();}catch(e){}}};
    if(!game){s.write('data: {"out":true,"gone":true}\n\n');s.end();}
    else{game.open(s,token,!!key&&key===this.room.key);if(!this.tick)this.tick=setInterval(()=>game.ping(),4000);}
    return new Response(body,{headers:{"Content-Type":"text/event-stream","Cache-Control":"no-store"}});
  }
}

export default{
  async fetch(req,env){
    const u=new URL(req.url),p=u.pathname,page=f=>env.ASSETS.fetch(new Request(new URL(f,u.origin)));let m;
    if(p==="/api/new"){
      if(req.method!=="POST"||!/^application\/json/.test(req.headers.get("content-type")||""))return json({error:"Not found"},404);
      const{success}=await env.NEW_ROOMS.limit({key:req.headers.get("cf-connecting-ip")||"local"});if(!success)return json({error:"Too many quizzes at once. Wait a minute and try again."},429);
      for(let i=0;i<5;i++){const code=[...crypto.getRandomValues(new Uint32Array(5))].map(n=>LETTERS[n%LETTERS.length]).join("");const key=await env.ROOMS.getByName(code).create(code,u.origin);if(key)return json({code,key});}
      return json({error:"Couldn't open a quiz. Try again."},503);
    }
    if(!env.TEST&&(p==="/events"||p.startsWith("/api/")||p.startsWith("/photo/"))){const room=env.ROOMS.getByName("main");await room.open(u.origin);return room.fetch(new Request(u.origin+"/r/main"+p+u.search,req));}
    if((m=p.match(/^\/r\/([A-Z]{5})\/(.+)$/))){const room=env.ROOMS.getByName(m[1]);if(m[2]==="exists")return json({ok:await room.exists()});return room.fetch(req);}
    if(req.method!=="GET"&&req.method!=="HEAD")return json({error:"Not found"},404);
    if((m=p.match(/^\/([a-z]{5})(\/tv|\/host)?\/?$/i))){const want="/"+m[1].toUpperCase()+(m[2]||"").toLowerCase();return p===want?page(m[2]==="/tv"?"/tv":"/play"):Response.redirect(u.origin+want,302);}
    if(p==="/")return page(env.TEST?"/test":"/play");if(!env.TEST&&p==="/new")return page("/new");if(!env.TEST&&(p==="/host"||p==="/tv"))return page(p==="/tv"?"/tv":"/play");
    return Response.redirect(u.origin+"/",302);
  }
};
