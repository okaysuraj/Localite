import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Camera, CheckCircle } from '@phosphor-icons/react';
import { checkInAttendee, getEventById } from '../../services/api';
import { useAction, useResource } from '../../hooks/useResource';
import { Button, Card, ErrorBanner, Field, Page } from '../../components/UI';

export default function ScannerPage() {
  const { eventId: rawId, id } = useParams();
  const eventId = Number(rawId || id);
  const action = useAction();
  const event = useResource(() => getEventById(eventId), [eventId]);
  const [ticketId, setTicketId] = useState('');
  const [success, setSuccess] = useState('');
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  };

  useEffect(() => () => stopCamera(), []);

  const performCheckIn = async (code) => {
    const trimmed = String(code || '').trim();
    if (!trimmed) {
      action.setError('Enter or scan a ticket ID.');
      return;
    }
    setSuccess('');
    const res = await action.run(() => checkInAttendee(eventId, trimmed));
    if (res.ok) {
      setSuccess(res.value?.message || `Checked in ${trimmed}.`);
      setTicketId('');
    }
  };

  const startCamera = async () => {
    action.setError('');
    if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) {
      action.setError('Live camera QR scanning is not supported in this browser. Enter the ticket ID below.');
      return;
    }
    try {
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setScanning(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const tick = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes.length > 0 && codes[0].rawValue) {
            stopCamera();
            setTicketId(codes[0].rawValue);
            await performCheckIn(codes[0].rawValue);
            return;
          }
        } catch {
          // Keep scanning
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      stopCamera();
      action.setError('Allow camera access to scan QR entry passes.');
    }
  };

  return (
    <Page
      maxWidth="max-w-lg"
      eyebrow={event.data?.title || 'CHECK-IN'}
      title="Check in attendees"
      subtitle="Scan an entry pass QR code or enter the ticket ID."
    >
      {action.error && <ErrorBanner message={action.error} />}
      {success && (
        <div className="flex items-center gap-2 rounded-2xl border border-accent/25 bg-accent-subtle px-4 py-3 text-sm text-accent">
          <CheckCircle size={18} weight="fill" />
          <span>{success}</span>
        </div>
      )}

      <Card className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void performCheckIn(ticketId);
          }}
          className="space-y-3"
        >
          <Field
            label="Ticket ID"
            placeholder="Paste or type ticket ID"
            value={ticketId}
            onChange={(e) => setTicketId(e.target.value)}
            disabled={action.busy}
          />
          <Button type="submit" className="w-full" busy={action.busy}>
            Verify & check in
          </Button>
        </form>
      </Card>

      <Card className="space-y-3">
        {scanning ? (
          <>
            <video ref={videoRef} playsInline muted className="w-full rounded-2xl bg-fg" />
            <Button variant="secondary" className="w-full" onClick={stopCamera}>
              Stop camera
            </Button>
          </>
        ) : (
          <Button variant="secondary" className="w-full" onClick={startCamera}>
            <Camera size={18} /> Scan with camera
          </Button>
        )}
      </Card>
    </Page>
  );
}
