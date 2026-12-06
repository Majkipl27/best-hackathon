import { describe, expect, it } from "vitest";

import { pickPolishVoice, type VoiceInfo } from "../pick-voice";

function v(name: string, lang: string, localService = true, voiceURI = name): VoiceInfo {
  return { name, lang, localService, voiceURI, default: false };
}

// Shapes of real getVoices() lists, trimmed to the Polish voices plus a few others.
const MAC_VOICES = [
  v("Albert", "en-US"),
  v("Krzysztof", "pl-PL", true, "com.apple.voice.compact.pl-PL.Krzysztof"),
  v("Ewa", "pl-PL", true, "com.apple.voice.compact.pl-PL.Ewa"),
  v("Zosia", "pl-PL", true, "com.apple.voice.compact.pl-PL.Zosia"),
  v("Samantha", "en-US"),
];

describe("pickPolishVoice", () => {
  it("Chrome on macOS: Google polski over the Apple voices", () => {
    const voices = [
      ...MAC_VOICES,
      v("Google US English", "en-US", false),
      v("Google polski", "pl-PL", false),
    ];
    expect(pickPolishVoice(voices)?.name).toBe("Google polski");
  });

  it("Chrome on the demo Mac with Zosia (Premium) downloaded: Premium over Google polski", () => {
    const voices = [
      ...MAC_VOICES,
      v("Zosia (Premium)", "pl-PL"),
      v("Google polski", "pl-PL", false),
    ];
    expect(pickPolishVoice(voices)?.name).toBe("Zosia (Premium)");
  });

  it("Chrome with an Enhanced voice only: Google polski stays first", () => {
    const voices = [
      ...MAC_VOICES,
      v("Ewa (Enhanced)", "pl-PL"),
      v("Google polski", "pl-PL", false),
    ];
    expect(pickPolishVoice(voices)?.name).toBe("Google polski");
  });

  it("Edge on Windows: Microsoft Zofia Online (Natural) over Paulina and Google", () => {
    const voices = [
      v("Microsoft Paulina - Polish (Poland)", "pl-PL"),
      v("Microsoft Marek Online (Natural) - Polish (Poland)", "pl-PL", false),
      v("Microsoft Zofia Online (Natural) - Polish (Poland)", "pl-PL", false),
      v("Microsoft Aria Online (Natural) - English (United States)", "en-US", false),
      v("Google polski", "pl-PL", false),
    ];
    expect(pickPolishVoice(voices)?.name).toBe(
      "Microsoft Zofia Online (Natural) - Polish (Poland)",
    );
  });

  it("Safari on macOS: a downloaded Premium voice beats Enhanced and the compact ones", () => {
    const voices = [
      ...MAC_VOICES,
      v("Ewa (Enhanced)", "pl-PL", true, "com.apple.voice.enhanced.pl-PL.Ewa"),
      v("Zosia (Premium)", "pl-PL", true, "com.apple.voice.premium.pl-PL.Zosia"),
    ];
    expect(pickPolishVoice(voices)?.name).toBe("Zosia (Premium)");
  });

  it("Safari on a Polish macOS: the quality tier is read from voiceURI", () => {
    const voices = [
      ...MAC_VOICES,
      v("Ewa (rozszerzony)", "pl-PL", true, "com.apple.voice.enhanced.pl-PL.Ewa"),
    ];
    expect(pickPolishVoice(voices)?.name).toBe("Ewa (rozszerzony)");
  });

  it("Safari without downloads: Zosia, the clearer built-in voice", () => {
    expect(pickPolishVoice(MAC_VOICES)?.name).toBe("Zosia");
  });

  it("Windows Chrome: Google polski over Paulina", () => {
    const voices = [
      v("Microsoft Paulina - Polish (Poland)", "pl-PL"),
      v("Google polski", "pl-PL", false),
    ];
    expect(pickPolishVoice(voices)?.name).toBe("Google polski");
  });

  it("Firefox on Windows: the only Polish voice, whatever it is called", () => {
    const voices = [v("Microsoft David - English", "en-US"), v("Microsoft Paulina", "pl-PL")];
    expect(pickPolishVoice(voices)?.name).toBe("Microsoft Paulina");
  });

  it("prefers pl-PL over another pl tag, and accepts pl_PL from Android", () => {
    expect(pickPolishVoice([v("Odd", "pl"), v("Phone", "pl_PL")])?.name).toBe("Phone");
  });

  it("no Polish voice: null, so the browser picks for lang pl-PL", () => {
    const voices = [v("Samantha", "en-US"), v("Google Deutsch", "de-DE", false)];
    expect(pickPolishVoice(voices)).toBeNull();
    expect(pickPolishVoice([])).toBeNull();
  });
});
