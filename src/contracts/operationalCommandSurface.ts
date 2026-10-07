export const OPERATIONAL_COMMAND_SURFACE_SCHEMA = 'kdo.operational-command-surface/v1' as const;
export interface OperationalCommandSurfaceProjection { schema: typeof OPERATIONAL_COMMAND_SURFACE_SCHEMA; authoritativeSources: string[]; browserAuthority: 'NONE'; executionAuthority: 'ACTION_KERNEL_PLATFORM'; }
