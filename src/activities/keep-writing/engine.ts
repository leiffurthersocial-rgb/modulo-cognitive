export type Goal = { kind: "time"; minutes: number } | { kind: "words"; words: number };

export interface WritingConfig {
  goal: Goal;
  idleSeconds: number;
  /** Locks the text for a minute instead of erasing it. */
  gentle: boolean;
  blind: boolean;
  prompt: boolean;
}

export type WritingPhase = "ready" | "writing" | "locked" | "erased" | "safe";

export const LOCK_MS = 60_000;
/** The first quarter of the idle limit shows nothing: a short pause is normal. */
const FADE_FROM = 0.25;

/** Words as people count them: runs that contain a letter or digit. */
export function countWords(text: string): number {
  return text.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’\-]*/gu)?.length ?? 0;
}

/**
 * Decides when text is in danger, erased, locked or safe. It never sees the
 * text itself, only how many words there are and when something was typed.
 */
export class WritingEngine {
  phase: WritingPhase = "ready";
  words = 0;
  private startedAt = 0;
  private lastInput = 0;
  private lockedAt = 0;
  private lockedTotal = 0;
  private endedAt = 0;

  constructor(private readonly config: WritingConfig) {}

  private get idleMs() {
    return this.config.idleSeconds * 1000;
  }

  /** Call for text that was really typed. Returns false if it came too late. */
  type(now: number, words: number): boolean {
    this.tick(now);
    if (this.phase === "erased" || this.phase === "locked") return false;
    if (this.phase === "ready") {
      this.phase = "writing";
      this.startedAt = now;
    }
    this.lastInput = now;
    this.words = words;
    this.checkGoal(now);
    return true;
  }

  /** For edits that change the count but don't hold off the limit. */
  recount(words: number) {
    this.words = words;
  }

  /** Call every frame, and after any gap: it catches up from the times alone. */
  tick(now: number): WritingPhase {
    if (this.phase === "locked" && now - this.lockedAt >= LOCK_MS) {
      this.phase = "writing";
      this.lockedTotal += LOCK_MS;
      // A fresh limit from the moment it opens, or from now after a long absence.
      this.lastInput = now;
      this.lockedTotal += now - this.lockedAt - LOCK_MS;
    }
    if (this.phase === "writing") {
      const deadline = this.lastInput + this.idleMs;
      // The goal may have been reached before the limit ran out.
      this.checkGoal(Math.min(now, deadline));
      if (this.phase === "writing" && now >= deadline) {
        if (this.config.gentle) {
          this.phase = "locked";
          this.lockedAt = deadline;
        } else {
          this.phase = "erased";
          this.endedAt = deadline;
        }
      }
    }
    return this.phase;
  }

  private checkGoal(now: number) {
    if (this.phase !== "writing") return;
    const { goal } = this.config;
    const reached = goal.kind === "time" ? this.elapsed(now) >= goal.minutes * 60_000 : this.words >= goal.words;
    if (reached) {
      this.phase = "safe";
      this.endedAt = now;
    }
  }

  /** When the goal was reached. */
  get goalAt() {
    return this.phase === "safe" ? this.endedAt : 0;
  }

  /** Writing time so far, without locked time. */
  elapsed(now: number): number {
    if (this.phase === "ready") return 0;
    const until = this.phase === "locked" ? this.lockedAt : this.phase === "erased" ? this.endedAt : now;
    return until - this.startedAt - this.lockedTotal;
  }

  /** 0 when the text is fully visible, 1 at the moment it is lost. */
  danger(now: number): number {
    if (this.phase !== "writing") return 0;
    const idle = (now - this.lastInput) / this.idleMs;
    return Math.min(1, Math.max(0, (idle - FADE_FROM) / (1 - FADE_FROM)));
  }

  lockRemaining(now: number): number {
    return this.phase === "locked" ? Math.max(0, this.lockedAt + LOCK_MS - now) : 0;
  }
}

/** What is saved. There is no field for the text, and there never should be. */
export interface WritingResult {
  words: number;
  writingMs: number;
  reached: boolean;
}

/**
 * True for input events that add text the person is typing now, including
 * input methods and dictation. Deleting, pasting and undoing are not typing.
 */
export function isTyping(inputType: string): boolean {
  return (
    inputType === "insertText" ||
    inputType === "insertCompositionText" ||
    inputType === "insertFromComposition" ||
    inputType === "insertReplacementText" ||
    inputType === "insertDictationResult" ||
    inputType === "insertLineBreak" ||
    inputType === "insertParagraph"
  );
}

/** Input that could bring text in from elsewhere, or bring erased text back. */
export function isRefused(inputType: string): boolean {
  return (
    inputType === "insertFromPaste" ||
    inputType === "insertFromPasteAsQuotation" ||
    inputType === "insertFromDrop" ||
    inputType === "insertFromYank" ||
    inputType === "historyUndo" ||
    inputType === "historyRedo"
  );
}
