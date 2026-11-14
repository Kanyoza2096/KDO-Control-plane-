import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const gatewayRoots = [
  process.env.KCPG_GATEWAY_ROOT,
  path.resolve(root, '../gateway'),
  path.resolve(root, '../../KCPG_Gateway_Full_Archive_2026-10-13/KCPG-Gateway-KDO'),
].filter(Boolean);
const gatewayRoot = gatewayRoots.find(candidate =>
  fs.existsSync(path.join(candidate, 'contracts/kdo-route-manifest.v1.json'))
);
if (!gatewayRoot) {
  console.error('Route drift certification FAILED: authoritative Gateway KDO manifest not found. Set KCPG_GATEWAY_ROOT.');
  process.exit(2);
}
const backend=JSON.parse(fs.readFileSync(path.join(gatewayRoot, 'contracts/kanyoza-route-manifest.v1.json'),'utf8')).routes;
const frontend=JSON.parse(fs.readFileSync(path.join(root,'src/contracts/route-manifest.v1.json'),'utf8')).routes;
const nativePrefixes=['/auth','/commands','/control-plane','/command-center','/director','/jobs'];
const shape=p=>p.replace(/\{[^}]+\}/g,'{}');
const backendExact=new Set(backend.map(r=>`${r.method} ${r.path}`));
const backendShape=new Set(backend.map(r=>`${r.method} ${shape(r.path)}`));
const failures=[]; const warnings=[];
for(const r of frontend){
 if(nativePrefixes.some(x=>r.path===x||r.path.startsWith(x+'/'))) continue;
 const candidates=r.path.startsWith('/proxy/') ? [r.path.slice('/proxy'.length)] : r.path.startsWith('/api/') ? [r.path] : [`/api/v1${r.path}`];
 if(candidates.some(p=>backendExact.has(`${r.method} ${p}`))) continue;
 if(candidates.some(p=>backendShape.has(`${r.method} ${shape(p)}`))){warnings.push({type:'parameter-name-difference',method:r.method,path:r.path});continue;}
 failures.push({type:'frontend-route-with-no-backend',method:r.method,path:r.path});
}
const report={schema:'KDORouteDriftReport/v1',backendCount:backend.length,frontendCount:frontend.length,backendManifest:'contracts/kanyoza-route-manifest.v1.json',frontendManifest:'src/contracts/route-manifest.v1.json',failures,warnings};
fs.writeFileSync(path.join(root,'PHASE67_ROUTE_DRIFT_REPORT.json'),JSON.stringify(report,null,2)+'\n');
console.log(`backend=${backend.length} frontend=${frontend.length} failures=${failures.length} warnings=${warnings.length}`);
if(failures.length)process.exit(2);
