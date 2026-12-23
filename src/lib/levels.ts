export interface Answered {
  level: number;
  correct: boolean;
}

/** Up after two right answers in a row at a level, down after a wrong one. */
export function stepLevel(level: number, answered: readonly Answered[], highest: number): number {
  const [before, last] = [answered.at(-2), answered.at(-1)];
  if (!last) return level;
  if (!last.correct) return Math.max(1, level - 1);
  return before?.correct && before.level === level ? Math.min(highest, level + 1) : level;
}
