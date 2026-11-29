const permittedDlsuEmail = /^[^@\s]+@dlsu\.edu\.ph$/i;
const permittedTestEmail = "earlcarbungco@gmail.com";

export function isAllowedSignupEmail(email: string): boolean {
  const normalizedEmail = email.trim().toLowerCase();
  return normalizedEmail === permittedTestEmail || permittedDlsuEmail.test(normalizedEmail);
}
