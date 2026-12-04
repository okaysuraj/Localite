import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState, RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import { useMediaSource } from './MediaImage';
import { discardRecording } from '../services/media';
import { Action, ui } from './ui/Screen';
export function AudioAttachment({ uri }) {
  const player = useAudioPlayer(useMediaSource(uri));
  const status = useAudioPlayerStatus(player);
  return <View><Action secondary title={status.playing ? 'Pause voice note' : 'Play voice note'} onPress={async () => {
    try { if (status.playing) player.pause(); else { if (status.didJustFinish) await player.seekTo(0); player.play(); } }
    catch { Alert.alert('Playback unavailable', 'Could not play this recording. Try again.'); }
  }} /><Text style={ui.caption}>{Math.round(status.currentTime || 0)} / {Math.round(status.duration || 0)} sec</Text></View>;
}
export function VoiceRecorder({ onSend, onCancel, busy }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder);
  const [ready, setReady] = useState(false);
  const [uri, setUri] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const permission = await requestRecordingPermissionsAsync();
        if (!permission.granted) throw new Error('Allow microphone access to record a voice note.');
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        if (active) { recorder.record({ forDuration: 120 }); setReady(true); }
      } catch (failure) { if (active) setError(failure.message); }
    })();
    return () => { active = false; if (recorder.isRecording) void recorder.stop(); void setAudioModeAsync({ allowsRecording: false }); };
  }, [recorder]);
  const discard = async () => {
    try { if (recorder.isRecording) await recorder.stop(); await discardRecording(recorder.uri); }
    finally { onCancel(); }
  };
  const stop = async () => {
    try { await recorder.stop(); setUri(recorder.uri); await setAudioModeAsync({ allowsRecording: false }); }
    catch (failure) { setError(failure.message); }
  };
  useEffect(() => { if (ready && !state.isRecording && state.durationMillis >= 119000 && recorder.uri) setUri(recorder.uri); }, [ready, state.isRecording, state.durationMillis, recorder]);
  return <View style={{ padding: 14, gap: 8 }}>
    <Text style={ui.muted}>{error || (uri ? 'Your recording is ready.' : ready ? `Recording · ${Math.round(state.durationMillis / 1000)} sec` : 'Preparing microphone…')}</Text>
    {uri ? <AudioAttachment uri={uri} /> : ready && !error ? <Action title="Stop recording" onPress={stop} /> : null}
    {uri ? <Action title="Send voice note" busy={busy} onPress={() => onSend({ uri, fileName: 'voice-note.m4a', mimeType: 'audio/mp4' })} /> : null}
    <Action secondary title="Discard recording" disabled={busy} onPress={() => { void discard().catch(() => {}); }} />
  </View>;
}
