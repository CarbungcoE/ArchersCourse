import Link from "next/link";
import Image from "next/image";
import { HomeIcon, HomePopover, type HomeIconName } from "./home-controls";
import type { AccountPresentation } from "./account-presentation";
import type { HomePage, HomeRoleState } from "./home-role";
import styles from "./home.module.css";

const navigation: readonly { label: string; icon: HomeIconName; href: string; page: HomePage }[] = [
  { label: "Courses", icon: "book", href: "/courses", page: "courses" },
  { label: "Add a Course", icon: "plus", href: "/courses/add-course", page: "add-course" },
];

export function HomeSidebar({ role, onNavigate, activePage, account, onSignOut, signOutError }: {
  role: HomeRoleState;
  onNavigate?: () => void;
  activePage: HomePage;
  account: AccountPresentation | null;
  onSignOut: () => void;
  signOutError: string | null;
}) {
  return (
    <div className={styles.sidebarContent}>
      <div>
        <div className={styles.compose}>
          <Link href="/courses/new-review" aria-current={activePage === "new-review" ? "page" : undefined}
            className={`${styles.action} ${styles.primary}`} onClick={onNavigate}>
            <HomeIcon name="plus" />
            <span>New Course Review</span>
          </Link>
        </div>
        <nav aria-label="Main navigation" className={styles.navigation}>
          <Link href="/home" aria-current={activePage === "home" ? "page" : undefined}
            className={`${styles.action} ${activePage === "home" ? styles.outline : styles.ghost}`} onClick={onNavigate}>
            <HomeIcon name="home" />
            <span>Home</span>
          </Link>
          {navigation.map(({ label, icon, href, page }) => (
            <Link key={label} href={href} aria-current={activePage === page ? "page" : undefined}
              className={`${styles.action} ${activePage === page ? styles.outline : styles.ghost}`} onClick={onNavigate}>
              <HomeIcon name={icon} />
              <span>{label}</span>
            </Link>
          ))}
          {role === "admin" ? (
            <Link href="/admin" aria-current={activePage === "admin" ? "page" : undefined}
              className={`${styles.action} ${activePage === "admin" ? styles.outline : styles.ghost}`} onClick={onNavigate}>
              <HomeIcon name="list" />
              <span>Admin Management</span>
            </Link>
          ) : role === "loading" ? (
            <span className={styles.adminRolePlaceholder} aria-hidden="true" />
          ) : null}
        </nav>
      </div>
      <div className={styles.profile}>
        <HomePopover label={`Account menu for ${account?.displayName ?? "Account"}`}
          triggerClassName={styles.profileTrigger}
          trigger={
            <>
              <span className={styles.avatar} aria-hidden="true">
                {account?.avatarUrl ? (
                  <Image src={account.avatarUrl} alt="" width={52} height={52} unoptimized className={styles.avatarImage} />
                ) : (
                  <span className={styles.avatarFallback}>
                    {(account?.displayName ?? "A").split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")}
                  </span>
                )}
              </span>
              <span className={styles.profileName} title={account?.displayName ?? "Account"}>
                {account?.displayName ?? "Account"}
              </span>
              <HomeIcon name="chevron" className={styles.profileChevron} />
            </>
          }>
          <div className={styles.accountMenu}>
            <div className={styles.accountDetails}>
              <strong>{account?.displayName ?? "Account"}</strong>
              {account?.email && <span>{account.email}</span>}
            </div>
            {signOutError && <p role="alert" className={styles.signOutError}>{signOutError}</p>}
            <button type="button" className={styles.signOutButton} onClick={onSignOut}>Sign out</button>
          </div>
        </HomePopover>
      </div>
    </div>
  );
}
