// STATION 40.4 — Lightweight client-side router.
// Uses the History API. Determines whether the current pathname is a known
// valid route or an unknown route (404).
import { useEffect, useState, useCallback } from 'react';
import { VALID_ROUTES } from '@/lib/signalEngine';

export type RouteKind = 'home' | 'archive' | 'manifesto' | 'signals' | 'notfound';

export interface RouteState {
  path: string;
  kind: RouteKind;
}

function classify(pathname: string): RouteKind {
  const norm = pathname.replace(/\/+$/, '') || '/';
  if (norm === '/') return 'home';
  if (norm === '/archive') return 'archive';
  if (norm === '/manifesto') return 'manifesto';
  if (norm === '/signals') return 'signals';
  // Any other real path — but NOT a Vite/HMR asset path
  if (norm.startsWith('/@') || norm.startsWith('/node_modules')) return 'home';
  if (VALID_ROUTES.includes(norm)) return 'home';
  return 'notfound';
}

function currentRoute(): RouteState {
  const path = window.location.pathname;
  return { path, kind: classify(path) };
}

export function useRouter() {
  const [route, setRoute] = useState<RouteState>(() => currentRoute());

  useEffect(() => {
    const onPop = () => setRoute(currentRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname) {
      setRoute(currentRoute());
      return;
    }
    window.history.pushState({}, '', to);
    setRoute(currentRoute());
    window.scrollTo(0, 0);
  }, []);

  return { route, navigate };
}

/** Navigate to a lost route (forces full 404 experience + genuine status). */
export function goToLostRoute(path: string) {
  // Use a full page navigation so the server can return a genuine 404.
  window.location.href = path;
}
