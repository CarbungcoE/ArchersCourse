import { describe, expect, it } from "vitest";
import { isAllowedSignupEmail } from "../data/signup-email-policy";

describe("signup email policy", () => {
  it.each([
    "student@dlsu.edu.ph",
    "STUDENT@DLSU.EDU.PH",
  ])("allows %s", (email) => {
    expect(isAllowedSignupEmail(email)).toBe(true);
  });

  it.each([
    "student@gmail.com",
    " earlcarbungco@gmail.com ",
    "earlcarbungco+test@gmail.com",
    "student@sub.dlsu.edu.ph",
    "student@notdlsu.edu.ph",
    "student@dlsu.edu.ph.attacker.test",
    "missing-domain",
    "",
  ])("rejects %s", (email) => {
    expect(isAllowedSignupEmail(email)).toBe(false);
  });

  it.each([null, undefined])("rejects a missing email (%s)", (email) => {
    expect(isAllowedSignupEmail(email)).toBe(false);
  });
});
