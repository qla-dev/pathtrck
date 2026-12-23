// A tiny global toast store. Any code can call `toast(...)` to flash a single
// bottom-right notification; <Toaster /> (mounted once at the app root) renders them.
// Modelled on the deklarant.ba bottom-right notification element: one card, it steps
// aside on its own after a while. No context/provider plumbing needed.

export type ToastTone = 'success' | 'error' | 'warn' | 'info';

export type ToastInput = {
  title: string;
  description?: string;
  tone?: ToastTone;
  /** Lifetime in ms before it dismisses itself. */
  duration?: number;
};

export type ToastItem = ToastInput & { id: number; tone: ToastTone };

type Listener = (items: ToastItem[]) => void;

const MAX_VISIBLE = 4;

let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<Listener>();

// Collapse identical toasts fired in quick succession: React StrictMode double-invokes
// effects in dev, and inline banners re-fire on re-render, so the same message can arrive
// several times within a tick. One flash per message is what we want.
const recent = new Map<string, number>();
const DEDUPE_MS = 1500;

function emit() {
  for (const listener of listeners) listener(items);
}

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  listener(items);
  return () => { listeners.delete(listener); };
}

export function dismissToast(id: number): void {
  items = items.filter(item => item.id !== id);
  emit();
}

/** Flash one bottom-right notification. Returns its id (-1 if it was a suppressed duplicate). */
export function toast(input: ToastInput): number {
  const tone: ToastTone = input.tone ?? 'info';
  const now = Date.now();
  const signature = `${tone}|${input.title}|${input.description ?? ''}`;
  const last = recent.get(signature);
  if (last !== undefined && now - last < DEDUPE_MS) return -1;
  recent.set(signature, now);
  // Keep the dedupe map from growing without bound.
  if (recent.size > 64) for (const [key, at] of recent) if (now - at >= DEDUPE_MS) recent.delete(key);

  const id = ++seq;
  const item: ToastItem = { tone: 'info', ...input, id };
  // Newest on top; keep only a handful on screen at once.
  items = [item, ...items].slice(0, MAX_VISIBLE);
  emit();
  return id;
}

export const toastSuccess = (title: string, description?: string) => toast({ title, description, tone: 'success' });
export const toastError = (title: string, description?: string) => toast({ title, description, tone: 'error' });
export const toastWarn = (title: string, description?: string) => toast({ title, description, tone: 'warn' });
export const toastInfo = (title: string, description?: string) => toast({ title, description, tone: 'info' });
