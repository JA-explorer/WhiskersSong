import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GuitarAudioEngine } from './audio/guitarEngine';
import {
  CatLimb,
  FILM_DURATION,
  getActiveChapter,
  GUITAR_STRINGS,
  STORY_AUDIO_CUES,
  STORY_CHAPTERS,
  StoryAudioCue,
} from './animation/timeline';
import {
  createInitialSceneEffects,
  getStringScreenY,
  renderAnimationFrame,
  SceneEffects,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  stepSceneEffects,
  triggerVisualStringPluck,
} from './animation/sceneRenderer';

type StageMode = 'film' | 'pluck';

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.min(FILM_DURATION, sec));
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<GuitarAudioEngine | null>(null);
  const effectsRef = useRef<SceneEffects>(createInitialSceneEffects());

  // Playback mutable refs for smooth 60fps animation loop without React re-render overhead
  const timeRef = useRef<number>(0.65);
  const playingRef = useRef<boolean>(false);
  const modeRef = useRef<StageMode>('film');
  const firedCuesRef = useRef<Set<string>>(new Set());
  const hoveredStringRef = useRef<number>(-1);
  const cursorRef = useRef<{ x: number; y: number }>({ x: STAGE_WIDTH / 2, y: STAGE_HEIGHT / 2 });
  const isPointerDownRef = useRef<boolean>(false);
  const lastStrummedStringRef = useRef<number>(-1);

  // Export MediaRecorder refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const exportingRef = useRef<boolean>(false);

  // UI state
  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [mode, setMode] = useState<StageMode>('film');
  const [muted, setMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const getAudioEngine = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new GuitarAudioEngine();
    }
    return audioRef.current;
  }, []);

  // Strict 1-string = 1-pitch cue executor: every pluck plays ONLY GUITAR_STRINGS[stringIndex].frequency!
  const executeCue = useCallback(
    (cue: StoryAudioCue, nowFilmTime: number) => {
      const engine = getAudioEngine();
      const effects = effectsRef.current;

      if (cue.type === 'pluck' && cue.stringIndex !== undefined) {
        const spec = GUITAR_STRINGS[cue.stringIndex];
        if (!spec) return;

        const strY = getStringScreenY(spec.index, nowFilmTime, false);
        const limb: CatLimb = cue.limb ?? 'fr';
        const hitX =
          limb === 'fl' || limb === 'fr'
            ? 650 + (spec.index - 2.5) * 14
            : limb === 'bl' || limb === 'br'
            ? 595 + (spec.index - 2.5) * 14
            : 655;

        engine.pluck({
          frequency: spec.frequency,
          velocity: cue.velocity ?? 0.82,
          duration: cue.heavy ? 3.4 : 2.6,
          brightness: cue.brightness ?? (spec.isBass ? 0.62 : 0.74),
          pan: (spec.index - 2.5) * 0.14,
          heavy: Boolean(cue.heavy),
        });

        triggerVisualStringPluck(
          effects,
          spec.index,
          hitX,
          strY,
          cue.velocity ?? 0.85,
          Boolean(cue.heavy),
          cue.noteLabel ?? spec.symbol,
          nowFilmTime,
          limb
        );
      } else if (cue.type === 'puff') {
        engine.playBlanketPuff(cue.velocity ?? 0.5);
      } else if (cue.type === 'chirp') {
        engine.playKittenChirp(cue.chirpStyle ?? 'happy');
      }
    },
    [getAudioEngine]
  );

  const seekTo = useCallback(
    (targetTime: number, shouldPlay?: boolean) => {
      const clamped = Math.max(0, Math.min(FILM_DURATION, targetTime));
      timeRef.current = clamped;
      setCurrentTime(clamped);
      setHasEnded(clamped >= FILM_DURATION);

      const nextFired = new Set<string>();
      for (const cue of STORY_AUDIO_CUES) {
        if (cue.time < clamped) {
          nextFired.add(cue.id);
        }
      }
      firedCuesRef.current = nextFired;
      effectsRef.current.notes = [];
      effectsRef.current.rings = [];

      if (shouldPlay !== undefined) {
        if (shouldPlay) {
          getAudioEngine().ensureInitialized();
          setHasStarted(true);
        }
        playingRef.current = shouldPlay;
        setIsPlaying(shouldPlay);
      }
    },
    [getAudioEngine]
  );

  const startFromBeginning = useCallback(() => {
    modeRef.current = 'film';
    setMode('film');
    setHasStarted(true);
    setHasEnded(false);
    effectsRef.current = createInitialSceneEffects();
    firedCuesRef.current = new Set();
    timeRef.current = 0;
    setCurrentTime(0);
    getAudioEngine().ensureInitialized();
    playingRef.current = true;
    setIsPlaying(true);
  }, [getAudioEngine]);

  const togglePlayPause = useCallback(() => {
    if (modeRef.current !== 'film') {
      modeRef.current = 'film';
      setMode('film');
    }
    if (!hasStarted || hasEnded || timeRef.current >= FILM_DURATION - 0.05) {
      startFromBeginning();
      return;
    }
    getAudioEngine().ensureInitialized();
    const next = !playingRef.current;
    playingRef.current = next;
    setIsPlaying(next);
  }, [getAudioEngine, hasEnded, hasStarted, startFromBeginning]);

  const toggleMute = useCallback(() => {
    const engine = getAudioEngine();
    const next = !muted;
    engine.setMuted(next);
    setMuted(next);
  }, [getAudioEngine, muted]);

  const switchMode = useCallback(
    (nextMode: StageMode) => {
      if (exportingRef.current) return;
      modeRef.current = nextMode;
      setMode(nextMode);
      if (nextMode === 'pluck') {
        getAudioEngine().ensureInitialized();
        playingRef.current = false;
        setIsPlaying(false);
        setHasStarted(true);
      }
    },
    [getAudioEngine]
  );

  const cancelExport = useCallback(() => {
    exportingRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];
    setIsExporting(false);
    setExportProgress(0);
    setExportNotice('Export cancelled.');
  }, []);

  const startVideoExport = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setExportNotice('Video export is not supported in this browser.');
      return;
    }
    if (exportingRef.current) {
      cancelExport();
      return;
    }

    const engine = getAudioEngine();
    engine.ensureInitialized();

    const videoStream = canvas.captureStream(60);
    const audioStream = engine.getRecordingStream();
    const combined = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...audioStream.getAudioTracks(),
    ]);

    const preferredTypes = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';

    try {
      const recorder = new MediaRecorder(
        combined,
        mimeType ? { mimeType, videoBitsPerSecond: 5_500_000 } : { videoBitsPerSecond: 5_500_000 }
      );
      recordedChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'strings-and-whiskers.webm';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        exportingRef.current = false;
        setIsExporting(false);
        setExportProgress(100);
        setExportNotice('Downloaded strings-and-whiskers.webm');
      };

      mediaRecorderRef.current = recorder;
      exportingRef.current = true;
      setIsExporting(true);
      setExportProgress(0);
      setExportNotice(null);

      modeRef.current = 'film';
      setMode('film');
      setHasStarted(true);
      setHasEnded(false);
      effectsRef.current = createInitialSceneEffects();
      firedCuesRef.current = new Set();
      timeRef.current = 0;
      setCurrentTime(0);
      playingRef.current = true;
      setIsPlaying(true);

      recorder.start(250);
    } catch {
      exportingRef.current = false;
      setIsExporting(false);
      setExportNotice('Could not start video recording in this browser.');
    }
  }, [cancelExport, getAudioEngine]);

  const toggleFullscreen = useCallback(() => {
    const el = stageContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Strict 1-string = 1-pitch interactive string plucking!
  const pluckInteractiveString = useCallback(
    (stringIdx: number, canvasX: number) => {
      const spec = GUITAR_STRINGS[stringIdx];
      if (!spec) return;
      const engine = getAudioEngine();
      const strY = getStringScreenY(spec.index, timeRef.current, true);

      engine.pluck({
        frequency: spec.frequency,
        velocity: spec.isBass ? 1.05 : 0.88,
        duration: spec.isBass ? 3.2 : 2.6,
        brightness: spec.isBass ? 0.62 : 0.76,
        pan: (canvasX / STAGE_WIDTH) * 1.1 - 0.55,
        heavy: spec.isBass,
      });

      // Pick a realistic cat leg based on string height & left/right click position
      const limb: CatLimb =
        spec.index <= 2
          ? canvasX >= STAGE_WIDTH * 0.5
            ? 'fr'
            : 'fl'
          : canvasX >= STAGE_WIDTH * 0.5
          ? 'br'
          : 'bl';

      triggerVisualStringPluck(
        effectsRef.current,
        spec.index,
        canvasX,
        strY,
        spec.isBass ? 1.15 : 0.95,
        spec.isBass,
        spec.symbol,
        timeRef.current,
        limb
      );
    },
    [getAudioEngine]
  );

  // Keyboard shortcuts (Space = Play/Pause, Keys 1-6 = pluck the 6 fixed-pitch strings in Encore mode)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (
        modeRef.current === 'pluck' &&
        ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].includes(e.code)
      ) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        pluckInteractiveString(idx, 540 + idx * 45);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pluckInteractiveString, togglePlayPause]);

  // Main 60fps animation & cue-sync loop
  useEffect(() => {
    let rafId = 0;
    let lastTimestamp = performance.now();
    let uiSyncAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      if (modeRef.current === 'pluck') {
        timeRef.current += dt;
      } else if (playingRef.current) {
        const prevTime = timeRef.current;
        const nextTime = Math.min(FILM_DURATION, prevTime + dt);
        timeRef.current = nextTime;

        for (const cue of STORY_AUDIO_CUES) {
          if (cue.time >= prevTime && cue.time <= nextTime && !firedCuesRef.current.has(cue.id)) {
            firedCuesRef.current.add(cue.id);
            executeCue(cue, nextTime);
          }
        }

        if (nextTime >= FILM_DURATION) {
          playingRef.current = false;
          setIsPlaying(false);
          setHasEnded(true);
          setCurrentTime(FILM_DURATION);

          if (exportingRef.current && mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
        }
      }

      stepSceneEffects(effectsRef.current, dt);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderAnimationFrame(ctx, timeRef.current, effectsRef.current, {
            interactiveMode: modeRef.current === 'pluck',
            hoveredStringIndex: hoveredStringRef.current,
            cursorX: cursorRef.current.x,
            cursorY: cursorRef.current.y,
          });
        }
      }

      uiSyncAccum += dt;
      if (uiSyncAccum >= 0.08) {
        uiSyncAccum = 0;
        if (modeRef.current === 'film') {
          setCurrentTime(timeRef.current);
          if (exportingRef.current) {
            setExportProgress(Math.min(99, Math.round((timeRef.current / FILM_DURATION) * 100)));
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [executeCue]);

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * STAGE_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * STAGE_HEIGHT;
    return { x, y };
  };

  const findNearestString = (y: number) => {
    let closest = -1;
    let minDist = 36;
    for (let i = 0; i < GUITAR_STRINGS.length; i++) {
      const sy = getStringScreenY(i, timeRef.current, true);
      const d = Math.abs(y - sy);
      if (d < minDist) {
        minDist = d;
        closest = i;
      }
    }
    return closest;
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);
    cursorRef.current = { x, y };
    if (modeRef.current !== 'pluck') {
      hoveredStringRef.current = -1;
      return;
    }
    const idx = findNearestString(y);
    hoveredStringRef.current = idx;
    if (isPointerDownRef.current && idx !== -1 && idx !== lastStrummedStringRef.current) {
      lastStrummedStringRef.current = idx;
      pluckInteractiveString(idx, x);
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modeRef.current !== 'pluck') return;
    isPointerDownRef.current = true;
    const { x, y } = getCanvasCoords(e);
    cursorRef.current = { x, y };
    const idx = findNearestString(y);
    if (idx !== -1) {
      lastStrummedStringRef.current = idx;
      pluckInteractiveString(idx, x);
    }
  };

  const handleCanvasPointerUp = () => {
    isPointerDownRef.current = false;
    lastStrummedStringRef.current = -1;
  };

  const activeChapter = getActiveChapter(currentTime);

  return (
    <div className="min-h-screen bg-[#0B0A09] text-[#F5F2EC] flex flex-col">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="w-full border-b border-[#24201C] bg-[#0B0A09]/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#screening"
            className="font-display text-lg font-medium tracking-tight text-[#F5F2EC] whitespace-nowrap shrink-0"
          >
            Strings &amp; Whiskers
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#B8AFA3]">
            <a
              href="#screening"
              onClick={() => switchMode('film')}
              className="hover:text-[#F5F2EC] transition-colors whitespace-nowrap shrink-0"
            >
              Screening
            </a>
            <a
              href="#chapters"
              className="hover:text-[#F5F2EC] transition-colors whitespace-nowrap shrink-0"
            >
              Story Beats
            </a>
            <a
              href="#screening"
              onClick={(e) => {
                e.preventDefault();
                switchMode('pluck');
              }}
              className="hover:text-[#F5F2EC] transition-colors whitespace-nowrap shrink-0"
            >
              Pluck Strings
            </a>
            <a
              href="#notes"
              className="hover:text-[#F5F2EC] transition-colors whitespace-nowrap shrink-0"
            >
              Director Notes
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={startVideoExport}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] ${
                isExporting
                  ? 'bg-[#2A2520] text-[#F5F2EC] hover:bg-[#3A332C]'
                  : 'bg-[#F2B705] text-[#0B0A09] hover:bg-[#F7C736]'
              }`}
            >
              {isExporting ? (
                <>
                  <X className="w-3.5 h-3.5" />
                  Cancel Export ({exportProgress}%)
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  Export Video
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Screening Room */}
      <main id="screening" className="flex-1 w-full max-w-[1200px] mx-auto px-6 py-8 md:py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs text-[#A39A8E] mb-2">
              Animated Short Film <span aria-hidden="true" className="mx-1.5">·</span> 0:43 <span aria-hidden="true" className="mx-1.5">·</span> Open Acoustic Tuning (C3 · D4 · E4 · G4 · A4 · C5)
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-[#F5F2EC] [text-wrap:balance]">
              Strings &amp; Whiskers
            </h1>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#161412] border border-[#26221E] rounded-lg self-start md:self-auto">
            <button
              type="button"
              onClick={() => switchMode('film')}
              disabled={isExporting}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'film'
                  ? 'bg-[#2A2520] text-[#F5F2EC]'
                  : 'text-[#A39A8E] hover:text-[#F5F2EC]'
              }`}
            >
              Watch Film
            </button>
            <button
              type="button"
              onClick={() => switchMode('pluck')}
              disabled={isExporting}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'pluck'
                  ? 'bg-[#2A2520] text-[#F5F2EC]'
                  : 'text-[#A39A8E] hover:text-[#F5F2EC]'
              }`}
            >
              Pluck Strings
            </button>
          </div>
        </div>

        {(isExporting || exportNotice) && (
          <div className="mb-4 px-4 py-2.5 rounded-lg bg-[#161412] border border-[#26221E] flex items-center justify-between gap-4 text-xs text-[#D6CEC2]">
            {isExporting ? (
              <>
                <span>
                  Recording 60fps animation and acoustic soundtrack from start to finish…
                </span>
                <span className="font-mono tabular-nums text-[#F2B705] shrink-0">
                  {exportProgress}%
                </span>
              </>
            ) : (
              <>
                <span>{exportNotice}</span>
                <button
                  type="button"
                  onClick={() => setExportNotice(null)}
                  className="text-[#A39A8E] hover:text-[#F5F2EC] transition-colors whitespace-nowrap shrink-0"
                >
                  Dismiss
                </button>
              </>
            )}
          </div>
        )}

        {/* Primary Focal Anchor: 16:9 Cinema Stage */}
        <div
          ref={stageContainerRef}
          className="relative w-full rounded-2xl overflow-hidden bg-[#12100E] border border-[#26221E] shadow-2xl"
        >
          <div className="relative w-full aspect-video select-none">
            <canvas
              ref={canvasRef}
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              onPointerMove={handleCanvasPointerMove}
              onPointerDown={handleCanvasPointerDown}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={handleCanvasPointerUp}
              onClick={() => {
                if (mode === 'film' && hasStarted && !hasEnded && !isExporting) {
                  togglePlayPause();
                }
              }}
              className="w-full h-full block cursor-pointer"
            />

            {mode === 'film' && !hasStarted && (
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09]/85 via-[#0B0A09]/35 to-transparent flex flex-col items-center justify-end pb-12 px-6 text-center">
                <p className="text-sm md:text-base text-[#E5DDD2] max-w-lg mb-6 leading-relaxed">
                  A tiny fluffy kitten tumbles down a soft blanket hill onto giant guitar strings and discovers its very own melody.
                </p>
                <button
                  type="button"
                  onClick={startFromBeginning}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#F2B705] text-[#0B0A09] font-semibold text-sm hover:bg-[#F7C736] transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F2EC]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Play Short Film
                </button>
              </div>
            )}

            {mode === 'film' && hasEnded && !isExporting && (
              <div className="absolute inset-0 bg-[#0B0A09]/75 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center">
                <p className="text-xs text-[#C7BEB2] mb-2">Fin</p>
                <h2 className="font-display text-3xl md:text-4xl text-[#F5F2EC] mb-3">
                  Strings &amp; Whiskers
                </h2>
                <p className="text-sm text-[#CFC7BC] max-w-md mb-7">
                  Play the film again, download a copy as a video file, or pluck the six fixed-pitch strings yourself.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={startFromBeginning}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F2B705] text-[#0B0A09] text-sm font-semibold hover:bg-[#F7C736] transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Replay Film
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('pluck')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#24201C] text-[#F5F2EC] border border-[#38322B] text-sm font-medium hover:bg-[#2F2A25] transition-colors whitespace-nowrap shrink-0"
                  >
                    Pluck Strings
                  </button>
                  <button
                    type="button"
                    onClick={startVideoExport}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1A1715] text-[#E5DDD2] border border-[#2F2A25] text-sm font-medium hover:bg-[#24201C] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    Download Video
                  </button>
                </div>
              </div>
            )}

            {mode === 'film' && hasStarted && !hasEnded && showCaptions && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent pt-12 pb-5 px-6 flex justify-center">
                <p className="text-sm md:text-[15px] text-[#F7F3EC] text-center max-w-2xl leading-snug drop-shadow-sm">
                  {activeChapter.caption}
                </p>
              </div>
            )}

            {mode === 'pluck' && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent pt-10 pb-4 px-6 flex items-center justify-between text-xs text-[#E5DDD2]">
                <span>Each string plays one true open note — click, drag, or press keys 1 to 6 as the kitten reaches for it.</span>
                <span className="font-mono text-[#F2B705] hidden sm:inline">C5 · A4 · G4 · E4 · D4 · C3</span>
              </div>
            )}
          </div>

          {mode === 'film' && (
            <div className="bg-[#12100E] border-t border-[#24201C] px-4 md:px-5 py-3 flex flex-col gap-2.5">
              <div className="relative flex items-center h-4">
                <div className="absolute inset-x-0 h-1 bg-[#2A2520] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#F2B705] transition-[width] duration-75"
                    style={{ width: `${(currentTime / FILM_DURATION) * 100}%` }}
                  />
                </div>
                {STORY_CHAPTERS.slice(1).map((ch) => (
                  <div
                    key={ch.id}
                    aria-hidden="true"
                    className="absolute top-1/2 -translate-y-1/2 w-[2px] h-2.5 bg-[#0B0A09] pointer-events-none"
                    style={{ left: `${(ch.startTime / FILM_DURATION) * 100}%` }}
                  />
                ))}
                <input
                  type="range"
                  aria-label="Film timeline"
                  min={0}
                  max={FILM_DURATION}
                  step={0.05}
                  value={currentTime}
                  disabled={isExporting}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="cinema-scrubber relative z-10 w-full h-4"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    disabled={isExporting}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="w-9 h-9 rounded-lg bg-[#1F1C19] hover:bg-[#2C2723] text-[#F5F2EC] flex items-center justify-center transition-colors disabled:opacity-50"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                  </button>

                  <button
                    type="button"
                    onClick={startFromBeginning}
                    disabled={isExporting}
                    aria-label="Restart film"
                    className="w-9 h-9 rounded-lg hover:bg-[#1F1C19] text-[#B8AFA3] hover:text-[#F5F2EC] flex items-center justify-center transition-colors disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                    className="w-9 h-9 rounded-lg hover:bg-[#1F1C19] text-[#B8AFA3] hover:text-[#F5F2EC] flex items-center justify-center transition-colors"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  <span className="ml-1 text-xs font-mono tabular-nums text-[#B8AFA3] whitespace-nowrap shrink-0">
                    {formatTime(currentTime)} / {formatTime(FILM_DURATION)}
                  </span>

                  <span className="hidden sm:inline text-xs text-[#7D7469] mx-1" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden sm:inline text-xs text-[#D6CEC2] truncate max-w-[220px]">
                    {activeChapter.number}. {activeChapter.title}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowCaptions((prev) => !prev)}
                    aria-label={showCaptions ? 'Hide captions' : 'Show captions'}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      showCaptions
                        ? 'bg-[#26221D] text-[#F5F2EC]'
                        : 'text-[#9B9286] hover:text-[#F5F2EC] hover:bg-[#1F1C19]'
                    }`}
                  >
                    <Subtitles className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Captions</span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                    className="w-9 h-9 rounded-lg hover:bg-[#1F1C19] text-[#B8AFA3] hover:text-[#F5F2EC] flex items-center justify-center transition-colors"
                  >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Story Beats Chapter Navigation */}
        <section id="chapters" className="mt-12 pt-8 border-t border-[#221F1B]">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-6">
            <h2 className="font-display text-2xl font-medium text-[#F5F2EC]">
              Story Beats
            </h2>
            <p className="text-xs text-[#9B9286]">
              Select any scene to jump directly to that moment
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {STORY_CHAPTERS.map((ch) => {
              const isActive = mode === 'film' && activeChapter.id === ch.id && hasStarted;
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={isExporting}
                  onClick={() => {
                    modeRef.current = 'film';
                    setMode('film');
                    seekTo(ch.startTime, true);
                  }}
                  className={`text-left p-4 rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] disabled:opacity-50 ${
                    isActive
                      ? 'bg-[#1B1815] border-[#F2B705]/60'
                      : 'bg-[#12100E] border-[#24201C] hover:border-[#3A332B] hover:bg-[#161411]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#9B9286] mb-2">
                    <span className={isActive ? 'text-[#F2B705]' : ''}>{ch.number}.</span>
                    <span>{formatTime(ch.startTime)}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#F5F2EC] mb-1.5 leading-snug">
                    {ch.title}
                  </h3>
                  <p className="text-xs text-[#A39A8E] leading-relaxed">
                    {ch.caption}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quiet Editorial Director Notes */}
        <section id="notes" className="mt-14 pt-8 border-t border-[#221F1B] grid grid-cols-1 md:grid-cols-3 gap-8 pb-8">
          <div>
            <h2 className="font-display text-xl font-medium text-[#F5F2EC] mb-2">
              One String, One Pitch
            </h2>
            <p className="text-sm text-[#A39A8E] leading-relaxed">
              Every string is locked to its own open pitch—hanging on one string rings strictly G4, landing on two plays G4 and E4, slipping booms the single C3 bass string, and all six strings form the finale song.
            </p>
          </div>
          <div>
            <h2 className="font-display text-xl font-medium text-[#F5F2EC] mb-2">
              Articulated Feline Motion
            </h2>
            <p className="text-sm text-[#A39A8E] leading-relaxed">
              Animated with a curved tabby spine and four two-joint cat legs so each front or hind paw physically reaches out and plucks the exact string that rings.
            </p>
          </div>
          <div>
            <h2 className="font-display text-xl font-medium text-[#F5F2EC] mb-2">
              Save the Animation
            </h2>
            <p className="text-sm text-[#A39A8E] leading-relaxed">
              Use Export Video in the top bar at any time to record the complete 60fps animated short together with its stereo acoustic guitar soundtrack to a WebM video file.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
