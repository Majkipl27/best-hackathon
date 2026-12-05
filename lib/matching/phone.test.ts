import { describe, expect, it } from "vitest";

import { canSeeOtherPhone, myShareFlag, sharedByMe, type PhoneShareState } from "./phone";

const base: PhoneShareState = {
  helperId: "kuba",
  seniorId: "halina",
  helperPhoneShared: false,
  seniorPhoneShared: false,
};

describe("phone sharing (§5.4, R5)", () => {
  it("nobody sees a number before sharing", () => {
    expect(canSeeOtherPhone(base, "kuba")).toBe(false);
    expect(canSeeOtherPhone(base, "halina")).toBe(false);
  });

  it("the volunteer's tap reveals only the volunteer's number, never the senior's", () => {
    const afterKuba = { ...base, [myShareFlag(base, "kuba")]: true };
    expect(canSeeOtherPhone(afterKuba, "halina")).toBe(true); // Halina sees Kuba's
    expect(canSeeOtherPhone(afterKuba, "kuba")).toBe(false); // Kuba still can't see Halina's
    expect(sharedByMe(afterKuba, "kuba")).toBe(true);
    expect(sharedByMe(afterKuba, "halina")).toBe(false);
  });

  it("the senior's number goes out only on the senior's own tap", () => {
    const afterHalina = { ...base, [myShareFlag(base, "halina")]: true };
    expect(canSeeOtherPhone(afterHalina, "kuba")).toBe(true);
    expect(canSeeOtherPhone(afterHalina, "halina")).toBe(false);
  });

  it("both see each other only after both tapped", () => {
    const both = { ...base, helperPhoneShared: true, seniorPhoneShared: true };
    expect(canSeeOtherPhone(both, "kuba")).toBe(true);
    expect(canSeeOtherPhone(both, "halina")).toBe(true);
  });

  it("outsiders have no flag", () => {
    expect(() => myShareFlag(base, "ewa")).toThrow();
  });
});
