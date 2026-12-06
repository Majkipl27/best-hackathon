/**
 * Voice mode helpers (PROJECT.md §8, §12.4). Client components only.
 *
 *   const mic = useSpeechInput({ onFinal: (text) => setAnswer(text) });
 *   {mic.supported && <Button onClick={mic.listening ? mic.stop : mic.start}>Mów</Button>}
 *   await speak(question);            // „Powtórz” = speak(question) again
 *   stopSpeaking();                   // „Wycisz”
 */
export {
  isSpeechInputSupported,
  useSpeechInput,
  type SpeechInput,
  type SpeechInputError,
  type UseSpeechInputOptions,
} from "./speech-input";
export {
  isSpeechOutputSupported,
  SPEECH_PITCH,
  SPEECH_RATE,
  speak,
  stopSpeaking,
  useIsSpeaking,
  useSpeechOutputSupported,
  type SpeakOptions,
} from "./speak";
export { pickPolishVoice, type VoiceInfo } from "./pick-voice";
export { MAX_RESTARTS, SILENCE_MS } from "./listen-session";
