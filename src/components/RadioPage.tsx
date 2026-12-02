import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue } from 'motion/react';
import { Pause, Play, SkipBack, Volume1, Volume2, VolumeX } from 'lucide-react';
import { Language, ThemeMode } from '../types';
import { RADIO_TAPES, RadioTape } from '../data/radio';

interface RadioPageProps {
  language: Language;
  theme: ThemeMode;
}

/** Public name of each tape: TM 01, TM 02, TM 03 */
const tapeCode = (index: number) => `TM ${String(index + 1).padStart(2, '0')}`;

/** Screw positions (% of the face), shared by the heads (front) and posts (mid-depth) */
const SCREWS = [
  { left: '5%', top: '7.5%' },
  { left: '95%', top: '7.5%' },
  { left: '5%', top: '92.5%' },
  { left: '95%', top: '92.5%' },
  { left: '50%', top: '86%' },
];

/** A clear acrylic cassette built from layered CSS 3D planes (back → front) */
const Cassette: React.FC<{ tape: RadioTape; index: number; spinning?: boolean }> = ({ tape, index, spinning }) => (
  <div className={`cassette ${spinning ? 'is-spinning' : ''}`} style={{ '--label': tape.label } as React.CSSProperties}>
    <div className="cassette__face cassette__back" />
    <div className="cassette__face cassette__rear" />

    {/* Mechanism, mid-depth: tape packs, reels, rollers, screw posts */}
    <div className="cassette__face cassette__mech">
      <span className="cassette__pack cassette__pack--l" />
      <span className="cassette__pack cassette__pack--r" />
      <span className="cassette__reel cassette__reel--l" />
      <span className="cassette__reel cassette__reel--r" />
      <span className="cassette__roller" style={{ left: '38%' }} />
      <span className="cassette__roller" style={{ left: '62%' }} />
      {SCREWS.map((pos, i) => <span key={i} className="cassette__post" style={pos} />)}
    </div>

    {/* Window well rim between the mechanism and the front */}
    <div className="cassette__face cassette__well" />

    {/* Paper label with a hole for the window */}
    <div className="cassette__face cassette__label">
      <div className="cassette__label-top">
        <span>Azambuja</span>
        <span>Side A</span>
      </div>
      <div className="cassette__label-bottom">
        <span>{String(index + 1).padStart(2, '0')}</span>
        <span>C-60</span>
      </div>
    </div>

    {/* Acrylic front */}
    <div className="cassette__face cassette__front">
      <span className="cassette__glass" />
      {SCREWS.slice(0, 4).map((pos, i) => <span key={i} className="cassette__screw" style={pos} />)}
      <div className="cassette__bridge">
        <span /><span />
      </div>
    </div>

    {/* Edges */}
    <div className="cassette__face cassette__top" />
    <div className="cassette__face cassette__bottom" />
    <div className="cassette__face cassette__left" />
    <div className="cassette__face cassette__right" />
  </div>
);

/** Spring that makes a poke wobble and settle back */
const POKE_SPRING = { type: 'spring', stiffness: 240, damping: 11, mass: 1 } as const;

/**
 * Floating tape.
 * - mode "hover": tilts toward the mouse while it is over the tape (choosing screen)
 * - mode "poke": ignores the mouse; a click pushes the tape in at that point, like a
 *   finger poke, and it wobbles back (deck screen)
 */
const FloatingTape: React.FC<{
  tape: RadioTape;
  index: number;
  state: 'idle' | 'picked' | 'dimmed';
  spinning?: boolean;
  mode?: 'hover' | 'poke';
}> = ({ tape, index, state, spinning, mode = 'hover' }) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const pokeX = useMotionValue(0);
  const pokeY = useMotionValue(0);
  const pokeZ = useMotionValue(0);

  const poke = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    // -0.5 … 0.5 from the centre; the pressed point is pushed away from the viewer
    const nx = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
    // rotateY(+) sends the right side back; rotateX(−) sends the bottom back
    animate(pokeY, 0, { ...POKE_SPRING, velocity: nx * 1100 });
    animate(pokeX, 0, { ...POKE_SPRING, velocity: -ny * 1100 });
    animate(pokeZ, 0, { ...POKE_SPRING, velocity: -420 });
  };

  return (
    <div
      className={`tape-float is-${state} is-${mode}`}
      style={{ '--delay': `${index * -1.3}s`, '--tx': tilt.x, '--ty': tilt.y } as React.CSSProperties}
      onPointerMove={mode === 'hover' ? (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
      } : undefined}
      onPointerLeave={mode === 'hover' ? () => setTilt({ x: 0, y: 0 }) : undefined}
      onPointerDown={mode === 'poke' ? poke : undefined}
    >
      <div className="tape-float__bob">
        <motion.div className="tape-float__poke" style={{ rotateX: pokeX, rotateY: pokeY, z: pokeZ }}>
          <div className="tape-float__tilt">
            <Cassette tape={tape} index={index} spinning={spinning} />
          </div>
        </motion.div>
      </div>
    </div>
  );
};

const formatTime = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

/** Starts quiet; the chosen level is kept while the visitor stays on the site */
const DEFAULT_VOLUME = 35;
let sessionVolume = DEFAULT_VOLUME;

/**
 * The deck: plays the track's 30s Spotify preview with a plain <audio> element, so
 * everything is ours — cover, title, restart, play/pause, seekable progress and volume.
 */
const TapeDeck: React.FC<{
  tape: RadioTape;
  index: number;
  isPt: boolean;
  onSwap: () => void;
}> = ({ tape, index, isPt, onSwap }) => {
  const t = (pt: string, en: string) => (isPt ? pt : en);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState({ current: 0, duration: 0 });
  const [volume, setVolume] = useState(sessionVolume);
  const lastVolumeRef = useRef(sessionVolume || DEFAULT_VOLUME);

  // Apply volume to the element (0–100 → 0–1)
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume / 100;
    sessionVolume = volume;
    if (volume > 0) lastVolumeRef.current = volume;
  }, [volume]);

  // Stop when leaving the deck or swapping tapes
  useEffect(() => {
    const audio = audioRef.current;
    setFailed(false);
    setIsPlaying(false);
    setTime({ current: 0, duration: 0 });
    return () => { audio?.pause(); };
  }, [tape.id]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.volume = volume / 100;
      audio.play().catch(() => setFailed(true));
    } else {
      audio.pause();
    }
  };

  const restart = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setTime((prev) => ({ ...prev, current: 0 }));
  };

  const seekFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio || !time.duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    audio.currentTime = ratio * time.duration;
    setTime((prev) => ({ ...prev, current: audio.currentTime }));
  };

  const seekByKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio || !time.duration) return;
    const step = e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0;
    if (!step) return;
    e.preventDefault();
    audio.currentTime = Math.max(0, Math.min(time.duration, audio.currentTime + step));
  };

  const pct = time.duration > 0 ? Math.min(100, (time.current / time.duration) * 100) : 0;
  const trackUrl = `https://open.spotify.com/track/${tape.id}`;

  return (
    <div className="radio-deck">
      {/* Decorative: clicking pokes the tape (no playback action) */}
      <div className="radio-deck__tape" aria-hidden="true">
        <FloatingTape tape={tape} index={index} state="idle" spinning={isPlaying} mode="poke" />
      </div>

      {/* Now playing */}
      <div className="radio-now">
        <div className="radio-now__cover">
          <img src={tape.cover} alt="" draggable={false} />
        </div>
        <div className="radio-now__meta">
          <span className="radio-now__title">{tape.title}</span>
          <span className="radio-now__artist">{tape.artist}</span>
        </div>
      </div>

      {/* Progress (click / drag or arrow keys to seek) */}
      <div className="radio-progress">
        <div
          className="radio-progress__bar"
          role="slider"
          tabIndex={0}
          aria-label={t('Posição na música', 'Track position')}
          aria-valuemin={0}
          aria-valuemax={Math.round(time.duration)}
          aria-valuenow={Math.round(time.current)}
          aria-valuetext={formatTime(time.current)}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); seekFromPointer(e); }}
          onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) seekFromPointer(e); }}
          onKeyDown={seekByKey}
        >
          <span className="radio-progress__fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="radio-progress__time">
          <span>{formatTime(time.current)}</span>
          <span>{time.duration ? formatTime(time.duration) : '0:30'}</span>
        </div>
      </div>

      {/* Transport */}
      <div className="radio-transport">
        <button type="button" className="radio-transport__skip" onClick={restart} aria-label={t('Voltar ao início', 'Back to start')}>
          <SkipBack className="w-5 h-5" fill="currentColor" />
        </button>
        <button
          type="button"
          className={`radio-deck__play ${isPlaying ? 'is-playing' : ''}`}
          onClick={togglePlay}
          aria-label={isPlaying ? t('Pausar', 'Pause') : t('Tocar', 'Play')}
        >
          {isPlaying ? <Pause className="w-5 h-5" fill="currentColor" /> : <Play className="w-5 h-5 translate-x-[1px]" fill="currentColor" />}
        </button>
        {/* Keeps the play button centred */}
        <span className="radio-transport__spacer" aria-hidden="true" />
      </div>

      {/* Volume */}
      <div className="radio-volume">
        <button
          type="button"
          className="radio-volume__mute"
          onClick={() => setVolume(volume > 0 ? 0 : lastVolumeRef.current)}
          aria-label={volume > 0 ? t('Silenciar', 'Mute') : t('Ativar som', 'Unmute')}
        >
          {volume === 0 ? <VolumeX className="w-4 h-4" /> : volume < 50 ? <Volume1 className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={volume}
          onChange={(e) => setVolume(Number(e.target.value))}
          aria-label="Volume"
          style={{ '--vol': `${volume}%` } as React.CSSProperties}
        />
      </div>

      {failed && (
        <p className="radio-deck__error">
          {t('Não foi possível tocar a prévia.', 'Couldn’t play the preview.')}{' '}
          <a href={trackUrl} target="_blank" rel="noopener noreferrer">{t('Ouvir no Spotify ↗', 'Listen on Spotify ↗')}</a>
        </p>
      )}

      <div className="radio-play__links">
        <button type="button" onClick={onSwap}>← {t('Trocar de fita', 'Swap tape')}</button>
        <a href={trackUrl} target="_blank" rel="noopener noreferrer">
          {t('Prévia de 30s · ouvir completa no Spotify ↗', '30s preview · full track on Spotify ↗')}
        </a>
      </div>

      <audio
        ref={audioRef}
        key={tape.id}
        src={tape.preview}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => { setIsPlaying(false); setTime((prev) => ({ ...prev, current: 0 })); if (audioRef.current) audioRef.current.currentTime = 0; }}
        onLoadedMetadata={(e) => {
          e.currentTarget.volume = volume / 100;
          setTime({ current: 0, duration: e.currentTarget.duration || 0 });
        }}
        onTimeUpdate={(e) => setTime({ current: e.currentTarget.currentTime, duration: e.currentTarget.duration || 0 })}
        onError={() => setFailed(true)}
      />
    </div>
  );
};

/** Rádio — pick one of three tapes, then listen to its Spotify preview */
export const RadioPage: React.FC<RadioPageProps> = ({ language }) => {
  const isPt = language === 'pt';
  const t = (pt: string, en: string) => (isPt ? pt : en);
  const [pendingId, setPendingId] = useState<string | null>(null); // tape awaiting confirmation
  const [chosenId, setChosenId] = useState<string | null>(null); // tape playing

  const pending = RADIO_TAPES.find((tape) => tape.id === pendingId) ?? null;
  const chosenIndex = RADIO_TAPES.findIndex((tape) => tape.id === chosenId);
  const chosen = chosenIndex >= 0 ? RADIO_TAPES[chosenIndex] : null;

  // Esc backs out of the confirmation without leaving the page
  useEffect(() => {
    if (!pendingId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setPendingId(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [pendingId]);

  return (
    <div className="radio-root">
      <header className="radio-head">
        <h1 className="sr-only">{t('Rádio', 'Radio')}</h1>
        {!chosen && <p className="radio-lead">{t('Escolha sua fita.', 'Choose your tape.')}</p>}
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {!chosen ? (
          <motion.section
            key="choose"
            className="radio-choose"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
            aria-label={t('Escolha uma fita', 'Choose a tape')}
          >
            <div className="radio-tapes">
              {RADIO_TAPES.map((tape, i) => {
                const state = !pendingId ? 'idle' : pendingId === tape.id ? 'picked' : 'dimmed';
                const code = tapeCode(i);
                return (
                  <div key={tape.id} className="radio-slot">
                    <button
                      type="button"
                      className="radio-tape"
                      aria-pressed={pendingId === tape.id}
                      aria-label={code}
                      onClick={() => setPendingId(pendingId === tape.id ? null : tape.id)}
                    >
                      <FloatingTape tape={tape} index={i} state={state} spinning={state === 'picked'} />
                    </button>

                    {/* Confirmation, right under the tape that was clicked */}
                    <div className="radio-confirm" aria-live="polite">
                      <AnimatePresence>
                        {pending?.id === tape.id && (
                          <motion.div
                            className="radio-confirm__box"
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.25 }}
                          >
                            <p>
                              {t('Você vai ouvir', 'You chose')} <strong>{code}</strong>
                              {t('. Tem certeza?', '. Are you sure?')}
                            </p>
                            <div className="radio-confirm__actions">
                              <button type="button" className="is-primary" onClick={() => { setChosenId(tape.id); setPendingId(null); }}>
                                {t('Sim, essa!', 'Yes, this one!')}
                              </button>
                              <button type="button" onClick={() => setPendingId(null)}>
                                {t('Não', 'No')}
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.section>
        ) : (
          <motion.section
            key="play"
            className="radio-play"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
          >
            <TapeDeck tape={chosen} index={chosenIndex} isPt={isPt} onSwap={() => setChosenId(null)} />
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
