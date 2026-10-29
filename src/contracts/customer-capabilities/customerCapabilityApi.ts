/**
 * Typed frontend boundary for required customer capability operations.
 * Endpoint bindings deliberately remain absent until backend routes and auth
 * contracts are verified. Do not replace this with guessed REST paths.
 */
import { unsupportedEndpoint, type UnsupportedEndpointResult } from '../../lib/unsupportedEndpoint';

export type CustomerCapabilityId =
  | 'customer-organization'
  | 'customer-billing'
  | 'customer-support'
  | 'customer-team'
  | 'customer-privacy'
  | 'customer-activity'
  | 'customer-workflow-preview';

export type CustomerCapabilityOperation =
  | 'read_account' | 'read_organization' | 'update_organization' | 'create_workspace' | 'change_workspace_lifecycle'
  | 'list_plans' | 'read_entitlements' | 'read_subscription' | 'request_plan_change' | 'list_invoices' | 'read_invoice' | 'read_payment_methods' | 'request_payment_method_change' | 'read_usage'
  | 'create_case' | 'list_cases' | 'read_case' | 'reply_to_case' | 'request_escalation' | 'attach_file'
  | 'read_profile' | 'update_profile' | 'list_members' | 'invite_member' | 'resend_invitation' | 'revoke_invitation' | 'change_member_role' | 'remove_member'
  | 'create_export_request' | 'read_export_request' | 'create_deletion_request' | 'read_deletion_request' | 'cancel_eligible_request' | 'download_verified_export'
  | 'list_customer_visible_events' | 'read_customer_visible_event'
  | 'validate_preview_payload' | 'preview_workflow_without_side_effects';

export type CapabilityContractStatus = 'contract_pending' | 'dedicated_dry_run_contract_pending';

export interface CapabilityOperationResult<T = unknown> {
  supported: true;
  data: T;
}

export type CapabilityBoundaryResult<T = unknown> = CapabilityOperationResult<T> | UnsupportedEndpointResult;

const CAPABILITY_BY_OPERATION: Record<CustomerCapabilityOperation, CustomerCapabilityId> = {
  read_account: 'customer-organization', read_organization: 'customer-organization', update_organization: 'customer-organization', create_workspace: 'customer-organization', change_workspace_lifecycle: 'customer-organization',
  list_plans: 'customer-billing', read_entitlements: 'customer-billing', read_subscription: 'customer-billing', request_plan_change: 'customer-billing', list_invoices: 'customer-billing', read_invoice: 'customer-billing', read_payment_methods: 'customer-billing', request_payment_method_change: 'customer-billing', read_usage: 'customer-billing',
  create_case: 'customer-support', list_cases: 'customer-support', read_case: 'customer-support', reply_to_case: 'customer-support', request_escalation: 'customer-support', attach_file: 'customer-support',
  read_profile: 'customer-team', update_profile: 'customer-team', list_members: 'customer-team', invite_member: 'customer-team', resend_invitation: 'customer-team', revoke_invitation: 'customer-team', change_member_role: 'customer-team', remove_member: 'customer-team',
  create_export_request: 'customer-privacy', read_export_request: 'customer-privacy', create_deletion_request: 'customer-privacy', read_deletion_request: 'customer-privacy', cancel_eligible_request: 'customer-privacy', download_verified_export: 'customer-privacy',
  list_customer_visible_events: 'customer-activity', read_customer_visible_event: 'customer-activity',
  validate_preview_payload: 'customer-workflow-preview', preview_workflow_without_side_effects: 'customer-workflow-preview',
};

/**
 * Safe default adapter. It explicitly reports unsupported until a verified
 * endpoint contract is registered. It never performs network I/O by guessing.
 */
export function customerCapabilityOperation<T = unknown>(operation: CustomerCapabilityOperation): CapabilityBoundaryResult<T> {
  const capability = CAPABILITY_BY_OPERATION[operation];
  return unsupportedEndpoint(
    `customer-capability://${capability}/${operation}`,
    `The ${operation} operation is specified in the frontend contract blueprint but is not bound to a verified backend endpoint. No request was sent.`,
  );
}

export function getCustomerCapabilityBoundary(capability: CustomerCapabilityId) {
  return {
    capability,
    status: capability === 'customer-workflow-preview' ? 'dedicated_dry_run_contract_pending' as const : 'contract_pending' as const,
    liveEndpointBound: false as const,
    mutationEnabled: false as const,
    operations: (Object.entries(CAPABILITY_BY_OPERATION) as [CustomerCapabilityOperation, CustomerCapabilityId][])
      .filter(([, owner]) => owner === capability)
      .map(([operation]) => operation),
  };
}
