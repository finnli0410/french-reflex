import { pickFrenchVoice, SPEECH_RATE, SLOW_RATE, speechText, type VoiceLike } from "./speechText";

export { SPEECH_RATE, SLOW_RATE };

let unlocked = false;
let keepAlive = 0;

export function unlockSpeech(): void {
  if (unlocked || typeof window === "undefined" || !window.speechSynthesis) return;
  const utter = new SpeechSynthesisUtterance(" ");
  utter.volume = 0.01;
  utter.lang = "fr-FR";
  utter.rate = 1;
  window.speechSynthesis.speak(utter);
  unlocked = true;
}

export type SpeechHooks = {
  onstart?: () => void;
  onend?: () => void;
  onboundary?: (charIndex: number, elapsed: number) => void;
  /** Keep already-queued speech. Used when 超慢 speaks one piece at a time. */
  queue?: boolean;
};

export function speakFrenchTracked(
  text: string,
  rate = SPEECH_RATE,
  voiceURI?: string | null,
  hooks: SpeechHooks = {},
): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const clean = speechText(text);
  if (!clean) return;
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = "fr-FR";
  utter.rate = rate;
  const voices = window.speechSynthesis.getVoices() as VoiceLike[];
  const voice = pickFrenchVoice(voices, voiceURI);
  if (voice && "voiceURI" in voice) utter.voice = voice as SpeechSynthesisVoice;
  utter.onstart = () => hooks.onstart?.();
  utter.onend = () => hooks.onend?.();
  utter.onboundary = (event) => hooks.onboundary?.(event.charIndex, event.elapsedTime ?? 0);
  if (!hooks.queue) window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
  window.clearInterval(keepAlive);
  keepAlive = window.setInterval(() => {
    if (!window.speechSynthesis.speaking) {
      window.clearInterval(keepAlive);
      return;
    }
    window.speechSynthesis.pause();
    window.speechSynthesis.resume();
  }, 10000);
}

export function speakFrench(text: string, rate = SPEECH_RATE, voiceURI?: string | null): void {
  speakFrenchTracked(text, rate, voiceURI);
}

export function frenchVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  return window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().replace("_", "-").startsWith("fr"));
}
