import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { submitReport } from '../../services/api';
import { useAction } from '../../hooks/useResource';
import { Button, Card, ErrorBanner, Field, Page, TextArea } from '../../components/UI';

export default function ReportPage({ targetType = 'USER' }) {
  const { id } = useParams();
  const targetId = Number(id);
  const navigate = useNavigate();
  const action = useAction();
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      action.setError('Describe the reason for your report.');
      return;
    }
    const res = await action.run(() =>
      submitReport({
        targetType,
        targetId,
        reason: reason.trim(),
        details: details.trim(),
      }),
    );
    if (res.ok) setSent(true);
  };

  return (
    <Page
      maxWidth="max-w-lg"
      eyebrow="MODERATION"
      title={targetType === 'EVENT' ? 'Report gathering' : 'Report member'}
      subtitle="Reports are reviewed by Localite administrators."
    >
      {action.error && <ErrorBanner message={action.error} />}
      {sent ? (
        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-fg">Report submitted</h2>
          <p className="text-sm text-fg-muted">
            Thank you for helping keep Localite safe. You can track your reports in the Safety center.
          </p>
          <Button variant="secondary" onClick={() => navigate('/settings/safety')}>
            Open safety center
          </Button>
        </Card>
      ) : (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field
              label="Reason"
              placeholder="e.g. Harassment, spam, unsafe behavior"
              maxLength={120}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <TextArea
              label="Details (optional)"
              rows={4}
              maxLength={1000}
              placeholder="Provide any context that helps us review this."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
            <Button type="submit" variant="danger" className="w-full" busy={action.busy}>
              Submit report
            </Button>
          </form>
        </Card>
      )}
    </Page>
  );
}
