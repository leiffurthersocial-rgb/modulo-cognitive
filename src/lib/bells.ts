import { getAudio } from "./audio";

export type BellName = "bowl" | "bell" | "chime" | "none";
export const bellNames: readonly BellName[] = ["bowl", "bell", "chime", "none"];

/** Partials as [frequency ratio, loudness, share of the decay]. Struck metal is inharmonic. */
const voices: Record<Exclude<BellName, "none">, { pitch: number; decay: number; partials: [number, number, number][] }> = {
  bowl: { pitch: 220, decay: 7, partials: [[1, 1, 1], [1.004, 0.6, 1], [2.71, 0.45, 0.6], [5.15, 0.2, 0.3]] },
  bell: { pitch: 440, decay: 4.5, partials: [[1, 1, 1], [2, 0.5, 0.7], [2.76, 0.4, 0.5], [5.4, 0.2, 0.25]] },
  chime: { pitch: 988, decay: 3, partials: [[1, 1, 1], [2.76, 0.35, 0.4], [5.4, 0.12, 0.2]] },
};

/** Schedules a bell on the audio clock. Returns a function that cancels it. */
export function strike(name: BellName, at: number): () => void {
  if (name === "none") return () => {};
  const audio = getAudio();
  const { pitch, decay, partials } = voices[name];
  const nodes = partials.map(([ratio, loudness, share]) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = pitch * ratio;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(loudness * 0.22, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + decay * share);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(at);
    oscillator.stop(at + decay * share);
    return oscillator;
  });
  return () => nodes.forEach((node) => node.stop());
}
