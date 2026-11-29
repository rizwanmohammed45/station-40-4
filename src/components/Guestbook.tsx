// STATION 40.4 — Guestbook of the Lost
import { useEffect, useMemo, useState } from 'react';
import { X, Send, RefreshCw, BookMarked } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { loadEntries, saveEntry, MAX_MESSAGE_LENGTH, type GuestbookEntry } from '@/lib/guestbook';

interface Props {
  open: boolean;
  onClose: () => void;
  path: string;
}

export function Guestbook({ open, onClose, path }: Props) {
  const { t } = useApp();
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (open) {
      setEntries(loadEntries());
      setError(null);
      setSuccess(false);
    }
  }, [open]);

  // Escape to close
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const remaining = MAX_MESSAGE_LENGTH - message.length;

  const submit = () => {
    const trimmed = message.trim();
    if (!trimmed) { setError(t('guestbook.empty')); return; }
    if (trimmed.length > MAX_MESSAGE_LENGTH) { setError(t('guestbook.tooLong')); return; }
    const entry = saveEntry(trimmed, path);
    setEntries((prev) => [entry, ...prev]);
    setMessage('');
    setError(null);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 2500);
  };

  const refresh = () => setEntries(loadEntries());

  const sorted = useMemo(() => [...entries].sort((a, b) => b.timestamp - a.timestamp), [entries]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm fade-up"
      role="dialog"
      aria-modal="true"
      aria-label={t('guestbook.title')}
      onClick={onClose}
    >
      <div
        className="panel w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b hairline">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-amber" aria-hidden />
            <h2 className="text-[0.78rem] tracking-[0.15em] uppercase text-amber text-glow-amber">
              {t('guestbook.title')}
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={refresh} className="p-1.5 text-muted hover:text-terminal rounded" aria-label={t('guestbook.refresh')}>
              <RefreshCw className="h-4 w-4" aria-hidden />
            </button>
            <button onClick={onClose} className="p-1.5 text-muted hover:text-alert rounded" aria-label={t('guestbook.close')}>
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>

        {/* entries */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3" style={{ maxHeight: '50vh' }}>
          {sorted.length === 0 && (
            <p className="text-center text-[0.7rem] text-muted py-8">{t('guestbook.emptyState')}</p>
          )}
          {sorted.map((e) => (
            <div key={e.id} className={`border rounded p-3 ${e.seed ? 'border-phosphor/10 bg-phosphor/[0.02]' : 'border-amber/15 bg-amber/[0.03]'}`}>
              <p className="text-[0.78rem] leading-relaxed text-text whitespace-pre-wrap break-words">
                {e.message}
              </p>
              <div className="mt-2 flex items-center justify-between text-[0.55rem] tracking-[0.1em] text-muted">
                <span>
                  <span className={e.seed ? 'text-phosphor/70' : 'text-amber/80'}>
                    {e.seed ? t('guestbook.seed') : t('guestbook.you')}
                  </span>
                  {' · '}{t('guestbook.taggedAt')} <span className="text-text/70">{e.path}</span>
                </span>
                <time>{formatTime(e.timestamp)}</time>
              </div>
            </div>
          ))}
        </div>

        {/* composer */}
        <div className="border-t hairline px-4 py-3">
          {error && <p className="text-[0.65rem] text-alert mb-2" role="alert">{error}</p>}
          {success && <p className="text-[0.65rem] text-phosphor text-glow mb-2" role="status">{t('guestbook.success')}</p>}
          <label htmlFor="gb-input" className="sr-only">{t('guestbook.placeholder')}</label>
          <textarea
            id="gb-input"
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, MAX_MESSAGE_LENGTH + 10))}
            placeholder={t('guestbook.placeholder')}
            rows={2}
            className="w-full bg-base/60 border hairline rounded p-2.5 text-[0.78rem] text-terminal placeholder:text-muted/60 focus:border-phosphor/50 outline-none resize-none"
            aria-describedby="gb-count"
          />
          <div className="flex items-center justify-between mt-2">
            <span id="gb-count" className={`text-[0.6rem] tabular-nums ${remaining < 0 ? 'text-alert' : 'text-muted'}`}>
              {remaining} {t('guestbook.chars')}
            </span>
            <button onClick={submit} className="btn btn-amber" disabled={remaining < 0}>
              <Send className="h-3.5 w-3.5" aria-hidden />
              {t('guestbook.submit')}
            </button>
          </div>
          <p className="mt-2 text-[0.55rem] text-muted/70 leading-relaxed">{t('guestbook.note')}</p>
        </div>
      </div>
    </div>
  );
}

function formatTime(ts: number): string {
  try {
    const d = new Date(ts * 1000);
    return d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  } catch {
    return '—';
  }
}
