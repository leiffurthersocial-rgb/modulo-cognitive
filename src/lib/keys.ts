import { keyNames } from "@/copy/en";

/** Readable name for a KeyboardEvent.code, for example "KeyF" to "F". */
export function keyLabel(code: string): string {
  if (code in keyNames) return keyNames[code as keyof typeof keyNames];
  return code.replace(/^(Key|Digit)/, "").replace(/^Numpad/, "Numpad ");
}

/** Keys the shell needs for itself, or that would trap keyboard users. */
const RESERVED = /^(Escape|Tab|Enter|Meta|Control|Alt|Shift|CapsLock|Context|Browser|Fn|F\d)/;

export function isBindable(code: string): boolean {
  return code !== "" && code !== "Unidentified" && !RESERVED.test(code);
}
