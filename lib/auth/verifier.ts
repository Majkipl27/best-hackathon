import "server-only";

/**
 * Sends and checks one-time codes. The MVP uses the fake verifier (code 000000, nothing is sent);
 * a real SMS provider implements the same interface later (PROJECT.md §11).
 */
export interface PhoneVerifier {
  /** Send a code to the number (E.164). */
  send(phone: string): Promise<void>;
  /** True when the code is right for the number. */
  verify(phone: string, code: string): Promise<boolean>;
}

export const FAKE_OTP_CODE = "000000";

export const fakeVerifier: PhoneVerifier = {
  async send() {},
  async verify(_phone, code) {
    return code === FAKE_OTP_CODE;
  },
};

export const phoneVerifier: PhoneVerifier = fakeVerifier;
