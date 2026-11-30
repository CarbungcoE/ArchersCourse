const permittedDlsuEmail = /^[^@\s]+@dlsu\.edu\.ph$/i;

export const dlsuEmailDomain = "dlsu.edu.ph";

/** Query value appended to the login URL when an account is rejected for its email domain. */
export const domainAuthError = "domain";

export function isAllowedSignupEmail(email: string | null | undefined): boolean {
  return typeof email === "string" && permittedDlsuEmail.test(email.trim());
}
