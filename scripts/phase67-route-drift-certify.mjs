import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const gatewayManifest = path.join(root, '../gateway/contracts/kanyoza-route-manifest.v1.json');
const backendManifest = path.join(root, 'src/contracts/kanyoza-route-manifest.v1.json');
const manifestPath = fs.existsSync(gatewayManifest) ? gatewayManifest : backendManifest;
const backend=JSON.parse(fs.readFileSync(manifestPath,'utf8')).routes;
const frontend=JSON.parse(fs.readFileSync(path.join(root,'src/contracts/route-manifest.v1.json'),'utf8')).routes;
const nativePrefixes=['/auth','/commands','/control-plane','/command-center','/director','/jobs','/proxy'];
const bset=new Set(backend.map(r=>`${r.method} ${r.path.replace(/^\/api\/v1/,'')}`));
const shape=p=>p.replace(/\{[^}]+\}/g,'{}');
const bshape=new Set(backend.map(r=>`${r.method} ${shape(r.path.replace(/^\/api\/v1/,''))}`));
const failures=[]; const warnings=[];
for(const r of frontend){
 if(nativePrefixes.some(x=>r.path===x||r.path.startsWith(x+'/'))) continue;
 const p=r.path;
 if(bset.has(`${r.method} ${p}`)||bset.has(`GET ${p}`)) continue;
 if(bshape.has(`${r.method} ${shape(p)}`)){warnings.push({type:'parameter-name-difference',method:r.method,path:p});continue;}
 failures.push({type:'frontend-route-with-no-backend',method:r.method,path:p});
}
const report={schema:'KDORouteDriftReport/v1',backendCount:backend.length,frontendCount:frontend.length,failures,warnings};
fs.writeFileSync(path.join(root,'PHASE67_ROUTE_DRIFT_REPORT.json'),JSON.stringify(report,null,2)+'\n');
console.log(`backend=${backend.length} frontend=${frontend.length} failures=${failures.length} warnings=${warnings.length}`);
if(failures.length)process.exit(2);
