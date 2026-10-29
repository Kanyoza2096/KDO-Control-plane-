#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const checks = [];
const add = (name, ok) => checks.push({ name, ok: Boolean(ok) });

const registry = read('src/pages/registry.tsx');
const contract = read('src/contracts/finalPlatformCertification.ts');
const promotion = read('src/contracts/promotionOperations.ts');
const certification = read('src/contracts/certificationOperations.ts');
const api = read('src/lib/apiClient.ts');

add('final platform gate contract exists', contract.includes('KDO.FinalPlatformCertification/v1'));
add('final gate is mutation denied', contract.includes('mutationAdmitted: false'));
add('production autonomy is not falsely certified', contract.includes("productionAutonomy: 'CERTIFIED' | 'NOT_PROVEN'") && contract.includes("currentProductionAutonomy: 'NOT_PROVEN'"));
add('customer exposure remains not admitted', contract.includes("currentCustomerExposure: 'NOT_ADMITTED'"));
add('promotion remains separate', promotion.includes('Promotion requires authoritative policy'));
add('certification remains separate from exposure', certification.includes('Certification never grants customer exposure'));
add('command center page registered', registry.includes("final-platform-certification"));
add('browser transport remains gateway-only', api.includes('getKCPGRestBase') && !api.includes('fetch(' + '`' + 'http'));
add('no direct provider executor added to command center', !registry.includes('provider.publish') && !registry.includes('plugin.publish'));

const failed = checks.filter((x) => !x.ok);
for (const check of checks) console.log(`${check.ok ? '✓' : '✗'} ${check.name}`);
if (failed.length) {
  console.error(`IPC-20 final platform certification: FAIL (${failed.length}/${checks.length})`);
  process.exit(1);
}
console.log(`IPC-20 final platform certification: PASS (${checks.length} structural checks; production autonomy remains NOT_PROVEN)`);
