import { THEME_STORAGE_KEY } from '@/lib/constants';

export const CONSENT_STORAGE_KEY = 'daybook-cookie-consent';
/** Fired on `window` after a choice is saved, so other components (the install banner) can wait for it. */
export const CONSENT_EVENT = 'reflecthq:consent';
const CONSENT_VERSION = 1;

export type ConsentChoice = 'all' | 'essential' | 'rejected';

export type ConsentRecord = {
  version: number;
  choice: ConsentChoice;
  /** Sign-in session and active workspace. Always on: the app cannot work without them. */
  essential: true;
  /** Remembering your theme on this device. */
  preferences: boolean;
  /** Reserved. ReflectHQ collects no analytics today. */
  analytics: boolean;
  decidedAt: string;
};

export function readConsent(): ConsentRecord | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentRecord>;
    if (parsed.version !== CONSENT_VERSION || !parsed.choice) return null;
    return parsed as ConsentRecord;
  } catch {
    return null;
  }
}

export function writeConsent(choice: ConsentChoice): ConsentRecord {
  const record: ConsentRecord = {
    version: CONSENT_VERSION,
    choice,
    essential: true,
    preferences: choice !== 'rejected',
    analytics: choice === 'all',
    decidedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    // Rejecting optional storage also clears what was stored before the choice was made.
    if (!record.preferences) localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    // Storage can be blocked; the choice then only lasts for this page view.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
  return record;
}

/** Undecided counts as allowed: picking a theme is an explicit request to remember it. */
export function canStorePreferences(): boolean {
  const record = readConsent();
  return record ? record.preferences : true;
}
