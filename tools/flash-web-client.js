// Shared by the setup browser, build tools and simulated flash reader.
function finalisiereShellyWeb(code){
  const marker='/*FW_UI_FLASH_V1\n',footer='\nFW_UI_END*/\n';
  if(code.split(marker).length!==2||!code.endsWith(footer))throw Error('Flash-Bedienseite fehlt oder ist uneindeutig.');
  for(let i=0;i<8;i++){
    const offset=new TextEncoder().encode(code.slice(0,code.indexOf(marker)+marker.length)).length;
    if(!/^let PAUSEN_OFFSET = \d+;$/m.test(code))throw Error('Flash-Position fehlt.');
    const next=code.replace(/^let PAUSEN_OFFSET = \d+;$/m,'let PAUSEN_OFFSET = '+offset+';');
    if(next===code)return code;
    code=next;
  }
  throw Error('Flash-Position konnte nicht berechnet werden.');
}
function pruefeShellyWeb(code){
  if(finalisiereShellyWeb(code)!==code)throw Error('Flash-Position stimmt nicht. Bitte Code neu erstellen.');
  const marker='/*FW_UI_FLASH_V1\n',footer='\nFW_UI_END*/\n',at=code.indexOf(marker),data=code.slice(at+marker.length,-footer.length);
  const m=code.match(/^let PAUSEN_TEIL_ANZAHL = (\d+);$/m),n=m?Number(m[1]):0;
  if(n<1||n>998||data.length!==(n+1)*900||/[^\x00-\x7f]/.test(data)||data.includes('*/'))throw Error('Flash-Seitenteile sind ungültig.');
  for(let i=0;i<=n;i++){const tag=String(i).padStart(3,'0');if(data.slice(i*900,i*900+12)!=='FWUI165:'+tag+':'||data.slice((i+1)*900-12,(i+1)*900)!==':END165:'+tag+':')throw Error('Flash-Seitenteil passt nicht zur Position.');}
  if(/^let PAUSEN_(START|TEILE) =/m.test(code.slice(0,at)))throw Error('Veraltete speicherintensive Bedienseite.');
}
if(typeof module!=='undefined')module.exports={finalisiereShellyWeb,pruefeShellyWeb};
