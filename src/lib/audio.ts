/**
 * One audio context for the page. Browsers, iPadOS above all, keep it silent
 * until it has been resumed inside a tap, click or key press.
 */
let context: AudioContext | null = null;

export function getAudio(): AudioContext {
  context ??= new AudioContext({ latencyHint: "interactive" });
  return context;
}

/** Call from an event handler, before any sound is needed. */
export function unlockAudio(): void {
  const audio = getAudio();
  if (audio.state !== "running") void audio.resume();
}

/** Turns a performance.now() time into a time on the audio clock. */
export function audioTimeAt(audio: AudioContext, clockTime: number): number {
  return Math.max(audio.currentTime, audio.currentTime + (clockTime - performance.now()) / 1000);
}

export interface Clip {
  buffer: AudioBuffer;
  /** Seconds of silence before the sound itself; compressed files add some. */
  lead: number;
}

export async function loadClip(url: string): Promise<Clip> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  const buffer = await getAudio().decodeAudioData(await response.arrayBuffer());
  return { buffer, lead: leadingSilence(buffer.getChannelData(0), buffer.sampleRate) };
}

export function leadingSilence(samples: Float32Array, sampleRate: number, threshold = 0.01): number {
  const first = samples.findIndex((s) => Math.abs(s) > threshold);
  // Step back 2 ms so the attack isn't clipped.
  return first < 0 ? 0 : Math.max(0, first / sampleRate - 0.002);
}

export function playClip(clip: Clip, at: number): AudioBufferSourceNode {
  const audio = getAudio();
  const source = audio.createBufferSource();
  source.buffer = clip.buffer;
  source.connect(audio.destination);
  source.start(at, clip.lead);
  return source;
}
