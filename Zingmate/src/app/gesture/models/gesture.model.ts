// ─── Supported Gesture Labels ────────────────────────────────────────────────
export type GestureLabel =
  | 'thumbs_up'
  | 'closed_fist'
  | 'point_up'
  | 'wave'
  | 'none';

// ─── Gesture Result (emitted by recognition service) ─────────────────────────
export interface GestureResult {
  gesture: GestureLabel;
  confidence: number;
  landmarks: number[][];
  timestamp: number;
}

// ─── Gesture Action Descriptor ───────────────────────────────────────────────
export interface GestureAction {
  label: string;
  emoji: string;
  description: string;
}

// ─── Service Status ──────────────────────────────────────────────────────────
export type GestureStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'running'
  | 'stopped'
  | 'error'
  | 'permission_denied';

// ─── Gesture → Action Map ────────────────────────────────────────────────────
export const GESTURE_ACTION_MAP: Record<Exclude<GestureLabel, 'none'>, GestureAction> = {
  thumbs_up:   { label: 'Like Post',      emoji: '👍', description: 'Like the visible post' },
  closed_fist: { label: 'Scroll Down',     emoji: '✊', description: 'Scroll feed down' },
  point_up:    { label: 'Scroll Up',       emoji: '☝️', description: 'Scroll feed up' },
  wave:        { label: 'Open Chat',       emoji: '👋', description: 'Open chat page' }
};

// ─── Backend DTOs (unchanged — used by GesturePreferencesService) ────────────
export interface GesturePreferenceDto {
  gestureEnabled: boolean;
  confidenceThreshold: number;
  cooldownMs: number;
  scrollSpeed: number;
  cameraResolution: string;
  customMappings?: string; // JSON string
}

export interface GestureLogDto {
  gestureType: string;
  actionTriggered: string;
  confidenceScore: number;
  pageContext: string;
}
