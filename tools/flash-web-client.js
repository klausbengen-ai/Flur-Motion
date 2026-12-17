// Canonical first line: no newline, mutable configuration or credentials before the UI.
function finalisiereShellyWeb(code){
  const marker='/*FW_UI_FLASH_V1 ',end=' FW_UI_END*/';
  const at=code.indexOf(marker),stop=code.indexOf(end);
  if(at<0||stop<at||at!==code.lastIndexOf(marker)||stop!==code.lastIndexOf(end))throw Error('Flash-Bedienseite fehlt oder ist uneindeutig.');
  const header=code.slice(at,stop+end.length);
  if(/[\r\n]/.test(header))throw Error('Zeilenumbruch in Flash-Bedienseite.');
  const body=code.slice(0,at)+code.slice(stop+end.length).replace(/^\r?\n/,'');
  if(!/^let PAUSEN_OFFSET = \d+;$/m.test(body))throw Error('Flash-Position fehlt.');
  return header+'\n'+body.replace(/^let PAUSEN_OFFSET = \d+;$/m,'let PAUSEN_OFFSET = '+marker.length+';');
}
function pruefeShellyWeb(code){
  if(finalisiereShellyWeb(code)!==code)throw Error('Flash-Position stimmt nicht. Bitte Code neu erstellen.');
  const data=code.slice('/*FW_UI_FLASH_V1 '.length,code.indexOf(' FW_UI_END*/'));
  const m=code.match(/^let PAUSEN_TEIL_ANZAHL = (\d+);$/m),n=m?Number(m[1]):0;
  if(n<1||n>99||data.length!==(n+1)*512||/[^\x20-\x7e]/.test(data)||data.includes('*/'))throw Error('Flash-Seitenteile sind ungültig.');
  for(let i=0;i<=n;i++){const tag=String(i).padStart(3,'0');if(data.slice(i*512,i*512+12)!=='FWUI165:'+tag+':'||data.slice((i+1)*512-12,(i+1)*512)!==':END165:'+tag+':')throw Error('Flash-Seitenteil passt nicht zur Position.');}
  if(/^let PAUSEN_(START|TEILE) =/m.test(code))throw Error('Veraltete speicherintensive Bedienseite.');
}
if(typeof module!=='undefined')module.exports={finalisiereShellyWeb,pruefeShellyWeb};
