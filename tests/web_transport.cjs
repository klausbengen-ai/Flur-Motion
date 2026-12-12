const fs=require('fs'),assert=require('node:assert/strict');
const {boot}=require('./schedule.cjs');
const s=boot('2026-12-12T18:40:00+01:00',{INAKTIV_MINUTEN:120});
const full=fs.readFileSync(require('node:path').join(__dirname,'../web/pause.html'),'utf8');
// Regression: the former single large body exceeds the simulated 1 KB ceiling.
assert(Buffer.byteLength(full,'utf8')>1024);
const first=s.control(null,{method:'GET'});assert.equal(first.code,200);assert(Buffer.byteLength(first.body,'utf8')<=900);assert(first.body.includes('Pausenstatus unbekannt'));
const n=Number(first.body.match(/for\(let i=0;i<(\d+);/)[1]);let assembled='';
for(let i=0;i<n;i++){
 const r=s.control(null,{method:'GET',query:'seite='+i});
 assert.equal(r.code,200);assert(r.sent);assert(Buffer.byteLength(r.body,'utf8')<=900);
 assert.equal(r.headers.find(h=>h[0]==='Cache-Control')[1],'no-store');assembled+=r.body;
}
assert.equal(assembled,full);assert(assembled.includes('FLURWACHE 1.6.2'));
for(const q of ['seite=-1','seite='+n,'seite=0&minutes=60','seite=bad'])assert.equal(s.control(null,{method:'GET',query:q}).code,404);
const status=s.control(null,{method:'GET',query:'status=1'});assert.equal(status.code,200);assert(JSON.parse(status.body).loaded);assert(Buffer.byteLength(status.body)<=900);
assert.equal(s.localCalls.filter(c=>c.method==='KVS.Set').length,0);assert.equal(s.calls.length,0);assert.equal(s.relay,false);
console.log('PASS read-only loader and all UTF-8 parts below 900 bytes, exact page reconstruction, invalid part rejection, small status; simulated 1 KB HTTP ceiling, no device access.');
