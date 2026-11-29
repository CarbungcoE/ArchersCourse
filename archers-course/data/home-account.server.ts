import { getAccountPresentation, type AccountPresentation } from "@/app/home/account-presentation";
import { getHomeRole, type HomeRoleState } from "@/app/home/home-role";
import { isPagesBuild } from "@/utils/deployment";
import { createClient } from "@/utils/supabase/server";

export type HomeAccountSnapshot = {
  role: HomeRoleState;
  account: AccountPresentation | null;
  userId: string | null;
};

const signedOutSnapshot: HomeAccountSnapshot = {
  role: "user",
  account: null,
  userId: null,
};

export async function getHomeAccountSnapshot(): Promise<HomeAccountSnapshot> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return signedOutSnapshot;
  }

  if (isPagesBuild) {
    return { role: "loading", account: null, userId: null };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error?.name === "AuthSessionMissingError") return signedOutSnapshot;
  if (error) throw new Error(`Failed to verify the signed-in account: ${error.message}`);
  if (!data.user) return signedOutSnapshot;

  return {
    role: getHomeRole(data.user),
    account: getAccountPresentation(data.user),
    userId: data.user.id,
  };
}
