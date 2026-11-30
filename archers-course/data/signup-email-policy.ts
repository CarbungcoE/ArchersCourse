const permittedDlsuEmail = /^[^@\s]+@dlsu\.edu\.ph$/i;

export function isAllowedSignupEmail(email: string): boolean {
  return permittedDlsuEmail.test(email.trim());
}
