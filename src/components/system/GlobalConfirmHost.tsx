import { useConfirmStore } from '../../store/useConfirmStore';
import { ConfirmDialog } from './ConfirmDialog';
import { useStore } from '../../store/useStore';
import { roleRank } from '../../lib/controlPlaneCommands';

export function GlobalConfirmHost() {
  const request = useConfirmStore((s) => s.request);
  const role = (useStore((s) => (s as any).operatorRole) as string) || 'viewer';

  if (!request) return null;

  const need = request.minRole || 'viewer';
  const allowed = roleRank(role) >= roleRank(need);

  return (
    <ConfirmDialog
      open
      title={request.title}
      body={
        allowed
          ? request.body
          : `${request.body}\n\nBlocked: requires ${need} role (current: ${role}).`
      }
      confirmLabel={request.confirmLabel || 'Confirm'}
      danger={request.danger !== false}
      onCancel={() => request.resolve(false)}
      onConfirm={() => {
        if (!allowed) {
          request.resolve(false);
          return;
        }
        request.resolve(true);
      }}
    />
  );
}
