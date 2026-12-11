export type HomeRole = "user" | "admin";
export type HomeRoleState = HomeRole | "loading";
export type HomePage = "home" | "my-reviews" | "courses" | "profile" | "new-review" | "add-course" | "admin";

export function getHomeRole(account: { app_metadata?: Record<string, unknown> } | null): HomeRole {
  return account?.app_metadata?.role === "admin" ? "admin" : "user";
}
