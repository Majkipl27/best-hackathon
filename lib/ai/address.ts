/**
 * How the senior wants to be addressed, from `address_form` (PROJECT.md §5.2). Plain module:
 * used by the prompts, the no-key fallbacks and the screens.
 *   „Pani Halino” → pani · „Panie Józefie” → pan · „Stanisława” / „Stasiu” → ty (first-name basis)
 */
export type AddressStyle = "pani" | "pan" | "ty" | "unknown";

export function addressStyle(form: string | null | undefined): AddressStyle {
  const f = form?.trim();
  if (!f) return "unknown";
  if (/^Pani\b/i.test(f)) return "pani";
  if (/^Pan(ie|a|u)?\b/i.test(f)) return "pan";
  return "ty";
}

/** One line for the model: which forms to use with this senior. */
export function addressHint(form: string | null | undefined): string {
  const style = addressStyle(form);
  if (style === "pani") return `Address form: „${form}” → formal „Pani” forms.`;
  if (style === "pan") return `Address form: „${form}” → formal „Pan” forms.`;
  if (style === "ty") {
    return `Address form: „${form}” (first-name basis) → informal „ty” forms only (Twój, Ci, masz), never „Pani”/„Pan”.`;
  }
  return "Address form: unknown → neutral wording that needs no gender, no „Pani”/„Pan”.";
}

/** „Pan/Pani”, „Pani/Pana”, „powiedział(a)”: forms the app never shows (§12 brand voice). */
export function hasSlashForms(text: string): boolean {
  return (
    /\bPan(i|a|u|ią|em)?\s*\/\s*Pan(i|a|u|ią|em)?\b/i.test(text) || /\p{L}\((a|y|e|i)\)/u.test(text)
  );
}
