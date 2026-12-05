/**
 * Phone number normalization to E.164. Polish numbers may be typed without the country code
 * ("600 100 200", "600-100-200"), with it ("+48 600 100 200") or with "0048".
 * Returns null when the input can't be a phone number.
 */
export function normalizePhone(input: string): string | null {
  const compact = input.replace(/[\s\-().]/g, "");
  let digits: string;
  if (/^\+\d+$/.test(compact)) digits = compact.slice(1);
  else if (/^00\d+$/.test(compact)) digits = compact.slice(2);
  else if (/^\d{9}$/.test(compact)) digits = `48${compact}`;
  else return null;

  if (digits.startsWith("48")) return /^48\d{9}$/.test(digits) ? `+${digits}` : null;
  return /^\d{8,15}$/.test(digits) ? `+${digits}` : null;
}

/**
 * Better Auth needs a unique e-mail per user; we never use e-mail, so it is a placeholder
 * built from the phone HMAC (`.invalid` is a reserved TLD, nothing can be sent there).
 */
export function tempEmail(phoneHash: string): string {
  return `${phoneHash}@phone.pomozesz.invalid`;
}
