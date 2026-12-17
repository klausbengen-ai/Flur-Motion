const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
process.env.TZ='Europe/Berlin';
const path=require('path');
const readable=process.env.FLURWACHE_TEST_READABLE==='1';
const symbols=readable?{}:require('../tools/runtime-symbols.json');
const translate=expr=>expr.replace(/\b[A-Za-z_][A-Za-z0-9_]*\b/g,name=>symbols['$'+name]||name);
const {finalisiereShellyWeb}=require('../tools/flash-web-client.js');
const compiled=fs.readFileSync(path.join(__dirname,'..','Shelly_Flur_Pushover_15min.js'),'utf8');
let source=readable?fs.readFileSync(path.join(__dirname,'..','src/Flurwache.js'),'utf8'):compiled;
if(readable){source=source.replace(/^let PAUSEN_TEIL_ANZAHL = \d+;$/m,compiled.match(/^let PAUSEN_TEIL_ANZAHL = \d+;$/m)[0]);source=source.trimEnd()+'\n'+compiled.split('\n')[0]+'\n';}
source=source.replace('FREUND_USER_KEY_EINTRAGEN','F'.repeat(30));

let checks=0;
function test(name,fn){fn();checks++;console.log('PASS '+name);}
function boot(iso,opts={},program=source){
 let wall=Date.parse(iso)/1000,uptime=0,clock=opts.initialClock!==false,pending=[],calls=[],logs=[],timers=[],relay=false,switchPending=[];
 const switchErrors=[...(opts.switchErrors||[])];
 let saved=opts.savedPause,kvPending=[],localCalls=[],endpoint,flashPending=[];
 function kvReply(item,error=0){if(item.method==='KVS.Get'){if(error)item.callback(null,error);else if(saved===undefined)item.callback(null,-105);else item.callback({value:saved},0);}else{if(!error)saved=item.args.value;item.callback(error?null:{rev:1},error);}}
 function switchReply(item,error=0){const was_on=relay;if(!error)relay=item.args.on;item.callback({was_on},error);}
 let code=program.replace('APP_TOKEN_EINTRAGEN','A'.repeat(30)).replace('USER_KEY_EINTRAGEN','B'.repeat(30));
 for(const [name,value] of Object.entries(opts))code=code.replace(new RegExp('^let '+name+' = [^\\n]*;[^\\n]*$','m'),'let '+name+' = '+JSON.stringify(value)+';');
 code=finalisiereShellyWeb(code);
 if(opts.windows)code=code.replace(/\n/g,'\r\n');
 if(opts.editorChange)code=code.replace('let INAKTIV_MINUTEN = 15;', 'let INAKTIV_MINUTEN = 5;');
 const storedCode=Buffer.from(code,'utf8');
 function flashReply(item,error=0){const offset=opts.wrongFlashOffset?item.args.offset-20:item.args.offset;let data=storedCode.subarray(offset,offset+item.args.len).toString('ascii');if(opts.corruptFlashTail)data=data.slice(0,-1)+'X';if(opts.shortFlash)data=data.slice(0,-1);item.callback(error?null:{data,left:storedCode.length-offset-item.args.len},error);}
 const c=vm.createContext({print:(...x)=>logs.push(x.join(' ')),
 Shelly:{getCurrentScriptId:()=>opts.scriptId||1,getComponentStatus:(component)=>{if(component==='switch:0')return {output:relay};const d=new Date(wall*1000);return {uptime,time:clock?String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'):null,unixtime:clock?wall:null};},call:(method,args,callback)=>{if(method==='Script.GetCode'){assert.equal(args.id,opts.scriptId||1);assert.equal(args.len,512);const item={method,args,callback};localCalls.push(item);if(opts.deferFlash)flashPending.push(item);else flashReply(item,opts.flashError||0);return;}if(method.startsWith('KVS.')){const item={method,args,callback};localCalls.push(item);if(opts.deferKvs)kvPending.push(item);else kvReply(item,method==='KVS.Get'?(opts.readError||0):(opts.writeError||0));return;}calls.push({wall,uptime,method,args,stage:vm.runInContext(translate('alarmStufe'),c)});if(method==='Switch.Set'){const item={args,callback};if(opts.deferSwitch)switchPending.push(item);else switchReply(item,switchErrors.shift()||0);}else pending.push({callback,method,args});}},
 HTTPServer:{registerEndpoint:(name,handler)=>{endpoint=handler;return "/script/1/"+name;}},
 Timer:{set:(...args)=>{timers.push(args);return timers.length;}},BLE:{Scanner:{SCAN_RESULT:1,INFINITE_SCAN:-1,Subscribe:()=>{},Start:()=>true}}});
 vm.runInContext('String.prototype.at=function(i){return this.charCodeAt(i);};',c);vm.runInContext(code,c);
 const ev=expr=>vm.runInContext(translate(expr),c);
 function noMotion(){ev('empfangen(1,{addr:SENSOR_MAC,rssi:-65,service_data:{fcd2:"\\x40\\x21\\x00"}});');}
 function motion(){ev('empfangen(1,{addr:SENSOR_MAC,rssi:-65,service_data:{fcd2:"\\x40\\x21\\x01"}});');}
 function advance(sec){for(let left=sec;left>0;){const step=Math.min(5,left);left-=step;wall+=step;uptime+=step;ev('pruefen();statusAusgeben();');}}
 function reply(data,error=0,code=200){const item=pending.shift();assert(item,'expected pending HTTP');item.callback({code,body:JSON.stringify(data)},error);}
 function setClock(valid){clock=valid;ev('pruefen();statusAusgeben();');}
 function jump(iso){wall=Date.parse(iso)/1000;ev('pruefen();statusAusgeben();');}
 function control(body,options={}){const response={sent:false,send(){if(Buffer.byteLength(this.body||'','utf8')>1024){this.code=500;this.body='Response body too large';}this.sent=true;}};endpoint({method:options.method||'POST',query:options.query||'',headers:options.noHeader?[]:[['X-Flurwache-Control','1']],body:typeof body==='string'?body:JSON.stringify(body)},response);return response;}
 return {ev,noMotion,motion,advance,reply,setClock,jump,calls,logs,timers,localCalls,control,replyKvs:(error=0)=>{const item=kvPending.shift();assert(item);kvReply(item,error);},replyFlash:(error=0)=>{const item=flashPending.shift();assert(item);flashReply(item,error);},get storedCode(){return storedCode.toString('utf8');},get savedPause(){return saved;},replySwitch:(error=0)=>{const item=switchPending.shift();assert(item);switchReply(item,error);},get relay(){return relay;},get nextHTTP(){return pending[0];},get pending(){return pending.length;}};
}
module.exports={boot};
if(require.main===module){
test('No new alarm during night; explicit pause logs',()=>{const s=boot('2026-12-06T23:00:00+01:00');s.noMotion();s.advance(3600);assert.equal(s.calls.length,0);assert.equal(s.ev('ruheSeit'),null);assert(s.logs.some(x=>x.includes('Ruhepause')));});
test('Morning starts full 15 minutes using known idle sensor state',()=>{const s=boot('2026-12-07T07:55:00+01:00');s.noMotion();s.advance(300);assert.equal(s.ev('ruheSeit'),300);s.advance(895);assert.equal(s.calls.length,0);s.advance(5);assert.equal(s.calls.length,1);assert.equal(s.calls[0].uptime,1200);});
test('Idle time before 22:00 does not carry into next morning',()=>{const s=boot('2026-12-06T21:55:00+01:00');s.noMotion();s.advance(600);assert.equal(s.calls.length,0);s.jump('2026-12-07T08:00:00+01:00');const since=s.ev('ruheSeit');s.advance(895);assert.equal(s.calls.length,0);s.advance(5);assert.equal(s.calls.length,1);assert.equal(s.calls[0].uptime-since,900);});
test('Start included, end excluded',()=>{for(const [iso,expected] of [['2026-12-06T07:59:59+01:00',0],['2026-12-06T08:00:00+01:00',1],['2026-12-06T21:59:59+01:00',1],['2026-12-06T22:00:00+01:00',0]])assert.equal(boot(iso).ev('zeitStatus'),expected,iso);});
test('Existing chain continues polling and can escalate after 22:00',()=>{const s=boot('2026-12-06T21:44:00+01:00');s.noMotion();s.advance(900);assert.equal(s.ev('alarmStufe'),1);s.reply({status:1,receipt:'R'.repeat(30)});s.advance(30);s.reply({status:1,acknowledged:0,expired:0});s.advance(30);assert.equal(s.ev('zeitStatus'),0);assert.equal(s.ev('alarmStufe'),1);s.reply({status:1,acknowledged:0,expired:0});s.advance(600);s.reply({status:1,acknowledged:0,expired:1});assert.equal(s.ev('alarmStufe'),2);s.advance(5);assert.equal(s.calls.at(-1).stage,2);s.reply({status:1,receipt:'S'.repeat(30)});s.advance(30);s.reply({status:1,acknowledged:1,expired:0,acknowledged_by:'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF'});assert.equal(s.ev('alarmStufe'),0);const n=s.calls.length;s.advance(1800);assert.equal(s.calls.length,n);});
test('In-flight first POST at pause boundary is preserved',()=>{const s=boot('2026-12-06T21:44:00+01:00');s.noMotion();s.advance(900);s.advance(60);assert.equal(s.ev('zeitStatus'),0);assert.equal(s.ev('alarmStufe'),1);s.reply({status:1,receipt:'R'.repeat(30)});s.advance(30);assert.equal(s.calls.at(-1).method,'HTTP.GET');});
test('Unsynced clock prevents new alarms and recovers with a fresh countdown',()=>{const s=boot('2026-12-06T08:00:00+01:00');s.setClock(false);s.noMotion();s.advance(1800);assert.equal(s.calls.length,0);assert.equal(s.ev('zeitStatus'),-1);s.setClock(true);const start=s.ev('ruheSeit');s.advance(900);assert.equal(s.calls.length,1);assert.equal(s.calls[0].uptime-start,900);});
test('Clock loss clears partial idle countdown',()=>{const s=boot('2026-12-06T08:00:00+01:00');s.noMotion();s.advance(600);s.setClock(false);s.advance(600);assert.equal(s.calls.length,0);s.setClock(true);s.advance(895);assert.equal(s.calls.length,0);s.advance(5);assert.equal(s.calls.length,1);});
test('Current chain continues when clock sync is lost',()=>{const s=boot('2026-12-06T12:00:00+01:00');s.noMotion();s.advance(900);s.reply({status:1,receipt:'R'.repeat(30)});s.setClock(false);s.advance(30);assert.equal(s.calls.at(-1).method,'HTTP.GET');s.reply({status:1,acknowledged:1,expired:0});assert.equal(s.ev('alarmStufe'),0);});
test('24-hour mode works without a synchronized wall clock',()=>{const s=boot('2026-12-06T23:00:00+01:00',{ZEITFENSTER_NUTZEN:false});s.setClock(false);s.noMotion();s.advance(900);assert.equal(s.calls.length,1);});
test('Overnight window remains continuous across midnight',()=>{const s=boot('2026-12-06T23:55:00+01:00',{AKTIV_VON:'22:00',AKTIV_BIS:'08:00'});s.noMotion();s.advance(895);assert.equal(s.calls.length,0);assert.equal(s.ev('ruheSeit'),0);s.advance(5);assert.equal(s.calls.length,1);});
test('Overnight window boundaries',()=>{const cfg={AKTIV_VON:'22:00',AKTIV_BIS:'08:00'};for(const [iso,expected] of [['2026-12-06T21:59:59+01:00',0],['2026-12-06T22:00:00+01:00',1],['2026-12-07T07:59:59+01:00',1],['2026-12-07T08:00:00+01:00',0]])assert.equal(boot(iso,cfg).ev('zeitStatus'),expected);});
test('Invalid/equal times stop initialization',()=>{for(const opts of [{AKTIV_VON:'25:00'},{AKTIV_BIS:'8:00'},{AKTIV_VON:'22:00',AKTIV_BIS:'22:00'},{ZEITFENSTER_NUTZEN:'true'}]){const s=boot('2026-12-06T12:00:00+01:00',opts);assert.equal(s.timers.length,0);assert(s.logs.some(x=>x.includes('STOPP')));}});
test('Jump to another active day does not reuse overnight idle time',()=>{const s=boot('2026-12-06T12:00:00+01:00');s.noMotion();s.advance(600);s.jump('2026-12-07T12:10:00+01:00');assert.equal(s.calls.length,0);assert.equal(s.ev('ruheSeit'),600);s.advance(900);assert.equal(s.calls.length,1);});
test('Motion resets the active countdown normally',()=>{const s=boot('2026-12-06T12:00:00+01:00');s.noMotion();s.advance(600);s.motion();s.advance(1200);assert.equal(s.calls.length,0);s.noMotion();s.advance(900);assert.equal(s.calls.length,1);});
test('No assumed idle countdown without any sensor report',()=>{const s=boot('2026-12-07T07:55:00+01:00');s.advance(3600);assert.equal(s.calls.length,0);assert.equal(s.ev('ruheSeit'),null);});

function firstAlarm(s,seconds=900){s.noMotion();s.advance(seconds);assert.equal(s.ev('alarmStufe'),1);s.reply({status:1,receipt:'R'.repeat(30)});s.advance(30);}
function ownAck(s){s.reply({status:1,acknowledged:1,expired:0});assert.equal(s.ev('alarmStufe'),0);}
function posts(s){return s.calls.filter(x=>x.method==='HTTP.POST');}
test('Own acknowledgement restarts full 120 minutes, repeatedly without movement',()=>{
 const s=boot('2026-12-08T08:00:00+01:00',{INAKTIV_MINUTEN:120});firstAlarm(s,7200);ownAck(s);
 assert.equal(s.ev('fertig'),false);assert.equal(s.ev('ruheSeit'),7230);
 s.advance(7195);assert.equal(posts(s).length,1);s.advance(5);assert.equal(posts(s).length,2);
 s.reply({status:1,receipt:'S'.repeat(30)});s.advance(30);ownAck(s);
 s.advance(7195);assert.equal(posts(s).length,2);s.advance(5);assert.equal(posts(s).length,3);
 assert(s.logs.some(x=>x.includes('[NEUSTART]')&&x.includes('120')));
});
test('Repeated no-motion telegrams do not postpone acknowledgement countdown',()=>{
 const s=boot('2026-12-08T08:00:00+01:00');firstAlarm(s);ownAck(s);const start=s.ev('ruheSeit');
 s.advance(300);s.noMotion();assert.equal(s.ev('ruheSeit'),start);s.advance(595);assert.equal(posts(s).length,1);s.advance(5);assert.equal(posts(s).length,2);
});
test('Movement after acknowledgement cancels and restarts the idle countdown normally',()=>{
 const s=boot('2026-12-08T08:00:00+01:00');firstAlarm(s);ownAck(s);s.advance(600);s.motion();s.advance(900);assert.equal(posts(s).length,1);
 s.noMotion();s.advance(895);assert.equal(posts(s).length,1);s.advance(5);assert.equal(posts(s).length,2);
});
test('Movement during alarm does not acknowledge; own ack waits for no-motion state',()=>{
 const s=boot('2026-12-08T08:00:00+01:00');firstAlarm(s);s.motion();assert.equal(s.ev('alarmStufe'),1);ownAck(s);assert.equal(s.ev('ruheSeit'),null);
 s.advance(900);assert.equal(posts(s).length,1);s.noMotion();s.advance(900);assert.equal(posts(s).length,2);
});
test('Idle report during alarm cannot shorten full interval after own acknowledgement',()=>{
 const s=boot('2026-12-08T08:00:00+01:00');firstAlarm(s);s.motion();s.noMotion();s.advance(120);ownAck(s);
 assert.equal(s.ev('ruheSeit'),1050);s.advance(895);assert.equal(posts(s).length,1);s.advance(5);assert.equal(posts(s).length,2);
});
test('Own acknowledgement during night waits until morning and then full interval',()=>{
 const s=boot('2026-12-08T21:44:00+01:00');firstAlarm(s);s.advance(60);ownAck(s);assert.equal(s.ev('zeitStatus'),0);assert.equal(s.ev('ruheSeit'),null);
 s.advance(600);assert.equal(posts(s).length,1);s.jump('2026-12-09T08:00:00+01:00');s.advance(895);assert.equal(posts(s).length,1);s.advance(5);assert.equal(posts(s).length,2);
});
test('Acknowledgement countdown crossing 22:00 does not start a new chain at night',()=>{
 const s=boot('2026-12-08T21:44:00+01:00');firstAlarm(s);ownAck(s);s.advance(900);assert.equal(posts(s).length,1);assert.equal(s.ev('ruheSeit'),null);
 s.jump('2026-12-09T08:00:00+01:00');s.advance(900);assert.equal(posts(s).length,2);
});
test('Clock loss at acknowledgement pauses and clock recovery starts a fresh interval',()=>{
 const s=boot('2026-12-08T08:00:00+01:00');firstAlarm(s);s.setClock(false);ownAck(s);assert.equal(s.ev('ruheSeit'),null);s.advance(900);assert.equal(posts(s).length,1);
 s.setClock(true);s.advance(895);assert.equal(posts(s).length,1);s.advance(5);assert.equal(posts(s).length,2);
});
test('Unconfirmed acknowledgement still escalates; friend acknowledgement does not rearm',()=>{
 const s=boot('2026-12-08T08:00:00+01:00');firstAlarm(s);s.reply({status:1,acknowledged:0,expired:1});assert.equal(s.ev('alarmStufe'),2);
 s.advance(5);s.reply({status:1,receipt:'S'.repeat(30)});s.advance(30);s.reply({status:1,acknowledged:1,expired:0});
 assert.equal(s.ev('fertig'),true);s.advance(1800);assert.equal(posts(s).length,2);
});

console.log('TOTAL '+checks+' schedule scenarios passed; no real network calls.');

}
