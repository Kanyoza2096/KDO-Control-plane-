/**
 * Frontend contract for the repository-binding route that KCPG-Gateway must
 * expose before this UI may bind a repository. The backend endpoint exists,
 * but the Control Plane BFF route does not yet. Never replace this with a
 * direct backend origin from the browser.
 */
export const ENGINEERING_REPOSITORY_BINDING_GATEWAY_READY = true;

export const ENGINEERING_REPOSITORY_BINDING_ROUTE_TEMPLATE = '/engineering/console/tasks/{task_id}/repository';
export const ENGINEERING_REPOSITORY_BINDING_GATEWAY_PATH_TEMPLATE = `/api/v1${ENGINEERING_REPOSITORY_BINDING_ROUTE_TEMPLATE}`;

export const ENGINEERING_REPOSITORY_BINDING_DEPENDENCY = 'KCPG-Gateway exposes POST /api/v1/engineering/console/tasks/{task_id}/repository (deployed commit c88079c0847e8e7141036df33c39eb59ec2c7a6b); requests use the authenticated session, X-Workspace-ID, X-Correlation-ID, and expected_revision.';

export const ENGINEERING_REPOSITORY_BINDING_BLOCKED_MESSAGE = 'Repository binding is unavailable. The Control Plane gateway rejected the request; no direct backend fallback is permitted.';

export interface EngineeringRepositoryBindingGatewayContract {
  method: 'POST';
  gatewayPathTemplate: string;
  routeTemplate: string;
  requiredHeaders: readonly string[];
  bodyFields: readonly string[];
  successStatus: number;
  expectedErrors: readonly number[];
  browserPolicy: string;
  dependency: string;
}

export const ENGINEERING_REPOSITORY_BINDING_CONTRACT: EngineeringRepositoryBindingGatewayContract = {
  method: 'POST',
  gatewayPathTemplate: ENGINEERING_REPOSITORY_BINDING_GATEWAY_PATH_TEMPLATE,
  routeTemplate: ENGINEERING_REPOSITORY_BINDING_ROUTE_TEMPLATE,
  requiredHeaders: ['Cookie session', 'X-Workspace-ID', 'X-Correlation-ID'],
  bodyFields: ['repository_full_name', 'base_ref?', 'expected_revision'],
  successStatus: 200,
  expectedErrors: [400, 401, 403, 404, 409, 422, 503],
  browserPolicy: 'gateway-only; no direct backend origin; no browser-side bypass',
  dependency: ENGINEERING_REPOSITORY_BINDING_DEPENDENCY,
};
