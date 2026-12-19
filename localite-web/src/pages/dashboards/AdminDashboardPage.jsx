import { formatDate } from '../../utils/format';
import { useState } from 'react';
import { ShieldCheck } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { useAction, useResource } from '../../hooks/useResource';
import { banUser, getAdminAnalytics, getAdminReports } from '../../services/api';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Page,
  ResourceState,
  SectionHeader,
} from '../../components/UI';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const action = useAction();
  const [banTarget, setBanTarget] = useState(null);
  const [notice, setNotice] = useState('');

  const resource = useResource(async () => {
    if (user?.admin !== true) return null;
    const [analytics, reports] = await Promise.all([getAdminAnalytics(), getAdminReports()]);
    return { analytics, reports };
  }, [user?.admin]);

  if (user?.admin !== true) {
    return (
      <Page maxWidth="max-w-lg" title="Admin access required">
        <EmptyState
          icon={ShieldCheck}
          title="Restricted area"
          detail="Only Localite administrators can view moderation tools."
        />
      </Page>
    );
  }

  const handleBan = async () => {
    if (!banTarget) return;
    setNotice('');
    const res = await action.run(() => banUser(banTarget));
    setBanTarget(null);
    if (res.ok) {
      setNotice('Member banned.');
      await resource.reload();
    }
  };

  return (
    <Page
      maxWidth="max-w-5xl"
      eyebrow="ADMIN"
      title="Admin dashboard"
      subtitle="Platform totals and pending moderation reports."
    >
      {action.error && <ErrorBanner message={action.error} />}
      {notice && (
        <div className="rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          {notice}
        </div>
      )}

      <ResourceState resource={resource}>
        {resource.data?.analytics && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ['Total users', resource.data.analytics.totalUsers ?? 0],
              ['Total events', resource.data.analytics.totalEvents ?? 0],
              ['Pending reports', resource.data.analytics.pendingReports ?? 0],
            ].map(([label, value]) => (
              <Card key={label} className="py-5 text-center">
                <p className="text-3xl font-bold text-fg tabular-nums">{value}</p>
                <p className="mt-1 text-xs font-medium text-fg-muted">{label}</p>
              </Card>
            ))}
          </div>
        )}

        <SectionHeader title="Pending reports" />
        {resource.data?.reports?.length ? (
          <div className="space-y-3">
            {resource.data.reports.map((report) => (
              <Card key={report.id} className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="orange">{report.targetType}</Badge>
                    <Badge tone="neutral">Target #{report.targetId}</Badge>
                  </div>
                  <p className="text-base font-semibold text-fg">{report.reason}</p>
                  {report.details && <p className="text-sm text-fg-muted">{report.details}</p>}
                  <p className="text-xs text-fg-faint">
                    Reported by {report.reporter?.username || 'member'} · {formatDate(report.reportedAt)}
                  </p>
                </div>
                {report.targetType === 'USER' && (
                  <Button
                    variant="danger-outline"
                    size="sm"
                    onClick={() => setBanTarget(report.targetId)}
                  >
                    Ban user
                  </Button>
                )}
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ShieldCheck}
            title="All clear"
            detail="There are no pending reports to review."
          />
        )}
      </ResourceState>

      <ConfirmDialog
        open={banTarget != null}
        title="Ban this user?"
        message="They will immediately lose access to Localite."
        confirmLabel="Ban user"
        danger
        busy={action.busy}
        onCancel={() => setBanTarget(null)}
        onConfirm={handleBan}
      />
    </Page>
  );
}
