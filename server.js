const http=require("http"),{WebSocketServer}=require("ws");
const srv=http.createServer((q,s)=>s.end("ok"));
const wss=new WebSocketServer({server:srv,maxPayload:8192});
const rooms=new Map(),EV=["chat","feat","kill"];let n=0;
wss.on("connection",(ws,req)=>{
  const code=(new URL(req.url,"http://x").searchParams.get("room")||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,10);
  if(!code)return ws.close();
  let R=rooms.get(code);if(!R){R={c:new Map(),st:Object.create(null),dirty:0};rooms.set(code,R)}
  if(R.c.size>=30)return ws.close();
  const id="p"+(++n).toString(36)+Math.random().toString(36).slice(2,6);
  R.c.set(id,ws);ws.send(JSON.stringify({k:"hi",id}));
  ws.alive=true;ws.on("pong",()=>{ws.alive=true});
  let cnt=0,t0=Date.now();
  ws.on("message",raw=>{
    if(Date.now()-t0>1000){t0=Date.now();cnt=0}if(++cnt>40)return;
    let m;try{m=JSON.parse(raw)}catch(e){return}
    if(!m)return;
    if(m.k==="p"&&m.d&&typeof m.d==="object"){R.st[id]=m.d;R.dirty=1}
    else if(m.k==="e"&&EV.includes(m.t)){const s=JSON.stringify({k:"e",f:id,t:m.t,d:m.d});R.c.forEach((w,i)=>{if(i!==id&&w.readyState===1)w.send(s)})}
  });
  ws.on("close",()=>{R.c.delete(id);delete R.st[id];R.dirty=1;if(!R.c.size)rooms.delete(code)});
});
setInterval(()=>rooms.forEach(R=>{if(!R.dirty)return;R.dirty=0;const s=JSON.stringify({k:"s",s:R.st});R.c.forEach(w=>{if(w.readyState===1)w.send(s)})}),120);
setInterval(()=>wss.clients.forEach(w=>{if(!w.alive)return w.terminate();w.alive=false;w.ping()}),30000);
srv.listen(process.env.PORT||8080,()=>console.log("listening"));
