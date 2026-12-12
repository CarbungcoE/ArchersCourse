"use client";

import { useEffect, useState } from "react";
import { isAllowedSignupEmail } from "@/data/signup-email-policy";
import { createClient } from "@/utils/supabase/client";
import { useHomeSearch } from "../home/home-feed";
import { describeAdminError, filterAdminAccounts, mapAdminAccountRow, type AdminAccount } from "./admin-accounts";
import CourseMerge from "./course-merge";
import CourseRequestReview from "./course-request-review";
import styles from "./admin.module.css";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; accounts: readonly AdminAccount[] };

const unavailable = "Admin management is unavailable because Supabase isn't configured for this deployment.";

export default function AdminManagement() {
  const [catalogVersion, setCatalogVersion] = useState(0);
  const { query } = useHomeSearch();
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAccounts() {
      const supabase = createClient();
      if (!supabase) {
        setLoad({ status: "error", message: unavailable });
        return;
      }

      const [claims, result] = await Promise.all([
        supabase.auth.getClaims(),
        supabase.rpc("list_admin_accounts"),
      ]);
      if (!active) return;

      setCurrentUserId(claims.data?.claims.sub ?? null);
      setLoad(result.error
        ? { status: "error", message: describeAdminError(result.error) }
        : { status: "ready", accounts: result.data.map(mapAdminAccountRow) });
    }

    loadAccounts().catch((error: unknown) => {
      console.error("Unable to load accounts.", error);
      if (active) setLoad({ status: "error", message: "Unable to load accounts. Please try again." });
    });

    return () => { active = false; };
  }, []);

  async function changeAdmin(account: AdminAccount, makeAdmin: boolean) {
    const label = account.name ?? account.email;
    const question = makeAdmin ? `Give ${label} admin access?` : `Remove admin access from ${label}?`;
    if (!window.confirm(question)) return;

    const supabase = createClient();
    if (!supabase) {
      setNotice({ text: unavailable, isError: true });
      return;
    }

    setPendingId(account.id);
    setNotice(null);
    try {
      const { error } = await supabase.rpc("set_account_admin", {
        target_user_id: account.id,
        make_admin: makeAdmin,
      });
      if (error) {
        setNotice({ text: describeAdminError(error), isError: true });
        return;
      }

      setLoad((current) => current.status === "ready"
        ? { ...current, accounts: current.accounts.map((item) => item.id === account.id ? { ...item, isAdmin: makeAdmin } : item) }
        : current);
      setNotice({
        text: makeAdmin
          ? `${label} is now an admin. It takes effect the next time they sign in or their session refreshes.`
          : `${label} is no longer an admin. It takes effect the next time they sign in or their session refreshes.`,
        isError: false,
      });
    } catch (error) {
      console.error("Unable to change admin access.", error);
      setNotice({ text: "Unable to change admin access. Please try again.", isError: true });
    } finally {
      setPendingId(null);
    }
  }

  const accounts = load.status === "ready" ? filterAdminAccounts(load.accounts, query) : [];

  return (
    <section className={styles.page} aria-labelledby="admin-heading">
      <h1 id="admin-heading" className={styles.title}>Admin Management</h1>
      <CourseRequestReview key={catalogVersion} />
      <details className={styles.disclosure}>
        <summary className={styles.sectionTitle}>Merge Courses</summary>
        <CourseMerge onMerged={() => setCatalogVersion((version) => version + 1)} />
      </details>
      <details className={styles.disclosure}>
        <summary className={styles.sectionTitle}>Accounts</summary>
        <p className={styles.intro}>
          Give DLSU accounts admin access, or remove it. Use the search bar to find someone by name or email.
        </p>

        {notice && (
          <p role={notice.isError ? "alert" : "status"} className={notice.isError ? styles.error : styles.notice}>
            {notice.text}
          </p>
        )}

        {load.status === "loading" && <p role="status" className={styles.notice}>Loading accounts…</p>}
        {load.status === "error" && <p role="alert" className={styles.error}>{load.message}</p>}
        {load.status === "ready" && (accounts.length ? (
          <ul className={styles.accountList} aria-label="Accounts">
            {accounts.map((account) => {
              const isSelf = account.id === currentUserId;
              const label = account.name ?? account.email;
              return (
                <li key={account.id} className={styles.accountCard}>
                  <span className={styles.accountDetails}>
                    <span className={styles.accountName}>
                      {label}
                      {isSelf && <span className={styles.self}> (you)</span>}
                    </span>
                    {account.name && <span className={styles.accountEmail}>{account.email}</span>}
                  </span>
                  <span className={account.isAdmin ? styles.adminBadge : styles.userBadge}>
                    {account.isAdmin ? "Admin" : "User"}
                  </span>
                  {isSelf ? (
                    <span className={styles.actionNote}>You can&apos;t remove yourself</span>
                  ) : !account.isAdmin && !isAllowedSignupEmail(account.email) ? (
                    <span className={styles.actionNote}>Not a DLSU account</span>
                  ) : (
                    <button type="button" disabled={pendingId !== null}
                      aria-label={`${account.isAdmin ? "Remove admin access from" : "Make admin:"} ${label}`}
                      className={account.isAdmin ? styles.removeButton : styles.makeButton}
                      onClick={() => void changeAdmin(account, !account.isAdmin)}>
                      {pendingId === account.id ? "Saving…" : account.isAdmin ? "Remove admin" : "Make admin"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={styles.notice}>{query.trim() ? "No accounts match your search." : "No accounts yet."}</p>
        ))}
      </details>
    </section>
  );
}
