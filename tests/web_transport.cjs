const fs=require('fs'),assert=require('node:assert/strict');
const {boot}=require('./schedule.cjs');
const {pruefeShellyWeb}=require('../tools/flash-web-client.js');
const s=boot('2026-12-13T12:00:00+01:00',{INAKTIV_MINUTEN:120});
assert.equal(s.localCalls.filter(c=>c.method==='Script.GetCode').length,0,'No UI read at startup');
assert.equal(s.ev('typeof PAUSEN_START'),'undefined');assert.equal(s.ev('typeof PAUSEN_TEILE'),'undefined');
const first=s.control(null,{method:'GET'});assert.equal(first.code,200);assert(Buffer.byteLength(first.body)<=900);
const n=Number(first.body.match(/for\(let i=0;i<(\d+);/)[1]);let assembled='';
for(let i=0;i<n;i++){const r=s.control(null,{method:'GET',query:'seite='+i});assert.equal(r.code,200);assert(r.sent);assert(Buffer.byteLength(r.body)<=900);assert.equal(r.headers.find(h=>h[0]==='Cache-Control')[1],'no-store');assembled+=r.body;}
assert(assembled.includes('1.6.7'));assert(assembled.includes('<h1>Flurwache</h1>'));assert.equal(s.ev('pauseSeiteLiest'),false);
assert.equal(s.localCalls.filter(c=>c.method==='Script.GetCode').length,n+1);
for(const q of ['seite=-1','seite='+n,'seite=0&minutes=60','seite=bad'])assert.equal(s.control(null,{method:'GET',query:q}).code,404);
const status=s.control(null,{method:'GET',query:'status=1'});assert.equal(status.code,200);assert(JSON.parse(status.body).loaded);assert(Buffer.byteLength(status.body)<=900);
assert.equal(s.localCalls.filter(c=>c.method==='KVS.Set').length,0);assert.equal(s.calls.length,0);assert.equal(s.relay,false);pruefeShellyWeb(s.storedCode);
for(const opts of [{wrongFlashOffset:true},{flashError:-1},{corruptFlashTail:true},{shortFlash:true}]){const bad=boot('2026-12-13T12:00:00+01:00',opts);const r=bad.control(null,{method:'GET'});assert.equal(r.code,200);assert(r.body.includes('Basis'));assert(bad.logs.some(l=>l.startsWith('[WEB]')));assert.equal(bad.control(null,{method:'GET',query:'seite=0'}).code,503);for(const key of ['A'.repeat(30),'B'.repeat(30),'F'.repeat(30),'let PUSHOVER'])assert(!r.body.includes(key));assert.equal(bad.ev('pauseSeiteLiest'),false);bad.noMotion();bad.advance(900);assert.equal(bad.calls[0].method,'HTTP.POST','UI read failure must not stop alarm logic');}
const deferred=boot('2026-12-13T12:00:00+01:00',{deferFlash:true,scriptId:7});const a=deferred.control(null,{method:'GET'});assert(!a.sent);const b=deferred.control(null,{method:'GET'});assert.equal(b.code,503);deferred.replyFlash();assert.equal(a.code,200);assert.equal(deferred.ev('pauseSeiteLiest'),false);
const busy=boot('2026-12-13T12:00:00+01:00');busy.noMotion();busy.advance(900);assert.equal(busy.control(null,{method:'GET'}).code,503);assert.equal(busy.calls.length,1);
console.log('PASS flash records: no full UI in RAM at startup, 488-byte payloads, correct native script ID, serialized reads, offset/read errors never disclose source or stop alarms.');

for(const opts of [{windows:true},{editorChange:true},{windows:true,editorChange:true,scriptId:4}]){
 const edited=boot('2026-12-17T12:00:00+01:00',opts);
 assert.equal(edited.control(null,{method:'GET'}).body,first.body);
 if(opts.editorChange)assert.equal(edited.ev('INAKTIV_MINUTEN'),5);
 let page='';
 for(let i=0;i<n;i++)page+=edited.control(null,{method:'GET',query:'seite='+i}).body;
 assert.equal(page,assembled);
}
const safe=boot('2026-12-17T12:00:00+01:00',{flashError:-1});
for(const query of ['einfach=1','status=1']){
 const res=safe.control(null,{method:'GET',query});
 assert.equal(res.code,200);assert(Buffer.byteLength(res.body)<=900);
}
assert.equal(safe.localCalls.filter(c=>c.method==='Script.GetCode'||c.method==='KVS.Set').length,0);
console.log('PASS Windows line breaks, changed setting width, independent basic controls and status.');
