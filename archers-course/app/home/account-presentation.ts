import { secureAvatarUrl } from "@/utils/avatar";

export type AccountPresentation = {
  displayName: string;
  subtitle?: string;
  email: string | null;
  avatarUrl: string | null;
};

type AuthAccount = {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
};

function metadataText(metadata: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = metadata[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

export function getAccountPresentation(account: AuthAccount): AccountPresentation {
  const metadata = account.user_metadata ?? {};
  const fullName = metadataText(metadata, "full_name", "name", "display_name")
    ?? [metadataText(metadata, "given_name", "first_name"), metadataText(metadata, "family_name", "last_name")]
      .filter(Boolean)
      .join(" ");
  const email = account.email?.trim() || null;

  return {
    displayName: fullName || email || "Account",
    email,
    avatarUrl: ["avatar_url", "picture", "avatar"].map((key) => secureAvatarUrl(metadataText(metadata, key))).find(Boolean) ?? null,
  };
}
