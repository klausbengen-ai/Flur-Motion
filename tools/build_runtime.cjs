// Build tools run on the computer; the generated Shelly code needs no dependency.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{minify}=require('terser');
const root=path.resolve(__dirname,'..');
(async()=>{
 const source=fs.readFileSync(path.join(root,'src/Flurwache.js'),'utf8');
 // No compression transformations or property renaming. Public settings stay named.
 // Reduce retained function text; keep configuration lines and diagnostics usable.
 const reserved=[...source.matchAll(/^let ([A-Z][A-Z_0-9]*) =/gm)].map(m=>m[1]);
 const nameCache={};
 const result=await minify(source,{compress:false,mangle:{toplevel:true,reserved},nameCache,ecma:2015,
  format:{ast:true,code:true,comments:false,ascii_only:false,quote_style:2,inline_script:false}});
 let code=result.ast.body.map(node=>node.print_to_string({comments:false,ascii_only:false,quote_style:2,inline_script:false})+';').join('\n')+'\n';
 code=code.replace(/^let ([A-Za-z_][A-Za-z0-9_]*)=/gm,'let $1 = ');
 code='// Flurwache 1.6.4 / 13.12.2026 - kompakte Shelly-Fassung.\n// Lesbarer Quelltext: src/Flurwache.js. Einstellungen ueber die HTML-Anwendung.\n'+code;
 if(Buffer.byteLength(code)>25000)throw Error('Deployment exceeds the project source budget of 25000 bytes (not a device heap limit).');
 fs.writeFileSync(path.join(root,'Shelly_Flur_Pushover_15min.js'),code);
 const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
 fs.writeFileSync(path.join(root,'tools/runtime-build.json'),JSON.stringify({version:'1.6.4',terser:require('terser/package.json').version,source_sha256:sha(source),deployment_sha256:sha(code),source_bytes:Buffer.byteLength(source),deployment_bytes:Buffer.byteLength(code)},null,2)+'\n');
 fs.writeFileSync(path.join(root,'tools/runtime-symbols.json'),JSON.stringify(nameCache.vars.props,null,2)+'\n');
 console.log('Runtime source:',Buffer.byteLength(source),'bytes; deployment:',Buffer.byteLength(code),'bytes. Actual heap depends on device/firmware.');
})().catch(e=>{console.error(e);process.exit(1)});
