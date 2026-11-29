// STATION 40.4 — Guestbook store
// localStorage persistence. Seeded with atmospheric messages.
// NOTE: localStorage is per-browser; messages are NOT shared across devices.

export interface GuestbookEntry {
  id: string;
  path: string;
  message: string;
  timestamp: number;
  seed: boolean; // true = seeded archival message, false = visitor submission
  author: string;
}

const STORAGE_KEY = 'station404_guestbook_v1';

const SEED_ENTRIES: GuestbookEntry[] = [
  {
    id: 'seed-1',
    path: '/deep/lost/page',
    message: 'I found this frequency three hours ago. It still remembers my name.',
    timestamp: Date.UTC(2087, 8, 14, 3, 12) / 1000,
    seed: true,
    author: 'ARCHIVED',
  },
  {
    id: 'seed-2',
    path: '/ghost',
    message: 'If someone receives this, tell the station I tried.',
    timestamp: Date.UTC(2087, 9, 2, 19, 44) / 1000,
    seed: true,
    author: 'ARCHIVED',
  },
  {
    id: 'seed-3',
    path: '/lost/signal',
    message: 'The signal is stronger near the old archive. Do not tune past 40.40 unless you are ready.',
    timestamp: Date.UTC(2087, 10, 1, 7, 5) / 1000,
    seed: true,
    author: 'ARCHIVED',
  },
  {
    id: 'seed-4',
    path: '/invalid/sector',
    message: 'Day 209. The lights in sector seven still respond to my voice. I do not know why.',
    timestamp: Date.UTC(2087, 10, 22, 22, 30) / 1000,
    seed: true,
    author: 'ARCHIVED',
  },
];

export function loadEntries(): GuestbookEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = [...SEED_ENTRIES];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as GuestbookEntry[];
    if (!Array.isArray(parsed)) return [...SEED_ENTRIES];
    // Ensure seeds always present (in case storage was partially cleared)
    const hasSeeds = parsed.some((e) => e.seed);
    return hasSeeds ? parsed : [...SEED_ENTRIES, ...parsed];
  } catch {
    return [...SEED_ENTRIES];
  }
}

export function saveEntry(message: string, path: string): GuestbookEntry {
  const entries = loadEntries();
  const entry: GuestbookEntry = {
    id: 'user-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    path,
    message,
    timestamp: Date.now() / 1000,
    seed: false,
    author: 'YOU',
  };
  const next = [entry, ...entries];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage full or unavailable — keep in-memory for this session */
  }
  return entry;
}

export const MAX_MESSAGE_LENGTH = 140;
