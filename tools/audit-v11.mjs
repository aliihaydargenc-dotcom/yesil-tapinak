import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const files=fs.readdirSync('src',{recursive:true}).filter(f=>/\.(mjs|ts)$/.test(f)).map(f=>'src/'+f);
const report=files.map(file=>{const source=fs.readFileSync(file,'utf8');return {file,bytes:Buffer.byteLength(source),lines:source.split('\n').length,imports:[...source.matchAll(/from ['"]([^'"]+)/g)].map(m=>m[1]),domIds:[...source.matchAll(/getElementById\(['"]([^'"]+)/g)].map(m=>m[1]),functionCount:[...source.matchAll(/\bfunction\b/g)].length}});
fs.mkdirSync('artifacts/rea',{recursive:true});fs.writeFileSync('artifacts/rea/static-audit.json',JSON.stringify(report,null,2));
const manifest=JSON.parse(fs.readFileSync('ASSET_MANIFEST.json'));
for(const asset of manifest){const file=path.join('public-v11',asset.file);if(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==asset.sha256)throw Error('asset digest mismatch '+file);}
if(fs.existsSync('dist/assets/01.webp')||fs.existsSync('dist/assets/27.mp3'))throw Error('legacy asset in deployment');
console.log('PASS source inventory and '+manifest.length+' asset SHA-256 digests; quarantined legacy assets absent');
