"use client";

import Image from "next/image";
import { createContext, useContext, useId, useRef, useState, type ReactNode } from "react";
import type { Review } from "@/data/mock-reviews";
import { basePath } from "@/utils/deployment";
import HomeReviews from "./home-reviews";
import { HomeIcon } from "./home-controls";
import type { AccountPresentation } from "./account-presentation";
import type { HomePage, HomeRoleState } from "./home-role";
import { HomeSidebar } from "./home-sidebar";
import styles from "./home.module.css";


import { ReviewViewer } from "./review-viewer";

const HomeSearchContext = createContext<{ query: string; setQuery: (query: string) => void } | null>(null);

export function useHomeSearch() {
  const search = useContext(HomeSearchContext);
  if (!search) throw new Error("useHomeSearch must be used within the home page shell.");
  return search;
}

export default function HomeFeed({
  reviews,
  role,
  activePage = "home",
  userId = null,
  account,
  signOut,
  signOutError,
  children,
}: {
  reviews: readonly Review[];
  role: HomeRoleState;
  activePage?: HomePage;
  userId?: string | null;
  account: AccountPresentation | null;
  signOut: () => void;
  signOutError: string | null;
  children?: ReactNode;
}) {
  const [search, setSearch] = useState("");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const drawerId = useId();


  function openDrawer() {
    drawer.current?.showModal();
    setDrawerOpen(true);
  }

  function closeDrawer() {
    drawer.current?.close();
  }

  return (
    <ReviewViewer.Provider value={{ userId, isAdmin: role === "admin" }}>
    <HomeSearchContext.Provider value={{ query: search, setQuery: setSearch }}>
      <div className={styles.shell}>
        <header className={styles.topBar}>
          <div className={styles.brand}>
            <button type="button" className={`${styles.iconButton} ${styles.drawerTrigger}`} aria-label="Open navigation"
              aria-controls={drawerId} aria-expanded={drawerOpen} onClick={openDrawer}>
              <HomeIcon name="menu" />
            </button>
            <Image src={`${basePath}/login/brand-book.svg`} width={50} height={50} alt="" />
            <span>ArchersCourse Premium</span>
          </div>
          <div className={styles.search} role="search">
            <HomeIcon name="search" />
            <input type="search" aria-label="Search ArchersCourse" placeholder="Search ArchersCourse"
              value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
        </header>

        <aside className={styles.desktopSidebar}>
          <HomeSidebar role={role} activePage={activePage} account={account}
            onSignOut={signOut} signOutError={signOutError} />
        </aside>

        <main className={styles.feed}>
          {children ?? (account && (activePage !== "my-reviews" || userId) ? <HomeReviews initialReviews={reviews} authorId={activePage === "my-reviews" ? userId : null} /> : <p role="status" className={styles.empty}>Checking your session…</p>)}
        </main>

        <dialog id={drawerId} ref={drawer} aria-label="Navigation" className={styles.drawer}
          onClose={() => setDrawerOpen(false)} onClick={(event) => {
            if (event.target === event.currentTarget) closeDrawer();
          }}>
          <div className={styles.drawerInner}>
            <button type="button" className={`${styles.iconButton} ${styles.drawerClose}`} aria-label="Close navigation" onClick={closeDrawer}>
              <HomeIcon name="close" />
            </button>
            <HomeSidebar role={role} activePage={activePage} onNavigate={closeDrawer}
              account={account} onSignOut={signOut} signOutError={signOutError} />
          </div>
        </dialog>
      </div>
    </HomeSearchContext.Provider>
    </ReviewViewer.Provider>
  );
}
