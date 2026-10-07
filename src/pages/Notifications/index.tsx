import { useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useStore } from '../../store/useStore';
import { Bell, AlertTriangle, ShieldCheck, CheckCircle2, Trash2, Info } from 'lucide-react';
import { LiveResourceList } from '../../components/ui/LiveResourceList';
import { api } from '../../lib/apiClient';
/* __LIVE_RESOURCE_INJECTED__ */

interface NotificationItem {
  id: string;
  type: 'security' | 'cluster' | 'governance' | 'info';
  title: string;
  description: string;
  time: string;
  read: boolean;
}

export function NotificationsPage() {
  const { showToast } = useStore();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const markAllRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
    showToast('All notifications marked as read.');
  };

  const clearAll = () => {
    setNotifications([]);
    showToast('Notification center cleared.');
  };

  return (
    <PageContainer>

      <LiveResourceList
        queryKey={['notifications', 'live']}
        fetcher={() => api.getNotifications()}
        listKeys={['notifications','items','data']}
        title="Backend records"
        columns={['Name / id', 'Status']}
        emptyHint="Connected endpoint returned no rows — not simulated"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2 font-mono">
            <Bell className="w-5 h-5 text-cyan-400" />
            NOTIFICATION DISPATCH & EVENT FEED
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Real-time security alerts, governance quorum milestones, and hardware alarms
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={markAllRead}>
            Mark All Read
          </Button>
          <Button size="sm" variant="danger" onClick={clearAll} icon={<Trash2 className="w-3.5 h-3.5" />}>
            Clear
          </Button>
        </div>
      </div>

      <Card variant="glass" className="p-4 space-y-3 font-mono text-xs">
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-slate-500 font-mono">
              No active notifications in feed.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-xl border flex items-start gap-3 transition-colors ${
                  n.read ? 'bg-white/[0.02] border-white/5 opacity-75' : 'bg-white/5 border-cyan-500/30'
                }`}
              >
                <div className="mt-0.5">
                  {n.type === 'security' && <AlertTriangle className="w-4 h-4 text-rose-400" />}
                  {n.type === 'governance' && <ShieldCheck className="w-4 h-4 text-purple-400" />}
                  {n.type === 'cluster' && <CheckCircle2 className="w-4 h-4 text-cyan-400" />}
                  {n.type === 'info' && <Info className="w-4 h-4 text-slate-400" />}
                </div>

                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">{n.title}</span>
                    <span className="text-[10px] text-slate-500">{n.time}</span>
                  </div>
                  <p className="text-slate-300 font-sans text-xs">{n.description}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </PageContainer>
  );
}