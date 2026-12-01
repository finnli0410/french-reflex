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

export function speakFrench(text: string, rate = SPEECH_RATE, voiceURI?: string | null): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const clean = speechText(text);
  if (!clean) return;
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = "fr-FR";
  utter.rate = rate;
  const voices = window.speechSynthesis.getVoices() as VoiceLike[];
  const voice = pickFrenchVoice(voices, voiceURI);
  if (voice && "voiceURI" in voice) utter.voice = voice as SpeechSynthesisVoice;
  window.speechSynthesis.cancel();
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

export function frenchVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  return window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().replace("_", "-").startsWith("fr"));
}
