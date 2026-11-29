// STATION 40.4 — CRT Signal Interceptor
// Canvas oscilloscope + interactive rotary tuner + signal-lock state machine.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { audioEngine } from '@/lib/audio';
import type { SignalIdentity } from '@/lib/signalEngine';

type Phase = 'nosignal' | 'searching' | 'detected' | 'partial' | 'locked' | 'decrypted';

interface Props {
  signal: SignalIdentity;
  onUnlockSectorZero?: (method: string) => void;
}

const FREQ_MIN = 30;
const FREQ_MAX = 120;
const LOCK_THRESHOLD = 0.18; // MHz within target
const PARTIAL_THRESHOLD = 1.2;
const DETECT_THRESHOLD = 4.0;
const SECTOR_ZERO_FREQ = 40.4;

export function SignalInterceptor({ signal, onUnlockSectorZero }: Props) {
  const { t, audioOn, reducedMotion } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [freq, setFreq] = useState(60);
  const [phase, setPhase] = useState<Phase>('nosignal');
  const [narrativeRevealed, setNarrativeRevealed] = useState(false);
  const [unlockFlash, setUnlockFlash] = useState(false);
  const rafRef = useRef<number>(0);
  const freqRef = useRef(freq);
  const phaseRef = useRef(phase);
  const sectorZeroArmedRef = useRef(false);

  // Keep refs in sync for the animation loop
  useEffect(() => { freqRef.current = freq; }, [freq]);
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  // Reset when signal changes (new path)
  useEffect(() => {
    setFreq(60);
    setPhase('nosignal');
    setNarrativeRevealed(false);
    sectorZeroArmedRef.current = false;
  }, [signal.path]);

  // Compute distance to target
  const distance = Math.abs(freq - signal.targetFrequency);

  // Update phase based on distance + interaction
  useEffect(() => {
    setPhase((prev) => {
      if (prev === 'decrypted') return 'decrypted';
      if (prev === 'locked') {
        // stay locked unless user tunes away significantly
        if (distance > LOCK_THRESHOLD * 3) return 'partial';
        return 'locked';
      }
      if (distance <= LOCK_THRESHOLD) return 'locked';
      if (distance <= PARTIAL_THRESHOLD) return 'partial';
      if (distance <= DETECT_THRESHOLD) return 'detected';
      if (prev === 'nosignal') return 'nosignal';
      return 'searching';
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freq]);

  // On lock: trigger effects + narrative reveal
  useEffect(() => {
    if (phase === 'locked' && !narrativeRevealed) {
      audioEngine.signalLock();
      const timer = setTimeout(() => {
        setPhase('decrypted');
        audioEngine.decoding();
        setTimeout(() => setNarrativeRevealed(true), 1400);
      }, 900);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Sector Zero: tune to exactly 40.40
  useEffect(() => {
    if (Math.abs(freq - SECTOR_ZERO_FREQ) < 0.05 && !sectorZeroArmedRef.current) {
      sectorZeroArmedRef.current = true;
      setUnlockFlash(true);
      audioEngine.unlock();
      onUnlockSectorZero?.('frequency');
      setTimeout(() => setUnlockFlash(false), 1200);
    }
  }, [freq, onUnlockSectorZero]);

  // ---- Oscilloscope animation ----
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // grid
    ctx.strokeStyle = 'rgba(99, 245, 139, 0.08)';
    ctx.lineWidth = 1;
    const gridStep = 24;
    for (let x = 0; x <= w; x += gridStep) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += gridStep) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    // center axes
    ctx.strokeStyle = 'rgba(99, 245, 139, 0.18)';
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();

    const d = Math.abs(freqRef.current - signal.targetFrequency);
    const coherence = Math.max(0, 1 - d / DETECT_THRESHOLD);
    const time = performance.now() / 1000;

    // waveform color by phase
    const p = phaseRef.current;
    let color = 'rgba(114, 132, 122, 0.5)'; // muted
    if (p === 'detected') color = 'rgba(255, 180, 92, 0.7)';
    else if (p === 'partial') color = 'rgba(255, 180, 92, 0.85)';
    else if (p === 'locked' || p === 'decrypted') color = 'rgba(99, 245, 139, 0.95)';

    // noise amplitude inversely proportional to coherence
    const noiseAmp = (1 - coherence) * 28 + 4;
    // signal amplitude grows with coherence
    const sigAmp = coherence * (h * 0.32) + 6;

    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    if (p === 'locked' || p === 'decrypted') {
      ctx.shadowColor = 'rgba(99, 245, 139, 0.6)';
      ctx.shadowBlur = 8;
    } else if (p === 'partial' || p === 'detected') {
      ctx.shadowColor = 'rgba(255, 180, 92, 0.4)';
      ctx.shadowBlur = 5;
    } else {
      ctx.shadowBlur = 0;
    }

    ctx.beginPath();
    const samples = Math.floor(w / 2);
    for (let i = 0; i <= samples; i++) {
      const x = (i / samples) * w;
      // carrier wave at target frequency
      const carrierFreq = signal.targetFrequency * 0.08;
      const wave = Math.sin((x / w) * Math.PI * 2 * carrierFreq + time * 2);
      // secondary harmonic for richer signal
      const harmonic = Math.sin((x / w) * Math.PI * 2 * carrierFreq * 2 + time * 1.5) * 0.3;
      // noise
      const noise = (Math.random() - 0.5) * noiseAmp;
      const y = h / 2 + (wave + harmonic) * sigAmp * coherence + noise * (1 - coherence * 0.7);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // frequency marker line at target
    if (p !== 'nosignal') {
      ctx.strokeStyle = 'rgba(255, 180, 92, 0.25)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // frequency readout
    ctx.fillStyle = 'rgba(214, 228, 218, 0.5)';
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${freqRef.current.toFixed(2)} MHz`, 8, 14);
    ctx.textAlign = 'right';
    ctx.fillText(`TGT ${signal.targetFrequency.toFixed(2)}`, w - 8, 14);

    rafRef.current = requestAnimationFrame(draw);
  }, [signal.targetFrequency]);

  useEffect(() => {
    if (reducedMotion) {
      // draw a single static frame
      draw();
      return;
    }
    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw, reducedMotion]);

  // ---- Tuning controls ----
  const adjustFreq = useCallback((delta: number) => {
    setFreq((f) => {
      const next = Math.min(FREQ_MAX, Math.max(FREQ_MIN, f + delta));
      if (Math.abs(next - freqRef.current) > 0.01) audioEngine.click();
      return Math.round(next * 100) / 100;
    });
  }, []);

  // Keyboard tuning when the scope has focus
  const onKey = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        e.preventDefault();
        adjustFreq(-0.2);
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        e.preventDefault();
        adjustFreq(0.2);
        break;
    }
  };

  // Drag on the dial
  const draggingRef = useRef(false);
  const onDialPointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onDialPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    // horizontal drag = frequency change
    const delta = e.movementX * 0.15;
    if (delta !== 0) adjustFreq(delta);
  };
  const onDialPointerUp = () => { draggingRef.current = false; };

  // Status label + color
  const statusMap: Record<Phase, { key: string; color: string }> = {
    nosignal: { key: 'status.noSignal', color: 'text-muted' },
    searching: { key: 'status.searching', color: 'text-amber' },
    detected: { key: 'status.detected', color: 'text-amber text-glow-amber' },
    partial: { key: 'status.partial', color: 'text-amber text-glow-amber' },
    locked: { key: 'status.locked', color: 'text-phosphor text-glow' },
    decrypted: { key: 'status.decrypted', color: 'text-phosphor text-glow' },
  };
  const status = statusMap[phase];

  // Interference bar (0..100)
  const interferencePct = Math.min(100, Math.round((distance / 30) * 100));
  const signalPct = Math.max(0, Math.round(100 - interferencePct));

  // Dial rotation angle (maps 30..120 to -135..135 deg)
  const dialAngle = -135 + ((freq - FREQ_MIN) / (FREQ_MAX - FREQ_MIN)) * 270;

  return (
    <div className={`panel crt-curve p-4 sm:p-5 relative overflow-hidden ${unlockFlash ? 'ring-2 ring-amber' : ''}`}>
      {/* status bar */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${
            phase === 'locked' || phase === 'decrypted' ? 'bg-phosphor' :
            phase === 'partial' || phase === 'detected' ? 'bg-amber' : 'bg-muted'
          } ${phase === 'locked' || phase === 'decrypted' ? 'text-glow' : ''}`} aria-hidden />
          <span className={`text-[0.7rem] tracking-[0.18em] uppercase ${status.color}`} aria-live="polite">
            {t(status.key)}
          </span>
        </div>
        <span className="text-[0.6rem] tracking-[0.15em] text-muted">
          {signal.transmissionId}
        </span>
      </div>

      {/* oscilloscope */}
      <div
        className="relative rounded border hairline bg-base/60 mb-4"
        style={{ height: 'clamp(160px, 28vw, 240px)' }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full"
          tabIndex={0}
          role="img"
          aria-label={`${t('tuner.current')}: ${freq.toFixed(2)} MHz. ${t('tuner.target')}: ${signal.targetFrequency.toFixed(2)} MHz. ${t(status.key)}.`}
          onKeyDown={onKey}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-5 items-center">
        {/* rotary dial */}
        <div className="flex flex-col items-center gap-2 mx-auto">
          <div
            className="relative h-28 w-28 rounded-full border-2 border-phosphor/25 bg-surface-2 flex items-center justify-center cursor-ew-resize touch-none select-none"
            onPointerDown={onDialPointerDown}
            onPointerMove={onDialPointerMove}
            onPointerUp={onDialPointerUp}
            role="slider"
            aria-label={t('tuner.label')}
            aria-valuemin={FREQ_MIN}
            aria-valuemax={FREQ_MAX}
            aria-valuenow={freq}
            aria-valuetext={`${freq.toFixed(2)} MHz`}
            tabIndex={0}
            onKeyDown={onKey}
          >
            {/* tick marks */}
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (-135 + (i / 11) * 270) * (Math.PI / 180);
              const r1 = 52, r2 = 46;
              const x1 = 56 + Math.cos(a) * r1;
              const y1 = 56 + Math.sin(a) * r1;
              const x2 = 56 + Math.cos(a) * r2;
              const y2 = 56 + Math.sin(a) * r2;
              return (
                <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(99,245,139,0.3)" strokeWidth={1.5} />
              );
            })}
            {/* pointer */}
            <div
              className="absolute h-12 w-[3px] bg-phosphor rounded-full origin-bottom"
              style={{ transform: `translate(-50%, -100%) rotate(${dialAngle}deg)`, left: '50%', top: '50%', transformOrigin: '50% 100%' }}
              aria-hidden
            />
            <div className="h-3 w-3 rounded-full bg-phosphor text-glow" aria-hidden />
          </div>
          <div className="text-center">
            <div className="text-[0.6rem] tracking-[0.15em] text-muted">{t('tuner.current')}</div>
            <div className="text-lg text-terminal text-glow tabular-nums">{freq.toFixed(2)} <span className="text-[0.6rem] text-muted">{t('common.mhz')}</span></div>
          </div>
        </div>

        {/* fine tune + telemetry */}
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="label">{t('tuner.slider')}</span>
              <span className="text-[0.6rem] text-amber">{t('tuner.target')}: {signal.targetFrequency.toFixed(2)} {t('common.mhz')}</span>
            </div>
            <input
              type="range"
              min={FREQ_MIN}
              max={FREQ_MAX}
              step={0.01}
              value={freq}
              onChange={(e) => setFreq(parseFloat(e.target.value))}
              aria-label={t('tuner.slider')}
              className="w-full"
            />
          </div>

          {/* signal / interference meters */}
          <div className="grid grid-cols-2 gap-3">
            <Meter label={t('telemetry.signal')} value={signalPct} color="phosphor" />
            <Meter label={t('telemetry.interference')} value={interferencePct} color="amber" />
          </div>

          <p className="text-[0.6rem] leading-relaxed text-muted">
            {t('tuner.instructions')}
          </p>
          <p className="text-[0.6rem] text-muted/70" id="kbd-hint">
            {t('kbd.tune')}
          </p>
        </div>
      </div>

      {/* narrative reveal */}
      {narrativeRevealed && (
        <div className="mt-5 panel-amber border rounded p-4 fade-up" aria-live="polite">
          <div className="flex items-center gap-2 mb-2">
            <span className="label text-amber">{t('narrative.title')}</span>
            <span className="text-[0.55rem] text-muted">— {signal.transmissionId}</span>
          </div>
          <p className="text-sm leading-relaxed text-amber/90 text-glow-amber">
            {signal.narrative}
          </p>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[0.6rem]">
            <Readout label={t('telemetry.sector')} value={signal.sector} />
            <Readout label={t('telemetry.encryption')} value={signal.encryption} />
            <Readout label={t('telemetry.origin')} value={signal.origin} />
            <Readout label={t('telemetry.binary')} value={signal.binarySignature} mono />
          </div>
        </div>
      )}
    </div>
  );
}

function Meter({ label, value, color }: { label: string; value: number; color: 'phosphor' | 'amber' }) {
  const barColor = color === 'phosphor' ? 'bg-phosphor' : 'bg-amber';
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="label">{label}</span>
        <span className="text-[0.6rem] text-muted tabular-nums">{value}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-phosphor/10 overflow-hidden">
        <div
          className={`h-full ${barColor} transition-all duration-300`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function Readout({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="border hairline rounded px-2 py-1.5 bg-base/40">
      <div className="label mb-0.5">{label}</div>
      <div className={`text-[0.7rem] text-terminal ${mono ? 'tracking-tight' : ''}`}>{value}</div>
    </div>
  );
}
