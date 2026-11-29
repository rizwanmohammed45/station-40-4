// STATION 40.4 — Signal Engine
// Deterministic signal-identity generation from a URL path.
// Uses a stable string hash (FNV-1a 32-bit) so the same path always
// yields the same telemetry on every refresh and every device.

/** FNV-1a 32-bit hash. Stable, fast, dependency-free. */
export function fnv1a(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    // FNV prime multiplication via Math.imul for 32-bit behavior
    hash = Math.imul(hash, 0x01000193);
  }
  // promote to unsigned
  return hash >>> 0;
}

/** Seeded PRNG (mulberry32) — deterministic from a 32-bit seed. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SignalIdentity {
  sector: string;
  frequency: number; // MHz
  targetFrequency: number; // MHz — the frequency the operator must tune to
  signalStrength: number; // 0..100
  interference: number; // 0..100
  transmissionId: string;
  encryption: string;
  origin: string;
  binarySignature: string;
  morseSignature: string;
  narrative: string;
  path: string;
}

const SECTOR_PREFIXES = ['7X', '4K', '9R', '2Z', '6N', '8Q', '3T', '5W'];
const ENCRYPTION_TYPES = ['UNKNOWN', 'FRACTURED', 'XOR-7', 'PHASE-SHIFT', 'QUANTUM-DRIFT', 'LEGACY-AMBER'];
const ORIGINS = ['UNIDENTIFIED', 'DEEP-ORBIT', 'SECTOR-ZERO', 'RELAY-04', 'EARTH-LOSS', 'VOID-DRIFT'];

const MORSE_TABLE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--',
  '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};

// Narrative fragments — composed deterministically from the path seed.
// Each path produces a different combination of fragments.
const NARRATIVE_OPENERS = [
  'The signal repeats a name I cannot find in any registry.',
  'A voice from the old archive speaks in numbers, then stops.',
  'Something on the other end is still breathing the carrier wave.',
  'The transmission addresses an operator who never came back.',
  'It is not a distress call. It is a memory being broadcast.',
  'The station recorded this two hundred and nine days after we left.',
  'A fragment of a lullaby, encoded in phase-shift interference.',
  'The message waits for a handshake that no longer exists.',
];

const NARRATIVE_MIDDLES = [
  'It names a corridor that was sealed after the collapse.',
  'It describes a light that should not be visible from here.',
  'It quotes a manual page that was removed from the archive.',
  'It references a frequency reserved for the final transmission.',
  'It warns of a second station that was never commissioned.',
  'It apologizes to someone the logs only call "the last one."',
  'It repeats a coordinate that points to nothing on the charts.',
  'It asks the receiver to forget the message once it is read.',
];

const NARRATIVE_CLOSERS = [
  'The carrier fades before the sentence ends.',
  'Sector Zero does not appear on any surviving map.',
  'The signal was never meant to be answered.',
  'Whoever sent it believed the station was still crewed.',
  'The archive marks this transmission as unreceived.',
  'It ends with a frequency, not a word.',
  'The last symbol is not in our alphabet.',
  'The message was logged, but never opened.',
];

function toBinary(n: number, bits = 16): string {
  return (n >>> 0).toString(2).padStart(bits, '0').slice(-bits);
}

function toMorse(text: string): string {
  return text
    .toUpperCase()
    .split('')
    .map((c) => MORSE_TABLE[c] ?? '')
    .filter(Boolean)
    .join(' ');
}

export function generateSignal(path: string): SignalIdentity {
  // Normalize: decode, lowercase, collapse trailing slashes, strip query/hash
  let normalized = path;
  try {
    normalized = decodeURIComponent(path);
  } catch {
    // malformed URI — keep raw
  }
  normalized = normalized.split('?')[0].split('#')[0];
  normalized = normalized.replace(/\/+/g, '/').replace(/\/$/, '') || '/';
  if (!normalized.startsWith('/')) normalized = '/' + normalized;

  const seed = fnv1a(normalized);
  const rand = mulberry32(seed);

  const sectorPrefix = SECTOR_PREFIXES[Math.floor(rand() * SECTOR_PREFIXES.length)];
  const sectorNum = Math.floor(rand() * 90) + 10;
  const sector = `${sectorPrefix}-${sectorNum}`;

  // Frequency in the 30.00–120.00 MHz range, two decimal precision
  const targetFrequency = Math.round((30 + rand() * 90) * 100) / 100;

  // Signal strength 8–92%
  const signalStrength = Math.floor(rand() * 85) + 8;
  const interference = Math.floor(rand() * 70) + 20;

  const txLetters = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const txPart1 = txLetters[Math.floor(rand() * txLetters.length)] + txLetters[Math.floor(rand() * txLetters.length)];
  const txPart2 = Math.floor(rand() * 9000) + 1000;
  const transmissionId = `TX-${txPart1}${txPart2}`;

  const encryption = ENCRYPTION_TYPES[Math.floor(rand() * ENCRYPTION_TYPES.length)];
  const origin = ORIGINS[Math.floor(rand() * ORIGINS.length)];

  const binarySignature = `${toBinary(seed, 16)} ${toBinary(Math.floor(rand() * 0xffff), 16)}`;
  // Morse from the transmission id letters
  const morseText = txPart1 + String(txPart2).slice(0, 2);
  const morseSignature = toMorse(morseText);

  const opener = NARRATIVE_OPENERS[seed % NARRATIVE_OPENERS.length];
  const middle = NARRATIVE_MIDDLES[Math.floor(rand() * NARRATIVE_MIDDLES.length)];
  const closer = NARRATIVE_CLOSERS[Math.floor(rand() * NARRATIVE_CLOSERS.length)];
  const narrative = `${opener} ${middle} ${closer}`;

  return {
    sector,
    frequency: targetFrequency,
    targetFrequency,
    signalStrength,
    interference,
    transmissionId,
    encryption,
    origin,
    binarySignature,
    morseSignature,
    narrative,
    path: normalized,
  };
}

// Known valid routes for recovery suggestions.
export const VALID_ROUTES = ['/', '/archive', '/manifesto', '/signals'];

/** Levenshtein distance for route recovery. */
export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

/** Normalize a path for comparison. */
export function normalizePath(p: string): string {
  let n = p;
  try {
    n = decodeURIComponent(n);
  } catch {
    /* keep */
  }
  n = n.toLowerCase().replace(/\/+/g, '/').replace(/\/$/, '');
  if (!n.startsWith('/')) n = '/' + n;
  return n || '/';
}

/** Find the best matching valid route for a missing path. */
export function suggestRoute(missingPath: string): { route: string; confidence: number } | null {
  const normalized = normalizePath(missingPath);
  // Compare against the last segment and the full path
  const lastSegment = normalized.split('/').filter(Boolean).pop() ?? normalized;

  let best: { route: string; confidence: number } | null = null;

  for (const route of VALID_ROUTES) {
    const routeNorm = route.toLowerCase();
    const routeSegment = routeNorm.split('/').filter(Boolean).pop() ?? routeNorm;

    // Compare full paths
    const fullDist = levenshtein(normalized, routeNorm);
    const fullMax = Math.max(normalized.length, routeNorm.length);
    const fullSim = fullMax === 0 ? 1 : 1 - fullDist / fullMax;

    // Compare last segments (handles nested invalid paths like /lost/archve -> archive)
    const segDist = levenshtein(lastSegment, routeSegment);
    const segMax = Math.max(lastSegment.length, routeSegment.length);
    const segSim = segMax === 0 ? 1 : 1 - segDist / segMax;

    const confidence = Math.max(fullSim, segSim);
    if (!best || confidence > best.confidence) {
      best = { route, confidence };
    }
  }

  // Only suggest if there's a reasonable match
  if (best && best.confidence >= 0.45) return best;
  return null;
}
