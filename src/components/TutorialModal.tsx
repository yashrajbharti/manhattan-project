import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import tutorialVideoUrl from '../../assets/demo.mp4';
import type { Dictionary } from '../utils/i18n';

interface TutorialModalProps {
  open: boolean;
  t: Dictionary;
  onClose: () => void;
}

const SPEEDS = [1, 1.25, 1.5, 2] as const;

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const TutorialModal: React.FC<TutorialModalProps> = ({ open, t, onClose }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const speed = SPEEDS[speedIndex];

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const revealControls = useCallback(
    (autoHide = true) => {
      setControlsVisible(true);
      clearHideTimer();
      if (autoHide && videoRef.current && !videoRef.current.paused) {
        hideTimerRef.current = window.setTimeout(() => {
          setControlsVisible(false);
        }, 2400);
      }
    },
    [clearHideTimer]
  );

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!open) {
      clearHideTimer();
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
      setPlaying(false);
      setCurrentTime(0);
      setBufferedEnd(0);
      setSpeedIndex(0);
      setControlsVisible(true);
      setIsScrubbing(false);
    } else {
      setControlsVisible(true);
    }
  }, [open, clearHideTimer]);

  useEffect(() => () => clearHideTimer(), [clearHideTimer]);

  // Track fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Sync playback rate
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, open]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      if (video.ended) video.currentTime = 0;
      void video.play().catch(() => {
        // Ignore autoplay rejection; user can press play again
      });
    } else {
      video.pause();
    }
  }, []);

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video || !Number.isFinite(video.duration)) return;
      const next = Math.max(0, Math.min(video.duration, video.currentTime + delta));
      video.currentTime = next;
      setCurrentTime(next);
      revealControls();
    },
    [revealControls]
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted || video.volume === 0) {
      video.muted = false;
      if (video.volume === 0) {
        video.volume = 0.8;
        setVolume(0.8);
      }
      setMuted(false);
    } else {
      video.muted = true;
      setMuted(true);
    }
    revealControls();
  }, [revealControls]);

  const handleVolumeChange = (nextVal: number) => {
    const video = videoRef.current;
    if (!video) return;
    const clamped = Math.max(0, Math.min(1, nextVal));
    video.volume = clamped;
    video.muted = clamped === 0;
    setVolume(clamped);
    setMuted(clamped === 0);
    revealControls();
  };

  const cycleSpeed = () => {
    setSpeedIndex((prev) => (prev + 1) % SPEEDS.length);
    revealControls();
  };

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (container.requestFullscreen) {
      void container.requestFullscreen();
    }
    revealControls();
  }, [revealControls]);

  // Scrub bar helpers (click + drag)
  const scrubFromClientX = useCallback((clientX: number) => {
    const track = trackRef.current;
    const video = videoRef.current;
    if (!track || !video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const next = ratio * video.duration;
    video.currentTime = next;
    setCurrentTime(next);
  }, []);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setIsScrubbing(true);
    clearHideTimer();
    scrubFromClientX(e.clientX);
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    scrubFromClientX(e.clientX);
  };

  const handleTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setIsScrubbing(false);
    revealControls();
  };

  // Keyboard shortcuts while modal is open
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(5);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, togglePlay, seekBy, toggleMute, toggleFullscreen]);

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;
  const showOverlayControls = controlsVisible || !playing || isScrubbing;

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogContent className="max-h-[92vh] overflow-hidden p-4 sm:max-w-4xl sm:p-5">
        <DialogHeader className="pr-8">
          <DialogTitle className="font-display text-lg">{t.actions.tutorialTitle}</DialogTitle>
          <DialogDescription>{t.actions.tutorialDesc}</DialogDescription>
        </DialogHeader>

        <div
          ref={containerRef}
          onMouseMove={() => revealControls(true)}
          onMouseLeave={() => {
            if (playing && !isScrubbing) setControlsVisible(false);
          }}
          className="group relative overflow-hidden rounded-xl border border-primary/20 bg-black shadow-lg ring-1 ring-white/5"
        >
          {open && (
            <video
              ref={videoRef}
              src={tutorialVideoUrl}
              autoPlay
              playsInline
              preload="metadata"
              data-testid="tutorial-video"
              onClick={togglePlay}
              onDoubleClick={toggleFullscreen}
              onLoadedMetadata={(e) => {
                setDuration(e.currentTarget.duration || 0);
                e.currentTarget.volume = volume;
                e.currentTarget.muted = muted;
                e.currentTarget.playbackRate = speed;
              }}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                setCurrentTime(v.currentTime);
                if (v.buffered.length > 0) {
                  setBufferedEnd(v.buffered.end(v.buffered.length - 1));
                }
              }}
              onProgress={(e) => {
                const v = e.currentTarget;
                if (v.buffered.length > 0) {
                  setBufferedEnd(v.buffered.end(v.buffered.length - 1));
                }
              }}
              onPlay={() => {
                setPlaying(true);
                revealControls(true);
              }}
              onPause={() => {
                setPlaying(false);
                clearHideTimer();
                setControlsVisible(true);
              }}
              onEnded={() => {
                setPlaying(false);
                clearHideTimer();
                setControlsVisible(true);
              }}
              className={`block w-full cursor-pointer bg-black object-contain ${
                isFullscreen ? 'h-screen max-h-none' : 'aspect-[1280/736] max-h-[72vh]'
              }`}
            />
          )}

          {/* Center play button when paused */}
          {!playing && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label="Play video"
              data-testid="tutorial-center-play"
              className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-primary/88 text-primary-foreground shadow-[0_12px_36px_-6px_color-mix(in_srgb,var(--primary)_70%,transparent),inset_0_1px_0_rgba(255,255,255,0.4)] backdrop-blur-md transition-transform duration-150 hover:scale-105 active:scale-95"
            >
              <Play className="ml-0.5 h-7 w-7 fill-current" aria-hidden="true" />
            </button>
          )}

          {/* Custom themed bottom control bar */}
          <div
            className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/72 to-transparent px-3 pt-12 pb-3 transition-opacity duration-200 sm:px-4 sm:pb-3.5 ${
              showOverlayControls ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            {/* Scrubbable progress bar */}
            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="Video progress"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
              onPointerDown={handleTrackPointerDown}
              onPointerMove={handleTrackPointerMove}
              onPointerUp={handleTrackPointerUp}
              onPointerCancel={handleTrackPointerUp}
              className="group/bar relative mb-2.5 flex h-4 cursor-pointer items-center touch-none"
            >
              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/20 transition-[height] duration-150 group-hover/bar:h-2">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-white/30"
                  style={{ width: `${bufferedPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-primary shadow-[0_0_12px_color-mix(in_srgb,var(--primary)_75%,transparent)]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span
                aria-hidden="true"
                style={{ left: `${progressPct}%` }}
                className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow-md transition-transform duration-150 ${
                  isScrubbing ? 'scale-115' : 'scale-90 group-hover/bar:scale-110'
                }`}
              />
            </div>

            {/* Control row */}
            <div className="flex items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-1 sm:gap-1.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause' : 'Play'}
                  data-testid="tutorial-play-toggle"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary/90 text-primary-foreground shadow-sm transition-colors hover:bg-primary"
                >
                  {playing ? (
                    <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(-10)}
                  aria-label="Back 10 seconds"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(10)}
                  aria-label="Forward 10 seconds"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <span className="ml-1 font-mono text-[11.5px] font-medium text-white/90 tabular-nums sm:text-xs">
                  {formatTime(currentTime)}
                  <span className="mx-1 text-white/45">/</span>
                  <span className="text-white/65">{formatTime(duration)}</span>
                </span>
              </div>

              <div className="flex items-center gap-1 sm:gap-2">
                {/* Volume control */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                  >
                    {muted || volume === 0 ? (
                      <VolumeX className="h-4 w-4 text-white/70" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    aria-label="Volume"
                    value={muted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    className="hidden h-1 w-16 cursor-pointer appearance-none rounded-full bg-white/25 accent-primary sm:block"
                  />
                </div>

                {/* Playback speed pill */}
                <button
                  type="button"
                  onClick={cycleSpeed}
                  aria-label={`Playback speed ${speed}x`}
                  data-testid="tutorial-speed-btn"
                  className="inline-flex h-7 min-w-[42px] items-center justify-center rounded-full border border-white/20 bg-white/10 px-2 font-mono text-[11px] font-semibold text-white/95 backdrop-blur-xs transition-colors hover:border-primary/60 hover:bg-primary/25"
                >
                  {speed}×
                </button>

                {/* Fullscreen */}
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
