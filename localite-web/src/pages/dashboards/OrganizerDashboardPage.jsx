import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { getMyEvents, getUserAnalytics } from '../../services/api';
import { useResource } from '../../hooks/useResource';
import {
  Badge,
  Button,
  Card,
  EventCard,
  Page,
  ResourceState,
  SectionHeader,
} from '../../components/UI';

export default function OrganizerDashboardPage() {
  const navigate = useNavigate();
  const resource = useResource(async () => {
    const [analytics, hosted] = await Promise.all([getUserAnalytics(), getMyEvents('hosted')]);
    return { analytics, hosted };
  });

  const analytics = resource.data?.analytics;
  const chartData = analytics?.performanceData || [];
  const recentEvents = analytics?.recentEvents || [];

  return (
    <Page
      maxWidth="max-w-5xl"
      eyebrow="ORGANIZER"
      title="Organizer dashboard"
      subtitle="Live attendance metrics and ratings across the gatherings you host."
      actions={
        <Button onClick={() => navigate('/events/create')}>Create event</Button>
      }
    >
      <ResourceState resource={resource}>
        {analytics && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Hosted', analytics.totalEventsHosted ?? 0],
                ['Total attendees', analytics.totalAttendees ?? 0],
                ['Upcoming', analytics.upcomingEventsCount ?? 0],
                ['Avg rating', Number(analytics.averageRating || 0).toFixed(1)],
              ].map(([label, value]) => (
                <Card key={label} className="py-5 text-center">
                  <p className="text-3xl font-bold text-fg tabular-nums">{value}</p>
                  <p className="mt-1 text-xs font-medium text-fg-muted">{label}</p>
                </Card>
              ))}
            </div>

            <Card className="border-orange/30 bg-orange-subtle">
              <Badge tone="orange">Revenue unavailable</Badge>
              <p className="mt-2 text-sm text-fg-muted">
                Paid ticketing and payouts are not enabled yet. Localite does not collect payments or simulate revenue.
              </p>
            </Card>

            {chartData.length > 0 && (
              <Card>
                <h2 className="mb-4 text-base font-semibold text-fg">Attendees by month</h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DAE2DC" />
                      <XAxis dataKey="month" tick={{ fill: '#637168', fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fill: '#637168', fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="attendees" fill="#176B4B" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}

            {recentEvents.length > 0 && (
              <>
                <SectionHeader title="Past event performance" />
                <div className="overflow-hidden rounded-card border border-border bg-surface">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-bg-subtle text-xs font-semibold text-fg-muted uppercase">
                      <tr>
                        <th className="px-4 py-3">Event</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3 text-right">Attendees</th>
                        <th className="px-4 py-3 text-right">Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {recentEvents.map((row, idx) => (
                        <tr key={`${row.title}-${idx}`}>
                          <td className="px-4 py-3 font-medium text-fg">{row.title}</td>
                          <td className="px-4 py-3 text-fg-muted">{row.date}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{row.attendees}</td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {row.rating > 0 ? Number(row.rating).toFixed(1) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <SectionHeader
              title="Your hosted gatherings"
              actionLabel="See all"
              onAction={() => navigate('/my-events')}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {(resource.data?.hosted || []).map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onClick={() => navigate(`/events/${event.id}`)}
                />
              ))}
            </div>
          </>
        )}
      </ResourceState>
    </Page>
  );
}
