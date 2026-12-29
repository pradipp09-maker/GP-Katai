import { DEFAULT_PORTAL_STATE } from '../data/defaultState';
import { PortalState } from '../data/types';

const STORAGE_KEY = 'katai_gp_portal_state_v1';

export function loadPortalState(): PortalState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PORTAL_STATE;
    const parsed = JSON.parse(raw) as Partial<PortalState>;
    return {
      ...DEFAULT_PORTAL_STATE,
      ...parsed,
      content: { ...DEFAULT_PORTAL_STATE.content, ...(parsed.content || {}) },
      stats: { ...DEFAULT_PORTAL_STATE.stats, ...(parsed.stats || {}) },
      seo: { ...DEFAULT_PORTAL_STATE.seo, ...(parsed.seo || {}) },
    };
  } catch {
    return DEFAULT_PORTAL_STATE;
  }
}

export function savePortalState(state: PortalState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function formatTimestamp(date: Date = new Date()): string {
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function generateApplicationId(): string {
  const num = Math.floor(1000 + Math.random() * 8999);
  return `KGP-2026-${num}`;
}
