import http from "node:http";
import { timingSafeEqual, createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { openWorkspace, seed, saveDraft } from "./store.mjs";

const escape = value => String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const digest = value => createHash("sha256").update(value).digest();
export function dashboard(db,password,port=8789) {
  if (typeof password!=="string" || password.length<32) throw Error("Set a private 32-character or longer local dashboard password");
  const credential=digest("Basic "+Buffer.from("founder:"+password).toString("base64"));
  const origin="http://127.0.0.1:"+port;
  return http.createServer(async (req,res)=>{
    const headers={"Cache-Control":"no-store","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
    const finish=(code,body="",extra={})=>{res.writeHead(code,{...headers,...extra});res.end(body);};
    try {
      if (req.headers.host!==new URL(origin).host) return finish(403);
      if (!timingSafeEqual(digest(req.headers.authorization || ""),credential)) return finish(401,"",{"WWW-Authenticate":'Basic realm="Muffin Data local development"'});
      const url=new URL(req.url,origin);
      if (req.method==="POST" && url.pathname==="/draft") {
        if(req.headers.origin!==origin || req.headers["content-type"]!=="application/x-www-form-urlencoded") return finish(403);
        const parts=[]; let length=0;
        for await (const part of req) {length+=part.length;if(length>24000)return finish(413);parts.push(part);}
        const form=new URLSearchParams(Buffer.concat(parts).toString());
        if(!saveDraft(db,Number(form.get("id")),Number(form.get("version")),form.get("body") || "",form.get("action")==="review"))return finish(409);
        return finish(303,"",{Location:"/"});
      }
      if(req.method!=="GET" || url.pathname!=="/")return finish(404);
      const q=(url.searchParams.get("q")||"").slice(0,200);
      const rows=db.prepare("SELECT m.*,d.kind,d.body AS draft,d.state,d.version FROM mail m LEFT JOIN drafts d ON m.id=d.id WHERE instr(lower(m.subject||' '||m.body||' '||m.thread),lower(?))>0 ORDER BY m.thread,m.id").all(q);
      db.prepare("INSERT INTO audit(action) VALUES('workspace viewed')").run();
      const entries=rows.map(r=>'<article><small>'+escape(r.folder)+' · UID '+r.uid+' · Thread '+escape(r.thread)+'</small><h2>'+escape(r.subject)+'</h2><p>'+escape(r.body)+'</p>'+(r.version?'<p>'+escape(r.kind)+' · '+escape(r.state)+'</p><form method="post" action="/draft"><input type="hidden" name="id" value="'+r.id+'"><input type="hidden" name="version" value="'+r.version+'"><label>Reply draft<textarea name="body" required maxlength="6000">'+escape(r.draft)+'</textarea></label><button>Save draft</button> <button name="action" value="review">Request review</button></form>':'')+'</article>').join("");
      const count=db.prepare("SELECT count(*) AS n FROM meetings WHERE state='confirmed'").get().n;
      const recent=db.prepare("SELECT action,at FROM audit ORDER BY id DESC LIMIT 8").all();
      const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Muffin Data operations</title><style>body{font:16px system-ui;color:#18312d;background:#f4f5f0;max-width:64rem;margin:2rem auto;padding:0 1rem}article,aside{background:white;padding:1.3rem;margin:1rem 0;border:1px solid #ced9d3}h1,h2{font-family:Georgia,serif}textarea{display:block;width:96%;height:8rem;padding:.7rem;margin:.5rem 0}button,input{font:inherit;padding:.5rem}button{color:white;background:#215446;border:0;border-radius:4px}small{color:#455b56}</style><main><h1>Founder workspace</h1><p>Local development · Synthetic mailbox · Dispatch disabled</p><form><label>Search messages and threads <input name="q" value="'+escape(q)+'"></label> <button>Search</button></form>'+entries+'<aside><h2>Meetings</h2><p>'+count+' confirmed in the synthetic calendar.</p><h2>Recent activity</h2>'+recent.map(a=>'<p>'+escape(a.at)+' · '+escape(a.action)+'</p>').join("")+'</aside></main></html>';
      finish(200,html,{"Content-Type":"text/html; charset=utf-8"});
    } catch {finish(500);}
  });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const db=openWorkspace(process.env.MUFFIN_OPS_FIXTURE_DB || ":memory:");
  await seed(db);
  dashboard(db,process.env.MUFFIN_OPS_LOCAL_PASSWORD).listen(8789,"127.0.0.1");
}
