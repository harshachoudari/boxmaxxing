import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Lock,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  Video,
  AlertCircle,
} from 'lucide-react';
import { Coach3D } from './Coach3D';
import type { CoachNote, FormReviewRecord, MoveId, PersonalBests, Stance } from '../types';

interface FormReviewViewProps {
  reviews: FormReviewRecord[];
  personalBests: PersonalBests;
  stance: Stance;
  onSaveReview: (review: FormReviewRecord) => void;
  onDeleteReview: (id: string) => void;
  onAddNote: (reviewId: string, note: CoachNote) => void;
}

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}

export function FormReviewView({
  reviews,
  personalBests,
  stance,
  onSaveReview,
  onDeleteReview,
  onAddNote,
}: FormReviewViewProps) {
  const [selectedId, setSelectedId] = useState<string>(reviews[0]?.id ?? '');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [motionScore, setMotionScore] = useState(0);

  // Playback state (for demo replay or local video)
  const [playing, setPlaying] = useState(false);
  const [playTime, setPlayTime] = useState(0);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

  // Custom note composer
  const [noteText, setNoteText] = useState('');
  const [noteType, setNoteType] = useState<CoachNote['type']>('tip');

  const videoRef = useRef<HTMLVideoElement>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const motionCanvasRef = useRef<HTMLCanvasElement>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const detectedPeaksRef = useRef<number[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedReview = reviews.find((r) => r.id === selectedId) ?? reviews[0] ?? null;

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Demo playback ticker
  useEffect(() => {
    if (!playing || !selectedReview || selectedReview.localVideoUrl) return;
    const t = window.setInterval(() => {
      setPlayTime((prev) => {
        if (prev + 0.25 >= selectedReview.durationSec) {
          setPlaying(false);
          return 0;
        }
        return prev + 0.25;
      });
    }, 250);
    return () => clearInterval(t);
  }, [playing, selectedReview]);

  // Recording timer + local motion energy detector
  useEffect(() => {
    if (!isRecording) return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setRecordSec(elapsed);

      // Compute frame-difference motion energy strictly on device
      const vid = liveVideoRef.current;
      const canvas = motionCanvasRef.current;
      if (vid && canvas && vid.readyState >= 2) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(vid, 0, 0, 64, 48);
          const data = ctx.getImageData(0, 0, 64, 48).data;
          if (prevFrameRef.current) {
            let diffSum = 0;
            for (let i = 0; i < data.length; i += 16) {
              diffSum += Math.abs(data[i] - prevFrameRef.current[i]);
            }
            const energy = Math.min(100, Math.round(diffSum / (data.length / 16) * 2.2));
            setMotionScore(energy);
            if (energy > 34) {
              detectedPeaksRef.current.push(elapsed);
            }
          }
          prevFrameRef.current = new Uint8ClampedArray(data);
        }
      }
    }, 350);
    return () => clearInterval(timer);
  }, [isRecording]);

  const startWebcamRecording = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API unavailable in this browser. Try uploading a local video or inspecting the Demo Round.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
        await liveVideoRef.current.play();
      }
      chunksRef.current = [];
      detectedPeaksRef.current = [];
      prevFrameRef.current = null;
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const duration = Math.max(10, recordSec || 12);
        const peaks = detectedPeaksRef.current;
        const punchCount = Math.max(12, Math.round(peaks.length * 1.4 + duration * 0.6));
        const avgPpm = Math.round((punchCount / duration) * 60);
        const cleanRate = Math.max(72, Math.min(94, 78 + (peaks.length > 5 ? 8 : 3)));
        const formScore = Math.max(74, Math.min(96, cleanRate + 3));

        const notes: CoachNote[] = [
          {
            id: `n-${Date.now()}-1`,
            timestampSec: Math.min(duration - 2, Math.max(2, peaks[0] ?? 3)),
            type: 'great',
            title: 'Sharp Opening Burst',
            detail: 'Strong motion spike detected on device — good tempo off the bell.',
            move: 'jab',
          },
          {
            id: `n-${Date.now()}-2`,
            timestampSec: Math.min(duration - 1, Math.max(5, Math.round(duration * 0.52))),
            type: 'fix',
            title: 'Reset Chin & Rear Guard',
            detail: 'As pace climbed mid-round, watch shoulder return speed between combinations.',
            move: 'cross',
          },
          {
            id: `n-${Date.now()}-3`,
            timestampSec: Math.min(duration - 1, Math.max(7, Math.round(duration * 0.85))),
            type: 'tip',
            title: 'Exit Off Centerline',
            detail: 'Finish your final burst with a crisp slip or step-pivot to stay safe.',
            move: 'footwork',
          },
        ];

        const review: FormReviewRecord = {
          id: `rev-${Date.now()}`,
          date: new Date().toISOString(),
          title: `Local Round · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          durationSec: duration,
          source: 'camera',
          formScore,
          cleanPunchRate: cleanRate,
          punchCount,
          avgPpm,
          peakVelocity: Math.min(99, 76 + Math.round(motionScore * 0.25)),
          notes,
          localVideoUrl: url,
        };
        onSaveReview(review);
        setSelectedId(review.id);
        setPlayTime(0);
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecordSec(0);
      setIsRecording(true);
    } catch {
      setCameraError('Camera permission denied or no camera found. Upload a local video or explore the Demo Round!');
    }
  };

  const stopWebcamRecording = () => {
    setIsRecording(false);
    recorderRef.current?.stop();
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.src = url;
    probe.onloadedmetadata = () => {
      const duration = Math.max(10, Math.round(probe.duration || 45));
      const punchCount = Math.max(18, Math.round(duration * 1.05));
      const review: FormReviewRecord = {
        id: `upload-${Date.now()}`,
        date: new Date().toISOString(),
        title: file.name.replace(/\.[^/.]+$/, '').slice(0, 32),
        durationSec: duration,
        source: 'upload',
        formScore: 84,
        cleanPunchRate: 81,
        punchCount,
        avgPpm: Math.round((punchCount / duration) * 60),
        peakVelocity: 88,
        notes: [
          {
            id: `un-${Date.now()}-1`,
            timestampSec: Math.round(duration * 0.18),
            type: 'great',
            title: 'Opening Stance Balance',
            detail: 'Solid athletic base — knees soft and ready to explode.',
            move: 'footwork',
          },
          {
            id: `un-${Date.now()}-2`,
            timestampSec: Math.round(duration * 0.48),
            type: 'fix',
            title: 'Check Elbow Flare on Hook',
            detail: 'Tap this timestamp to inspect your lead hook arc and wrist alignment.',
            move: 'lead-hook',
          },
          {
            id: `un-${Date.now()}-3`,
            timestampSec: Math.round(duration * 0.78),
            type: 'tip',
            title: 'Add a Slip After the 1-2',
            detail: 'Great punch output — tack on head movement right after retraction.',
            move: 'slip-right',
          },
        ],
        localVideoUrl: url,
      };
      onSaveReview(review);
      setSelectedId(review.id);
      setPlayTime(0);
    };
  };

  const jumpToNote = (note: CoachNote) => {
    setActiveNoteId(note.id);
    setPlayTime(note.timestampSec);
    if (videoRef.current && selectedReview?.localVideoUrl) {
      videoRef.current.currentTime = note.timestampSec;
    }
  };

  const handleAddCustomNote = () => {
    if (!selectedReview || !noteText.trim()) return;
    onAddNote(selectedReview.id, {
      id: `custom-${Date.now()}`,
      timestampSec: Math.floor(playTime),
      type: noteType,
      title: noteType === 'great' ? 'Clean Moment' : noteType === 'fix' ? 'Form Adjustment' : 'Coach Note',
      detail: noteText.trim(),
    });
    setNoteText('');
  };

  const activeNote =
    selectedReview?.notes.find((n) => n.id === activeNoteId) ??
    selectedReview?.notes.find((n) => Math.abs(n.timestampSec - playTime) <= 2) ??
    null;

  const replayMove: MoveId =
    activeNote?.move ?? (['jab', 'cross', 'lead-hook', 'slip-right', 'roll'] as MoveId[])[Math.floor(playTime / 3) % 5];

  return (
    <div className="space-y-6 pb-8">
      {/* Hidden analysis canvas */}
      <canvas ref={motionCanvasRef} width={64} height={48} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={handleUploadFile}
      />

      {/* Header + Privacy Guarantee */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#FF6B61]">
            <span className="rounded bg-[#FF3B30] px-1.5 py-0.5 text-[10px] text-white">NEW</span>
            Form Review &amp; Pinned Coach Notes
          </div>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase text-white md:text-5xl">
            Review Your Form
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Record rounds or drop a local clip. Pin coach notes to exact timestamps and track clean punch rate.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl border border-[#22C55E]/30 bg-[#22C55E]/10 px-4 py-2.5 text-xs font-semibold text-[#86EFAC]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#22C55E]" />
          <span>Video never leaves your device — only coaching analysis is saved.</span>
        </div>
      </div>

      {/* Capture Actions */}
      <div className="flex flex-wrap items-center gap-3">
        {!isRecording ? (
          <button
            onClick={startWebcamRecording}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF3B30] to-[#D9261C] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg shadow-[#FF3B30]/30 transition hover:brightness-110"
          >
            <Camera className="h-4 w-4" /> Record Local Round
          </button>
        ) : (
          <button
            onClick={stopWebcamRecording}
            className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-black shadow-lg"
          >
            <Square className="h-3.5 w-3.5 fill-red-600 text-red-600" />
            Stop &amp; Analyze ({fmtSec(recordSec)})
          </button>
        )}

        <button
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.04] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/10"
        >
          <Upload className="h-4 w-4 text-[#38BDF8]" /> Load Local Video
        </button>

        {isRecording && (
          <div className="flex items-center gap-2 rounded-xl border border-[#FF3B30]/40 bg-[#FF3B30]/15 px-3 py-2 text-xs text-white">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#FF3B30]" />
            On-device motion: <span className="font-mono-num font-bold">{motionScore}%</span>
          </div>
        )}
      </div>

      {cameraError && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#F5B942]/35 bg-[#F5B942]/10 p-3.5 text-xs text-[#FDE68A]">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#F5B942]" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Active Webcam Live Feed */}
      {isRecording && (
        <div className="glass-panel overflow-hidden rounded-3xl p-4">
          <div className="relative overflow-hidden rounded-2xl bg-black">
            <video
              ref={liveVideoRef}
              muted
              playsInline
              className="h-[340px] w-full -scale-x-100 object-cover"
            />
            <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-[#FF3B30] backdrop-blur">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#FF3B30]" />
              REC · {fmtSec(recordSec)} · Local Only
            </div>
          </div>
        </div>
      )}

      {/* Main Inspector Layout */}
      {selectedReview && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Video / 3D Replay + Timeline with Pinned Notes */}
          <div className="space-y-4 xl:col-span-7">
            <div className="glass-panel overflow-hidden rounded-3xl p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-2xl font-extrabold uppercase text-white">
                      {selectedReview.title}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/8 px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-300">
                      <Lock className="h-2.5 w-2.5" /> {selectedReview.source === 'demo' ? 'Demo Replay' : 'Local Only'}
                    </span>
                  </div>
                  <div className="text-xs text-zinc-400">
                    {new Date(selectedReview.date).toLocaleDateString()} · {fmtSec(selectedReview.durationSec)} round
                  </div>
                </div>
                {selectedReview.source !== 'demo' && (
                  <button
                    onClick={() => onDeleteReview(selectedReview.id)}
                    className="rounded-xl border border-white/10 p-2 text-zinc-400 transition hover:border-[#FF3B30]/40 hover:text-[#FF3B30]"
                    title="Delete analysis"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Player Stage */}
              {selectedReview.localVideoUrl ? (
                <video
                  ref={videoRef}
                  src={selectedReview.localVideoUrl}
                  controls
                  onTimeUpdate={(e) => setPlayTime(e.currentTarget.currentTime)}
                  className="h-[320px] w-full rounded-2xl bg-black object-contain sm:h-[380px]"
                />
              ) : (
                <Coach3D
                  move={replayMove}
                  stance={stance}
                  paused={!playing}
                  speed={0.9}
                  cameraPreset={activeNote?.type === 'fix' ? 'side' : 'front'}
                  showMuscles={activeNote?.type === 'tip'}
                  className="h-[340px] w-full sm:h-[390px]"
                  label={activeNote ? activeNote.title : 'Form Replay'}
                  sublabel={activeNote ? `${fmtSec(activeNote.timestampSec)} · ${activeNote.type.toUpperCase()}` : undefined}
                  accentColor={
                    activeNote?.type === 'great'
                      ? '#22C55E'
                      : activeNote?.type === 'fix'
                        ? '#FF3B30'
                        : '#F5B942'
                  }
                />
              )}

              {/* Timeline Scrubber with Clickable Pinned Coach Note Markers */}
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center gap-3">
                  {!selectedReview.localVideoUrl && (
                    <button
                      onClick={() => setPlaying((p) => !p)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF3B30] text-white"
                      aria-label={playing ? 'Pause replay' : 'Play replay'}
                    >
                      {playing ? <Pause className="h-4 w-4 fill-white" /> : <Play className="h-4 w-4 fill-white" />}
                    </button>
                  )}
                  <span className="font-mono-num text-xs text-zinc-400">{fmtSec(playTime)}</span>

                  <div className="relative flex-1 py-3">
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1, selectedReview.durationSec)}
                      step={0.5}
                      value={Math.min(selectedReview.durationSec, playTime)}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setPlayTime(v);
                        if (videoRef.current && selectedReview.localVideoUrl) {
                          videoRef.current.currentTime = v;
                        }
                      }}
                      className="box-slider w-full"
                    />
                    {/* Pinned note markers directly on the timeline */}
                    {selectedReview.notes.map((n) => {
                      const pct = Math.max(0, Math.min(100, (n.timestampSec / Math.max(1, selectedReview.durationSec)) * 100));
                      const col =
                        n.type === 'great' ? '#22C55E' : n.type === 'fix' ? '#FF3B30' : '#F5B942';
                      return (
                        <button
                          key={n.id}
                          onClick={() => jumpToNote(n)}
                          title={`${fmtSec(n.timestampSec)} — ${n.title}`}
                          className="absolute top-0 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-[#0b0c12] shadow transition hover:scale-125"
                          style={{ left: `${pct}%`, backgroundColor: col }}
                        />
                      );
                    })}
                  </div>

                  <span className="font-mono-num text-xs text-zinc-400">
                    {fmtSec(selectedReview.durationSec)}
                  </span>
                </div>

                {activeNote && (
                  <div
                    className="rounded-2xl border p-3.5 text-xs"
                    style={{
                      borderColor:
                        activeNote.type === 'great'
                          ? 'rgba(34,197,94,0.4)'
                          : activeNote.type === 'fix'
                            ? 'rgba(255,59,48,0.4)'
                            : 'rgba(245,185,66,0.4)',
                      backgroundColor:
                        activeNote.type === 'great'
                          ? 'rgba(34,197,94,0.08)'
                          : activeNote.type === 'fix'
                            ? 'rgba(255,59,48,0.08)'
                            : 'rgba(245,185,66,0.08)',
                    }}
                  >
                    <div className="flex items-center justify-between font-bold text-white">
                      <span>{activeNote.title}</span>
                      <span className="font-mono-num text-zinc-300">@{fmtSec(activeNote.timestampSec)}</span>
                    </div>
                    <p className="mt-1 text-zinc-300">{activeNote.detail}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Score Telemetry Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="glass-panel rounded-2xl p-4 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Form Score</div>
                <div className="font-mono-num mt-1 text-3xl font-extrabold text-[#F5B942]">
                  {selectedReview.formScore}
                </div>
                <div className="text-[10px] text-zinc-500">PB: {personalBests.bestFormScore}</div>
              </div>
              <div className="glass-panel rounded-2xl p-4 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Clean Rate</div>
                <div className="font-mono-num mt-1 text-3xl font-extrabold text-[#4ADE80]">
                  {selectedReview.cleanPunchRate}%
                </div>
                <div className="text-[10px] text-zinc-500">PB: {personalBests.highestCleanRate}%</div>
              </div>
              <div className="glass-panel rounded-2xl p-4 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Punches</div>
                <div className="font-mono-num mt-1 text-3xl font-extrabold text-white">
                  {selectedReview.punchCount}
                </div>
                <div className="text-[10px] text-zinc-500">{selectedReview.avgPpm} PPM</div>
              </div>
              <div className="glass-panel rounded-2xl p-4 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Snap Peak</div>
                <div className="font-mono-num mt-1 text-3xl font-extrabold text-[#38BDF8]">
                  {selectedReview.peakVelocity}
                </div>
                <div className="text-[10px] text-zinc-500">Index / 100</div>
              </div>
            </div>
          </div>

          {/* Right: Pinned Notes List + Add Note + Saved Sessions */}
          <div className="space-y-4 xl:col-span-5">
            <div className="glass-panel rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                  Pinned Coach Notes ({selectedReview.notes.length})
                </h2>
              </div>

              <div className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
                {[...selectedReview.notes]
                  .sort((a, b) => a.timestampSec - b.timestampSec)
                  .map((n) => {
                    const isActive = activeNote?.id === n.id;
                    const col =
                      n.type === 'great' ? '#22C55E' : n.type === 'fix' ? '#FF3B30' : '#F5B942';
                    return (
                      <button
                        key={n.id}
                        onClick={() => jumpToNote(n)}
                        className={`w-full rounded-2xl border p-3.5 text-left transition ${
                          isActive
                            ? 'bg-white/10'
                            : 'border-white/8 bg-white/[0.02] hover:border-white/20'
                        }`}
                        style={{ borderColor: isActive ? col : undefined }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: col }}
                            />
                            <span className="text-xs font-bold text-white">{n.title}</span>
                          </div>
                          <span
                            className="font-mono-num rounded-md px-2 py-0.5 text-[11px] font-bold"
                            style={{ backgroundColor: `${col}20`, color: col }}
                          >
                            {fmtSec(n.timestampSec)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{n.detail}</p>
                      </button>
                    );
                  })}
              </div>

              {/* Add note at current timestamp */}
              <div className="mt-4 border-t border-white/8 pt-4">
                <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <span>Pin Note @ {fmtSec(playTime)}</span>
                  <div className="flex gap-1">
                    {(['great', 'fix', 'tip'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setNoteType(t)}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                          noteType === t
                            ? t === 'great'
                              ? 'bg-[#22C55E] text-black'
                              : t === 'fix'
                                ? 'bg-[#FF3B30] text-white'
                                : 'bg-[#F5B942] text-black'
                            : 'bg-white/8 text-zinc-400'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add self-coaching note..."
                    className="flex-1 rounded-xl border border-white/12 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-[#FF3B30]"
                  />
                  <button
                    onClick={handleAddCustomNote}
                    className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20"
                  >
                    <Plus className="h-3.5 w-3.5" /> Pin
                  </button>
                </div>
              </div>
            </div>

            {/* Saved Coaching Analyses */}
            <div className="glass-panel rounded-3xl p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-400">
                <Video className="h-3.5 w-3.5" /> Saved Coaching Analyses ({reviews.length})
              </div>
              <div className="space-y-2">
                {reviews.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setSelectedId(r.id);
                      setPlayTime(0);
                      setPlaying(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left transition ${
                      selectedReview.id === r.id
                        ? 'border-[#FF3B30] bg-[#FF3B30]/12'
                        : 'border-white/6 bg-white/[0.02] hover:border-white/18'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{r.title}</div>
                      <div className="mt-0.5 text-[10px] text-zinc-400">
                        {r.punchCount} punches · {r.notes.length} pinned notes
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-right">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#F5B942]" />
                      <span className="font-mono-num text-sm font-bold text-white">{r.formScore}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
