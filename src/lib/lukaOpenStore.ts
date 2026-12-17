let isOpen = false;
const listeners = new Set<(open: boolean) => void>();

export const setLukaOpen = (open: boolean) => {
 if (isOpen === open) return;
 isOpen = open;
 listeners.forEach((fn) => fn(open));
};

export const getLukaOpen = () => isOpen;

export const subscribeLukaOpen = (fn: (open: boolean) => void) => {
 listeners.add(fn);
 return () => {
 listeners.delete(fn);
 };
};

// ── Config API — lets callers open Luka with a specific flow pre-loaded ──

export interface LukaOpenConfig {
 tab?: 'threads' | 'workspace';
 flow?: 'pbc-request';
 engagementId?: string;
 threadId?: string;
}

let _pendingConfig: LukaOpenConfig | null = null;
const _configListeners: Array<(c: LukaOpenConfig | null) => void> = [];

export function openLukaWithConfig(config: LukaOpenConfig) {
 _pendingConfig = config;
 setLukaOpen(true);
 _configListeners.forEach(l => l(config));
}

export function consumeLukaConfig(): LukaOpenConfig | null {
 const c = _pendingConfig;
 _pendingConfig = null;
 return c;
}

export function subscribeLukaConfig(fn: (c: LukaOpenConfig | null) => void): () => void {
 _configListeners.push(fn);
 return () => {
 const i = _configListeners.indexOf(fn);
 if (i > -1) _configListeners.splice(i, 1);
 };
}

// ── Window state — lets the platform header show a status badge and restore a minimized Luka ──

export type LukaStatus = 'idle' | 'working' | 'ready' | 'needs-input';
export interface LukaWindowState { minimized: boolean; status: LukaStatus; /** threads working or needing attention, shown on the header button while minimised */ count?: number }

let _window: LukaWindowState = { minimized: false, status: 'idle', count: 0 };
const _windowListeners = new Set<(w: LukaWindowState) => void>();

export const getLukaWindow = () => _window;

export function setLukaWindow(patch: Partial<LukaWindowState>) {
 const next = { ..._window, ...patch };
 if (next.minimized === _window.minimized && next.status === _window.status && next.count === _window.count) return;
 _window = next;
 _windowListeners.forEach((fn) => fn(_window));
}

export function subscribeLukaWindow(fn: (w: LukaWindowState) => void): () => void {
 _windowListeners.add(fn);
 return () => { _windowListeners.delete(fn); };
}

const _restoreListeners = new Set<() => void>();

/** Ask the open (minimized) Luka panel to restore itself. */
export function requestLukaRestore() {
 _restoreListeners.forEach((fn) => fn());
}

export function subscribeLukaRestore(fn: () => void): () => void {
 _restoreListeners.add(fn);
 return () => { _restoreListeners.delete(fn); };
}

/** Query param a popped-out tab carries; its value keys a state snapshot in localStorage. */
export const LUKA_POPOUT_PARAM = 'lukaPopout';
/** Route of the Luka-only page a popped-out window opens (no platform chrome). */
export const LUKA_POPOUT_PATH = 'luka';
export const isLukaStandalone = () => typeof window !== 'undefined' && new RegExp(`/${LUKA_POPOUT_PATH}/?$`).test(window.location.pathname);
export const LUKA_POPOUT_KEY = 'luka:popout:';
