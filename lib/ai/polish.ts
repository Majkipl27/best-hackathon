/**
 * Polite address from a Polish first name, for when the senior hasn't told us yet how to be
 * addressed: „Halina” → „Pani Halino”, „Zbigniew” → „Panie Zbigniewie”. Vocative by simple
 * rules plus a few exceptions; null when unsure (callers then say just „Dzień dobry!”).
 */

const MALE_IN_A = new Set(["kuba", "barnaba", "bonawentura", "kosma"]);

const MALE_VOCATIVE: Record<string, string> = {
  paweł: "Pawle",
  marek: "Marku",
  jacek: "Jacku",
  antoni: "Antoni",
  jerzy: "Jerzy",
  ignacy: "Ignacy",
  kuba: "Kubo",
};

function maleVocative(name: string): string | null {
  const lower = name.toLowerCase();
  if (MALE_VOCATIVE[lower]) return MALE_VOCATIVE[lower];
  const rules: [RegExp, string][] = [
    [/ek$/, "ku"], // Zdzisek → Zdzisku (e drops)
    [/(k|g|ch|sz|cz|rz|ż|j|l|c|dź|ś)$/, "$1u"], // Henryk → Henryku, Tadeusz → Tadeuszu
    [/rd$/, "rdzie"], // Ryszard → Ryszardzie
    [/d$/, "dzie"],
    [/r$/, "rze"], // Piotr → Piotrze
    [/t$/, "cie"], // Robert → Robercie
    [/ł$/, "le"], // Michał → Michale
    [/(n|m|w|f|b|p|s|z)$/, "$1ie"], // Zbigniew → Zbigniewie, Józef → Józefie, Jan → Janie
  ];
  for (const [re, rep] of rules) {
    if (re.test(lower)) return name.replace(new RegExp(re.source, "i"), rep);
  }
  return null;
}

export function politeAddress(firstName: string | null | undefined): string | null {
  const name = firstName?.trim();
  if (!name || !/^\p{Lu}[\p{Ll}-]+$/u.test(name)) return null;
  const lower = name.toLowerCase();
  if (lower.endsWith("a") && !MALE_IN_A.has(lower)) {
    // Halina → Halino, Maria → Mario, Jadwiga → Jadwigo
    return `Pani ${name.slice(0, -1)}o`;
  }
  const voc = maleVocative(name);
  return voc ? `Panie ${voc}` : null;
}
