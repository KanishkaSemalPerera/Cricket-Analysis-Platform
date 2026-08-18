import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import toast from 'react-hot-toast';
import api from '../api/axios';

const RECORDER_MIME_CANDIDATES = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

function pickRecorderMimeType() {
  if (typeof MediaRecorder === 'undefined') return null;
  return RECORDER_MIME_CANDIDATES.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

export default function VideoFeed({ matchId, initialUrl }) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const deviceStreamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  const [mode, setMode] = useState('url'); // 'url' | 'device'
  const [url, setUrl] = useState(initialUrl || '');
  const [draftUrl, setDraftUrl] = useState(initialUrl || '');
  const [status, setStatus] = useState(initialUrl ? 'connected' : 'idle'); // idle | testing | connected | error
  const [muted, setMuted] = useState(true);

  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [recordingState, setRecordingState] = useState('idle'); // idle | recording | saving | saved

  const startRecording = (stream) => {
    const mimeType = pickRecorderMimeType();
    if (mimeType === null) return; // MediaRecorder unsupported in this browser
    try {
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.start(1000); // 1s chunks so a crash doesn't lose the whole recording
      recorderRef.current = recorder;
      setRecordingState('recording');
    } catch (err) {
      console.warn('[recording] could not start MediaRecorder:', err);
    }
  };

  const stopAndUploadRecording = () =>
    new Promise((resolve) => {
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === 'inactive') return resolve();

      recorder.onstop = async () => {
        setRecordingState('saving');
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'video/webm' });
        chunksRef.current = [];
        recorderRef.current = null;

        if (blob.size === 0 || !matchId) {
          setRecordingState('idle');
          return resolve();
        }

        try {
          const fd = new FormData();
          fd.append('recording', blob, `match-${matchId}.webm`);
          await api.post(`/api/matches/${matchId}/recording`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
          setRecordingState('saved');
          toast.success('Match recording saved');
        } catch (err) {
          setRecordingState('idle');
          toast.error('Failed to save the recording');
        }
        resolve();
      };
      recorder.stop();
    });

  const stopDeviceStream = async ({ save = false } = {}) => {
    if (save && recordingState === 'recording') await stopAndUploadRecording();
    deviceStreamRef.current?.getTracks().forEach((t) => t.stop());
    deviceStreamRef.current = null;
  };

  const attachUrl = (src) => {
    const video = videoRef.current;
    if (!video || !src) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (src.endsWith('.m3u8') && Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (evt, data) => {
        if (data.fatal) {
          setStatus('error');
          toast.error('Stream error — check the feed URL');
        }
      });
      hls.on(Hls.Events.MANIFEST_PARSED, () => setStatus('connected'));
      hlsRef.current = hls;
    } else {
      video.src = src;
      video.onerror = () => setStatus('error');
      video.oncanplay = () => setStatus('connected');
    }
  };

  useEffect(() => {
    if (mode === 'url' && url) attachUrl(url);
    return () => hlsRef.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, mode]);

  // Release the camera/capture device on unmount and save whatever was
  // recorded — this is what actually fires when the match completes, since
  // LiveAnalysis swaps to a "completed" screen and unmounts this component
  // at that exact moment (also covers the analyst just navigating away).
  useEffect(() => () => stopDeviceStream({ save: true }), []);

  const testConnection = async () => {
    if (!draftUrl.trim()) return toast.error('Enter a stream URL first');
    setStatus('testing');
    setUrl(draftUrl.trim());
    if (matchId) {
      try {
        await api.patch(`/api/matches/${matchId}/video-feed`, { videoFeedUrl: draftUrl.trim() });
      } catch (err) {
        // non-fatal — feed still attempts to load locally
      }
    }
  };

  const connectDevice = async (deviceId) => {
    setStatus('testing');
    await stopDeviceStream({ save: false });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: deviceId ? { deviceId: { exact: deviceId } } : true,
        audio: false,
      });
      deviceStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setStatus('connected');
      startRecording(stream);

      // labels are only populated after permission is granted — refresh the list now
      const all = await navigator.mediaDevices.enumerateDevices();
      const cams = all.filter((d) => d.kind === 'videoinput');
      setDevices(cams);
      const activeId = stream.getVideoTracks()[0]?.getSettings().deviceId;
      if (activeId) setSelectedDeviceId(activeId);
    } catch (err) {
      setStatus('error');
      toast.error(err.name === 'NotAllowedError' ? 'Camera permission denied' : 'Could not open that device');
    }
  };

  const switchMode = async (next) => {
    if (next === mode) return;
    if (mode === 'device') await stopDeviceStream({ save: true });
    if (mode === 'url' && videoRef.current) videoRef.current.src = '';
    setMode(next);
    setStatus('idle');
  };

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="label mb-0">Live Feed</p>
        <span
          className={`chip text-[10px] ${
            status === 'connected' ? 'text-success border-success/30 bg-success/10' :
            status === 'error' ? 'text-danger border-danger/30 bg-danger/10' :
            status === 'testing' ? 'text-accent-alt border-accent-alt/30 bg-accent-alt/10' :
            'text-text-muted border-border bg-surface2'
          }`}
        >
          {status === 'connected' ? '● live' : status === 'error' ? 'no signal' : status === 'testing' ? 'connecting…' : 'not connected'}
        </span>
      </div>

      <div className="flex gap-1 mb-3 bg-surface2 rounded-lg p-1 w-fit">
        <button
          onClick={() => switchMode('url')}
          className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${mode === 'url' ? 'bg-accent text-bg' : 'text-text-muted'}`}
        >
          Stream URL
        </button>
        <button
          onClick={() => switchMode('device')}
          className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${mode === 'device' ? 'bg-accent text-bg' : 'text-text-muted'}`}
        >
          Camera / Capture Card
        </button>
      </div>

      <div className="aspect-video bg-black rounded-lg overflow-hidden border border-border relative mb-3">
        {status === 'connected' || status === 'testing' ? (
          <video ref={videoRef} className="w-full h-full object-contain" autoPlay muted={muted} playsInline controls={mode === 'url'} />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-6">
            <div className="w-12 h-12 rounded-full border border-border flex items-center justify-center mb-3">
              <span className="text-text-muted text-lg">▶</span>
            </div>
            <p className="text-sm text-text-muted">No feed connected</p>
            <p className="text-xs text-text-muted mt-1">
              {mode === 'url'
                ? 'Paste a capture card / IP camera HLS (.m3u8) or MP4 URL below and test the connection.'
                : 'A USB capture card usually shows up as a webcam to Windows — connect it below directly, no streaming software needed.'}
            </p>
          </div>
        )}
        {mode === 'device' && recordingState === 'recording' && (
          <span className="absolute top-2 left-2 flex items-center gap-1.5 bg-black/70 backdrop-blur-sm rounded-full px-2.5 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-danger animate-pulseDot" />
            <span className="text-[10px] font-bold text-danger uppercase tracking-wide">REC</span>
          </span>
        )}
      </div>

      {mode === 'url' ? (
        <>
          <div className="flex gap-2">
            <input
              className="input font-mono text-xs"
              placeholder="https://…/stream.m3u8"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
            />
            <button onClick={testConnection} className="btn-secondary text-xs px-3 shrink-0">
              Test
            </button>
          </div>
          <p className="text-[10px] text-text-muted mt-2">
            No card handy? Try a public test stream to confirm playback works:{' '}
            <button
              type="button"
              className="underline hover:text-accent"
              onClick={() => setDraftUrl('https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8')}
            >
              fill sample HLS URL
            </button>
          </p>
        </>
      ) : (
        <div className="space-y-2">
          {devices.length > 0 && (
            <select
              className="input text-xs"
              value={selectedDeviceId}
              onChange={(e) => {
                setSelectedDeviceId(e.target.value);
                connectDevice(e.target.value);
              }}
            >
              {devices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>
              ))}
            </select>
          )}
          <div className="flex gap-2">
            <button onClick={() => connectDevice(selectedDeviceId)} className="btn-secondary text-xs px-3 flex-1">
              {status === 'connected' ? 'Reconnect' : 'Connect Camera / Capture Card'}
            </button>
            {status === 'connected' && (
              <button
                onClick={async () => {
                  await stopDeviceStream({ save: true });
                  setStatus('idle');
                }}
                className="btn-danger text-xs px-3"
              >
                Disconnect
              </button>
            )}
          </div>
          <p className="text-[10px] text-text-muted">
            {recordingState === 'recording' && 'Recording in the background — it saves automatically when you disconnect or the match ends.'}
            {recordingState === 'saving' && 'Saving recording to the server…'}
            {recordingState === 'saved' && 'Recording saved. Find it on the Match Summary page once the match ends.'}
          </p>
        </div>
      )}

      {status === 'connected' && mode === 'url' && (
        <button onClick={() => setMuted((m) => !m)} className="mt-2 text-xs text-text-muted hover:text-accent">
          {muted ? 'Unmute' : 'Mute'}
        </button>
      )}
    </div>
  );
}
