import { createServer } from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{host:'127.0.0.1',port:5173,open:false}});
try {
 const setting=name=>JSON.parse(server.config.define?.["import.meta.env."+name] ?? "null") ?? server.config.env[name];
 const key=setting("VITE_SUPABASE_PUBLISHABLE_KEY");
 assert.ok(key,"Missing public key");
 assert.ok(setting("VITE_SUPABASE_URL")==="https://crm-api.enchantingmp.com","Unexpected CRM target");
 const headers={apikey:key,Accept:"application/json"};
 if(key.split(".").length===3) headers.Authorization="Bearer "+key;
 await server.listen();
 const base=server.resolvedUrls.local[0];
 const url=new URL('/__crm_proxy/functions/v1/portal-public-packages',base);
 const seen=new Set(); let first;
 async function read(params){
   url.search=new URLSearchParams(params).toString();
   const res=await fetch(url,{headers,signal:AbortSignal.timeout(25000),redirect:'error'});
   assert.ok(res.ok,'Public catalog HTTP '+res.status+' (401/403 means public access needs verification)');
   return res.json();
 }
 for(let offset=0;offset<=10000;offset+=100){
   const {packages}=await read({offset,limit:100});
   assert.ok(Array.isArray(packages),'Expected packages array');
   for(const p of packages){
     assert.ok(p.status==='published'&&p.title&&p.code&&/^[a-z0-9-]{1,150}$/.test(p.slug)&&Array.isArray(p.itineraries),'Invalid publication');
     assert.ok(!seen.has(p.slug),'Repeated slug or page');
     first??=p; seen.add(p.slug);
   }
   if(packages.length<100)break;
   assert.ok(offset<10000,'Pagination limit');
 }
 assert.ok(first,'No published packages returned');
 const detail=(await read({slug:first.slug})).package;
 assert.equal(detail?.slug,first.slug);
 assert.equal(detail.status,'published');
 console.log('PASS local CRM catalogue:',seen.size,'published. Detail:',detail.title);
} finally {await server.close()}
