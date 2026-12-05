import { describe, expect, it } from "vitest";
import { describeAdminError, filterAdminAccounts, mapAdminAccountRow, type AdminAccount } from "../app/admin/admin-accounts";

const accounts: AdminAccount[] = [
  { id: "1", email: "zed@dlsu.edu.ph", name: "Zed Cruz", isAdmin: false },
  { id: "2", email: "ana@dlsu.edu.ph", name: null, isAdmin: false },
  { id: "3", email: "mia@dlsu.edu.ph", name: "Mia Reyes", isAdmin: true },
];

describe("admin account list", () => {
  it("maps database rows, defaulting a missing email to empty", () => {
    expect(mapAdminAccountRow({ id: "1", email: null, display_name: "A B", is_admin: true, created_at: "" }))
      .toEqual({ id: "1", email: "", name: "A B", isAdmin: true });
  });

  it("lists admins first, then by email", () => {
    expect(filterAdminAccounts(accounts, "").map((a) => a.id)).toEqual(["3", "2", "1"]);
  });

  it.each([["REYES", ["3"]], ["ana@", ["2"]], ["  zed ", ["1"]], ["nobody", []]])(
    "filters %j by name or email", (query, ids) => {
      expect(filterAdminAccounts(accounts, query).map((a) => a.id)).toEqual(ids);
    });

  it("shows permission errors from the database as-is and hides unexpected ones", () => {
    expect(describeAdminError({ code: "42501", message: "You cannot remove your own admin access" }))
      .toBe("You cannot remove your own admin access");
    expect(describeAdminError({ code: "PGRST202", message: "x" })).toMatch(/migration/);
    expect(describeAdminError({ code: "XX000", message: "internal detail" })).not.toContain("internal detail");
  });
});
