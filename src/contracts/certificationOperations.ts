export type CertificationStatus = 'READY' | 'BLOCKED' | 'INCONCLUSIVE' | 'NOT_PROVEN';
export interface CertificationGate { id:string; name:string; required:true; status:CertificationStatus; evidence:string[]; blockers:string[]; authority:'backend_observation'|'derived'; }
export interface CertificationSnapshot { schema:'KDO.CertificationOperationsSnapshot/v1'; status:CertificationStatus; capabilityCount:number; gates:CertificationGate[]; evidence:string[]; warnings:string[]; observedAt:string; sourceAuthority:'backend_observation'; customerExposureAllowed:false; }
const arr=(v:unknown)=>Array.isArray(v)?v:[];
export function buildCertificationSnapshot(s:any):CertificationSnapshot {
 const read=s?.readModel ?? null;
 const caps=Array.isArray(s?.capabilities) ? s.capabilities : null;
 const tests=Array.isArray(s?.test) ? s.test : null;
 const failures=Array.isArray(s?.failures) ? s.failures : null;
 const gov=s?.governance && typeof s.governance === 'object' ? s.governance : null;
 const exec=s?.execution && typeof s.execution === 'object' ? s.execution : null;
 const intel=s?.intelligence && typeof s.intelligence === 'object' ? s.intelligence : null;
 const hasEvidence=(v:any)=>Array.isArray(v) ? v.length > 0 : Boolean(v?.evidence?.length || v?.observedAt || v?.observed_at || v?.status);
 const gates:CertificationGate[]=[
  {id:'capability-registry',name:'Capability identity and lifecycle',required:true,status:hasEvidence(caps)?'READY':'NOT_PROVEN',evidence:hasEvidence(caps)?['/commands','capability lifecycle projection']:[],blockers:hasEvidence(caps)?[]:['authoritative capability lifecycle evidence unavailable'],authority:hasEvidence(caps)?'backend_observation':'derived'},
  {id:'safe-tests',name:'Capability test evidence',required:true,status:hasEvidence(tests)?'READY':'NOT_PROVEN',evidence:hasEvidence(tests)?['Capability Test Lab backend sources']:[],blockers:hasEvidence(tests)?[]:['authoritative test execution evidence unavailable'],authority:hasEvidence(tests)?'backend_observation':'derived'},
  {id:'failure-recovery',name:'Failure and recovery evidence',required:true,status:hasEvidence(failures)?'READY':'NOT_PROVEN',evidence:hasEvidence(failures)?['failure-recovery contract/runs']:[],blockers:hasEvidence(failures)?[]:['failure/recovery evidence unavailable'],authority:hasEvidence(failures)?'backend_observation':'derived'},
  {id:'governance',name:'Governance and authority boundary',required:true,status:hasEvidence(gov)?'READY':'NOT_PROVEN',evidence:hasEvidence(gov)?['governance operations sources']:[],blockers:hasEvidence(gov)?[]:['governance evidence unavailable'],authority:hasEvidence(gov)?'backend_observation':'derived'},
  {id:'execution',name:'Execution and reconciliation truth',required:true,status:hasEvidence(exec)?'READY':'NOT_PROVEN',evidence:hasEvidence(exec)?['execution operations sources']:[],blockers:hasEvidence(exec)?[]:['execution evidence unavailable'],authority:hasEvidence(exec)?'backend_observation':'derived'},
  {id:'intelligence',name:'Outcome and learning evidence',required:true,status:hasEvidence(intel)?'READY':'NOT_PROVEN',evidence:hasEvidence(intel)?['intelligence/learning sources']:[],blockers:hasEvidence(intel)?[]:['outcome/learning evidence unavailable'],authority:hasEvidence(intel)?'backend_observation':'derived'},
 ];
 const evidence=gates.flatMap(g=>g.evidence); const warnings=gates.flatMap(g=>g.blockers);
 const status:CertificationStatus = !read ? 'NOT_PROVEN' : gates.some(g=>g.status==='NOT_PROVEN') ? 'INCONCLUSIVE' : 'BLOCKED';
 return {schema:'KDO.CertificationOperationsSnapshot/v1',status,capabilityCount:caps?.length ?? 0,gates,evidence,warnings,observedAt:read?.observedAt ?? read?.observed_at ?? 'UNKNOWN',sourceAuthority:'backend_observation',customerExposureAllowed:false};
}
export const CERTIFICATION_CONTRACT={schema:'KDO.CertificationOperationsContract/v1',readEndpoints:['GET /command-center/read-model','GET /commands','GET /failure-recovery/contract','GET /failure-recovery/runs','GET /council/decisions','GET /runtime/workforce-execution','GET /system/connectors'],boundary:'Certification is an evidence-backed lifecycle decision; command presence or a green dashboard does not prove certification.',promotionBoundary:'Certification never grants customer exposure. Promotion requires a separate authoritative lifecycle and exposure command.',regressionRule:'A certified capability may regress to testing/degraded when authoritative evidence fails.'} as const;
