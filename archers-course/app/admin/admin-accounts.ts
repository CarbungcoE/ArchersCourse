import type { Database } from "@/utils/supabase/database.types";

type AccountRow = Database["public"]["Functions"]["list_admin_accounts"]["Returns"][number];

export type AdminAccount = {
  id: string;
  email: string;
  name: string | null;
  isAdmin: boolean;
};

export function mapAdminAccountRow(row: AccountRow): AdminAccount {
  return {
    id: row.id,
    email: row.email ?? "",
    name: row.display_name,
    isAdmin: row.is_admin,
  };
}

/** Admins first, then alphabetical by email, filtered by the header search. */
export function filterAdminAccounts(accounts: readonly AdminAccount[], query: string): AdminAccount[] {
  const needle = query.trim().toLowerCase();
  return accounts
    .filter((account) => !needle ||
      account.email.toLowerCase().includes(needle) ||
      (account.name?.toLowerCase().includes(needle) ?? false))
    .sort((a, b) => Number(b.isAdmin) - Number(a.isAdmin) || a.email.localeCompare(b.email));
}

/** Turns a Supabase RPC error into a message for the page. */
export function describeAdminError(error: { code?: string; message: string }): string {
  // P0001 is a plain `raise exception` from our own SQL functions, so its message is meant for people.
  if (error.code === "42501" || error.code === "P0002" || error.code === "P0001") return error.message;
  if (error.code === "PGRST202") {
    return "Admin management isn't set up in the database yet. Apply the admin_management migration.";
  }
  return "Something went wrong. Please try again.";
}
