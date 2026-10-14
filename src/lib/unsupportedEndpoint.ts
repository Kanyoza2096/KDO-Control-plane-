export interface UnsupportedEndpointResult {
  ok: false;
  status: 'unsupported';
  error: 'ROUTE_UNSUPPORTED';
  path: string;
  message: string;
}

export function unsupportedEndpoint(path: string, message = 'This capability is not exposed by the current backend route contract.') : UnsupportedEndpointResult {
  return { ok: false, status: 'unsupported', error: 'ROUTE_UNSUPPORTED', path, message };
}
