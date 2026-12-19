import { formatDate } from '../../utils/format';
import { useState } from 'react';
import {
  addSafetyContact,
  getConnections,
  getReports,
  getSafetyAlerts,
  getSafetyContacts,
  removeSafetyContact,
  triggerPanic,
} from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import {
  Button,
  Card,
  ConfirmDialog,
  ErrorBanner,
  Page,
  ResourceState,
  SectionHeader,
} from '../../components/UI';

export default function SafetyCenterPage() {
  const action = useAction();
  const [confirmPanic, setConfirmPanic] = useState(false);
  const [notice, setNotice] = useState('');

  const resource = useResource(async () => {
    const [contacts, connections, alerts, reports] = await Promise.all([
      getSafetyContacts(),
      getConnections(),
      getSafetyAlerts(),
      getReports(),
    ]);
    return { contacts, connections, alerts, reports };
  });

  const changeContact = async (id, remove) => {
    setNotice('');
    const res = await action.run(() => (remove ? removeSafetyContact(id) : addSafetyContact(id)));
    if (res.ok) await resource.reload();
  };

  const sendAlert = async () => {
    setNotice('');
    const res = await action.run(async () => {
      let coords = null;
      if (navigator.geolocation) {
        coords = await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve(pos.coords),
            () => resolve(null),
            { timeout: 6000 },
          );
        });
      }
      return triggerPanic(coords?.latitude ?? null, coords?.longitude ?? null);
    });
    setConfirmPanic(false);
    if (res.ok) {
      setNotice(res.value?.message || 'Safety alert recorded.');
      await resource.reload();
    }
  };

  const contacts = resource.data?.contacts || [];
  const availableConnections = (resource.data?.connections || []).filter(
    (person) => !contacts.some((c) => c.id === person.id),
  );

  return (
    <Page maxWidth="max-w-3xl" eyebrow="SAFETY" title="Safety center">
      <Card className="space-y-1.5">
        <h2 className="text-base font-semibold text-fg">Reach your trusted connections</h2>
        <p className="text-sm text-fg-muted">
          Choose up to five accepted connections. Alerts are saved in Localite and notifications are queued for those members.
        </p>
        <p className="text-sm text-fg-muted">
          Delivery depends on their device and notification preferences. Localite does not call emergency services.
        </p>
      </Card>

      {action.error && <ErrorBanner message={action.error} />}
      {notice && (
        <div className="rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          {notice}
        </div>
      )}

      <ResourceState resource={resource}>
        <SectionHeader title="Your safety contacts" />
        {contacts.length ? (
          <div className="space-y-2.5">
            {contacts.map((person) => (
              <Card key={person.id} className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-fg">{person.username}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  busy={action.busy}
                  onClick={() => changeContact(person.id, true)}
                >
                  Remove
                </Button>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <p className="text-sm text-fg-muted">
              No contacts selected. Accept a connection request in Messages to add someone.
            </p>
          </Card>
        )}

        {availableConnections.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {availableConnections.map((person) => (
              <Button
                key={person.id}
                variant="secondary"
                size="sm"
                busy={action.busy}
                onClick={() => changeContact(person.id, false)}
              >
                Add {person.username}
              </Button>
            ))}
          </div>
        )}

        <Button
          variant="danger"
          disabled={!contacts.length || action.busy}
          onClick={() => setConfirmPanic(true)}
        >
          Send safety alert
        </Button>

        <SectionHeader title="Safety alerts" />
        {resource.data?.alerts?.length ? (
          <div className="space-y-2.5">
            {resource.data.alerts.map((alert) => (
              <Card key={alert.id} className="space-y-1">
                <p className="text-sm font-semibold text-fg">
                  {alert.user?.username || 'Account'} ·{' '}
                  {alert.status === 'DISPATCHED' ? 'Legacy alert record' : 'Recorded'}
                </p>
                <p className="text-xs text-fg-muted">{formatDate(alert.createdAt)}</p>
                <p className="font-mono text-xs text-fg-faint">
                  {alert.latitude != null && alert.longitude != null
                    ? `${Number(alert.latitude).toFixed(5)}, ${Number(alert.longitude).toFixed(5)}`
                    : 'Location unavailable'}
                </p>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-sm text-fg-muted">No safety alerts have been shared with you.</p>
        )}

        <SectionHeader title="Your reports" />
        {resource.data?.reports?.length ? (
          <div className="space-y-2.5">
            {resource.data.reports.map((report) => (
              <Card key={report.id} className="space-y-1">
                <p className="text-sm font-semibold text-fg">{report.reason}</p>
                {report.details && <p className="text-sm text-fg-muted">{report.details}</p>}
                <p className="text-xs text-fg-faint">
                  {report.status} · {formatDate(report.reportedAt)}
                </p>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-sm text-fg-muted">No reports submitted.</p>
        )}
      </ResourceState>

      <ConfirmDialog
        open={confirmPanic}
        title="Send a safety alert?"
        message="Your selected contacts will receive a Localite notification. This does not call emergency services."
        confirmLabel="Send alert"
        danger
        busy={action.busy}
        onCancel={() => setConfirmPanic(false)}
        onConfirm={sendAlert}
      />
    </Page>
  );
}
