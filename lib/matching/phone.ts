/**
 * Who sees which phone number (PROJECT.md §5.4, risk R5 „na wnuczka”).
 * Each person shares only their own number, with their own tap. Nobody's tap
 * ever reveals the other person's number. Pure, so it is unit-tested.
 */

export type PhoneShareState = {
  helperId: string;
  seniorId: string;
  helperPhoneShared: boolean;
  seniorPhoneShared: boolean;
};

export type ShareFlag = "helperPhoneShared" | "seniorPhoneShared";

/** The flag the viewer's own „Udostępnij numer telefonu” sets. */
export function myShareFlag(c: PhoneShareState, viewerId: string): ShareFlag {
  if (viewerId === c.helperId) return "helperPhoneShared";
  if (viewerId === c.seniorId) return "seniorPhoneShared";
  throw new Error("Not a participant");
}

/** Did the viewer share their own number? */
export function sharedByMe(c: PhoneShareState, viewerId: string): boolean {
  return c[myShareFlag(c, viewerId)];
}

/** May the viewer see the other person's number? Only if the other person shared it. */
export function canSeeOtherPhone(c: PhoneShareState, viewerId: string): boolean {
  return viewerId === c.helperId ? c.seniorPhoneShared : c.helperPhoneShared;
}
