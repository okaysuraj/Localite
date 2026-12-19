import { useEffect, useRef, useState } from 'react';
import { Microphone, Play, Pause, Stop } from '@phosphor-icons/react';
import { fetchMediaObjectUrl, isProtectedMediaUrl, resolveMediaUrl } from '../services/media';

export function VoicePlayer({ src }) {
  const audioRef = useRef(null);
  const [url, setUrl] = useState('');
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let objectUrl = '';
    const controller = new AbortController();
    if (!src) return undefined;
    if (!isProtectedMediaUrl(src)) {
      const next = resolveMediaUrl(src);
      queueMicrotask(() => {
        if (!controller.signal.aborted) {
          setError('');
          setUrl(next);
        }
      });
      return () => controller.abort();
    }
    fetchMediaObjectUrl(src, controller.signal)
      .then((next) => {
        objectUrl = next;
        setError('');
        setUrl(next);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError('Voice note unavailable');
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  const toggle = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      try {
        await el.play();
        setPlaying(true);
      } catch {
        setError('Playback failed');
      }
    }
  };

  if (error) return <span className="text-xs text-error">{error}</span>;
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-accent-subtle px-3 py-1.5">
      <button
        type="button"
        onClick={toggle}
        disabled={!url}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-white disabled:opacity-50"
      >
        {playing ? <Pause size={14} weight="fill" /> : <Play size={14} weight="fill" />}
      </button>
      <span className="text-xs font-medium text-fg">Voice note</span>
      <audio
        ref={audioRef}
        src={url || undefined}
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
      />
    </div>
  );
}

export function VoiceRecorderButton({ onRecorded, onError, disabled }) {
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, []);

  const toggle = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError?.('Voice recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = recorder.mimeType || 'audio/webm';
        const ext = type.includes('mp4') ? 'm4a' : 'webm';
        const blob = new Blob(chunksRef.current, { type });
        if (blob.size > 0) {
          onRecorded?.(new File([blob], `voice-note.${ext}`, { type }));
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      onError?.('Allow microphone access to send a voice note.');
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled}
      title={recording ? 'Stop recording' : 'Record voice note'}
      aria-label={recording ? 'Stop recording voice note' : 'Record voice note'}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition disabled:opacity-50 ${
        recording
          ? 'border-error bg-error-subtle text-error animate-pulse'
          : 'border-border bg-surface text-fg-muted hover:text-accent hover:border-accent/40'
      }`}
    >
      {recording ? <Stop size={18} weight="fill" /> : <Microphone size={18} />}
    </button>
  );
}
