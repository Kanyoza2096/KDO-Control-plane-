/**
 * Frontend contract for the repository-binding route that KCPG-Gateway must
 * expose before this UI may bind a repository. The backend endpoint exists,
 * but the Control Plane BFF route does not yet. Never replace this with a
 * direct backend origin from the browser.
 */
export const ENGINEERING_REPOSITORY_BINDING_GATEWAY_READY = false;

export const ENGINEERING_REPOSITORY_BINDING_ROUTE_TEMPLATE = '/engineering/console/tasks/{task_id}/repository';
export const ENGINEERING_REPOSITORY_BINDING_GATEWAY_PATH_TEMPLATE = `/api/v1${ENGINEERING_REPOSITORY_BINDING_ROUTE_TEMPLATE}`;

export const ENGINEERING_REPOSITORY_BINDING_DEPENDENCY = 'KCPG-Gateway/Control Plane BFF must expose POST /api/v1/engineering/console/tasks/{task_id}/repository with the authenticated session, X-Workspace-ID, X-Correlation-ID, and expected_revision before this UI can bind a repository.';

export const ENGINEERING_REPOSITORY_BINDING_BLOCKED_MESSAGE = 'Repository binding is paused: the Control Plane gateway route is not exposed yet. No direct backend call was made and no unbound task was created by this action.';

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
