// STATION 40.4 — SECTOR ZERO: PACKET RESCUE mini-game
// A lightweight retro vector grid game. Guide a data packet to the root server,
// collect signal fragments, avoid firewalls. Keyboard + touch controls.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { audioEngine } from '@/lib/audio';
import { X, RotateCcw } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

type Cell = 'empty' | 'wall' | 'fragment' | 'server' | 'packet';

const COLS = 13;
const ROWS = 9;
const CELL = 36;

// Deterministic-ish static maze layout (hand-tuned for fairness)
// 0 = empty, 1 = wall, 2 = fragment, 3 = server (goal), P = start
const LAYOUT: string[] = [
  '0000002000000',
  '0101010101020',
  '0100000001000',
  '0101010001010',
  'P00010102010P'.replace(/P/g, '0'),
  '0101010101010',
  '0200000000020',
  '0101010101010',
  '0000000203000',
];

function buildGrid(): { walls: boolean[][]; fragments: [number, number][]; server: [number, number]; start: [number, number] } {
  const walls: boolean[][] = Array.from({ length: ROWS }, () => new Array(COLS).fill(false));
  const fragments: [number, number][] = [];
  let server: [number, number] = [12, 8];
  let start: [number, number] = [0, 4];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = LAYOUT[r]?.[c] ?? '0';
      if (ch === '1') walls[r][c] = true;
      else if (ch === '2') fragments.push([c, r]);
      else if (ch === '3') server = [c, r];
    }
  }
  // place start at open left-middle
  start = [0, 4];
  return { walls, fragments, server, start };
}

export function PacketRescue({ open, onClose }: Props) {
  const { t } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [state, setState] = useState<'idle' | 'playing' | 'won' | 'lost'>('idle');
  const stateRef = useRef(state);

  const gridRef = useRef(buildGrid());
  const packRef = useRef<{ x: number; y: number }>({ x: 0, y: 4 });
  const fragsRef = useRef<[number, number][]>([]);
  const rafRef = useRef<number>(0);
  const moveTickRef = useRef(0);

  useEffect(() => { stateRef.current = state; }, [state]);

  const reset = useCallback(() => {
    const g = buildGrid();
    gridRef.current = g;
    packRef.current = { x: g.start[0], y: g.start[1] };
    fragsRef.current = [...g.fragments];
    setScore(0);
    setState('playing');
    setRunning(true);
  }, []);

  const start = () => reset();

  // draw
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = COLS * CELL;
    const h = ROWS * CELL;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // background grid
    ctx.fillStyle = '#050807';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(99, 245, 139, 0.07)';
    ctx.lineWidth = 1;
    for (let c = 0; c <= COLS; c++) {
      ctx.beginPath(); ctx.moveTo(c * CELL, 0); ctx.lineTo(c * CELL, h); ctx.stroke();
    }
    for (let r = 0; r <= ROWS; r++) {
      ctx.beginPath(); ctx.moveTo(0, r * CELL); ctx.lineTo(w, r * CELL); ctx.stroke();
    }

    const g = gridRef.current;

    // walls (firewalls)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (g.walls[r][c]) {
          ctx.fillStyle = 'rgba(255, 84, 84, 0.18)';
          ctx.fillRect(c * CELL + 2, r * CELL + 2, CELL - 4, CELL - 4);
          ctx.strokeStyle = 'rgba(255, 84, 84, 0.5)';
          ctx.strokeRect(c * CELL + 2, r * CELL + 2, CELL - 4, CELL - 4);
          // hatch
          ctx.strokeStyle = 'rgba(255, 84, 84, 0.25)';
          ctx.beginPath();
          ctx.moveTo(c * CELL + 4, r * CELL + 4);
          ctx.lineTo(c * CELL + CELL - 4, r * CELL + CELL - 4);
          ctx.stroke();
        }
      }
    }

    // fragments
    fragsRef.current.forEach(([c, r]) => {
      const cx = c * CELL + CELL / 2;
      const cy = r * CELL + CELL / 2;
      const pulse = 0.7 + Math.sin(performance.now() / 300) * 0.3;
      ctx.fillStyle = `rgba(255, 180, 92, ${0.4 + pulse * 0.3})`;
      ctx.shadowColor = 'rgba(255, 180, 92, 0.6)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    // server (goal)
    {
      const [c, r] = g.server;
      const x = c * CELL + 4;
      const y = r * CELL + 4;
      ctx.strokeStyle = 'rgba(99, 245, 139, 0.8)';
      ctx.shadowColor = 'rgba(99, 245, 139, 0.6)';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, CELL - 8, CELL - 8);
      // inner core
      ctx.fillStyle = 'rgba(99, 245, 139, 0.3)';
      ctx.fillRect(x + 6, y + 6, CELL - 20, CELL - 20);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(156, 255, 176, 0.9)';
      ctx.font = '8px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ROOT', c * CELL + CELL / 2, r * CELL + CELL / 2 + 2);
    }

    // packet
    {
      const p = packRef.current;
      const cx = p.x * CELL + CELL / 2;
      const cy = p.y * CELL + CELL / 2;
      ctx.fillStyle = 'rgba(99, 245, 139, 0.95)';
      ctx.shadowColor = 'rgba(99, 245, 139, 0.8)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      // outline ring
      ctx.strokeStyle = 'rgba(156, 255, 176, 0.5)';
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (stateRef.current === 'playing') {
      rafRef.current = requestAnimationFrame(draw);
    }
  }, []);

  useEffect(() => {
    if (open && state === 'playing') {
      rafRef.current = requestAnimationFrame(draw);
      return () => cancelAnimationFrame(rafRef.current);
    }
  }, [open, state, draw]);

  // movement
  const tryMove = useCallback((dx: number, dy: number) => {
    if (stateRef.current !== 'playing') return;
    const p = packRef.current;
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return;
    const g = gridRef.current;
    if (g.walls[ny][nx]) {
      // hit firewall
      audioEngine.staticBurst(0.15);
      setState('lost');
      setRunning(false);
      return;
    }
    packRef.current = { x: nx, y: ny };
    audioEngine.click();

    // collect fragment
    const fi = fragsRef.current.findIndex(([c, r]) => c === nx && r === ny);
    if (fi >= 0) {
      fragsRef.current.splice(fi, 1);
      setScore((s) => s + 1);
      audioEngine.signalDetected();
    }

    // reached server?
    if (nx === g.server[0] && ny === g.server[1]) {
      setState('won');
      setRunning(false);
      audioEngine.signalLock();
    }

    // redraw once if not looping
    if (stateRef.current === 'playing') {
      requestAnimationFrame(draw);
    }
  }, [draw]);

  // keyboard
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (state !== 'playing') return;
      switch (e.key) {
        case 'ArrowUp': case 'w': case 'W': e.preventDefault(); tryMove(0, -1); break;
        case 'ArrowDown': case 's': case 'S': e.preventDefault(); tryMove(0, 1); break;
        case 'ArrowLeft': case 'a': case 'A': e.preventDefault(); tryMove(-1, 0); break;
        case 'ArrowRight': case 'd': case 'D': e.preventDefault(); tryMove(1, 0); break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, state, tryMove, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm fade-up"
      role="dialog"
      aria-modal="true"
      aria-label={t('sectorZero.title')}
      onClick={onClose}
    >
      <div
        className="panel w-full max-w-xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-[0.8rem] tracking-[0.18em] uppercase text-phosphor text-glow">
              {t('sectorZero.title')}
            </h2>
            <p className="text-[0.6rem] text-amber mt-0.5">{t('sectorZero.locked')}</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-muted hover:text-alert rounded" aria-label={t('sectorZero.exit')}>
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <p className="text-[0.66rem] leading-relaxed text-muted mb-3">{t('sectorZero.instructions')}</p>

        <div className="flex justify-center bg-base/40 rounded border hairline p-2 mb-3 overflow-x-auto">
          <canvas
            ref={canvasRef}
            tabIndex={0}
            role="img"
            aria-label={t('sectorZero.title')}
            style={{ width: COLS * CELL, maxWidth: '100%' }}
          />
        </div>

        {/* touch controls */}
        <div className="grid grid-cols-3 gap-1 max-w-[180px] mx-auto mb-3 md:hidden">
          <span />
          <TouchBtn label="▲" onClick={() => tryMove(0, -1)} />
          <span />
          <TouchBtn label="◀" onClick={() => tryMove(-1, 0)} />
          <TouchBtn label="▼" onClick={() => tryMove(0, 1)} />
          <TouchBtn label="▶" onClick={() => tryMove(1, 0)} />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="text-[0.7rem] tracking-[0.12em] uppercase text-muted">
            {t('sectorZero.score')}: <span className="text-amber tabular-nums">{score}</span>
          </div>
          <div className="flex gap-2">
            {state === 'won' && <span className="text-[0.7rem] text-phosphor text-glow self-center" role="status">{t('sectorZero.win')}</span>}
            {state === 'lost' && <span className="text-[0.7rem] text-alert self-center" role="status">{t('sectorZero.lose')}</span>}
            {(state === 'idle' || state === 'won' || state === 'lost') && (
              <button onClick={start} className="btn">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                {state === 'idle' ? t('sectorZero.start') : t('sectorZero.restart')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TouchBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="h-12 border border-phosphor/25 rounded text-phosphor text-glow active:bg-phosphor/15 flex items-center justify-center text-lg"
      aria-label={label}
    >
      {label}
    </button>
  );
}
