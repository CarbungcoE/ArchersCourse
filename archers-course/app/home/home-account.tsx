"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Review } from "@/data/mock-reviews";
import { basePath } from "@/utils/deployment";
import { createClient } from "@/utils/supabase/client";
import { getAccountPresentation, type AccountPresentation } from "./account-presentation";
import HomeFeed from "./home-feed";
import { getHomeRole, type HomePage, type HomeRole } from "./home-role";

export default function HomeAccount({ reviews, allowAnonymousPreview, activePage = "home", children }: {
  reviews: readonly Review[];
  allowAnonymousPreview: boolean;
  activePage?: HomePage;
  children?: ReactNode;
}) {
  const [role, setRole] = useState<HomeRole>("user");
  const [account, setAccount] = useState<AccountPresentation | null>(null);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  useEffect(() => {
    function handleSignedOut() {
      setAccount(null);
      setRole("user");
      if (!allowAnonymousPreview) window.location.replace(`${basePath}/`);
    }

    const supabase = createClient();
    if (!supabase) {
      handleSignedOut();
      return;
    }

    let verification = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentVerification = ++verification;
      clearTimeout(timer);
      setRole("user");
      setAccount(null);

      if (!session) {
        handleSignedOut();
        return;
      }

      setSignOutError(null);
      // Let Supabase finish notifying its subscribers before making another auth call.
      timer = setTimeout(async () => {
        try {
          const { data, error } = await supabase.auth.getUser(session.access_token);
          if (currentVerification === verification && !error && data.user?.id === session.user.id) {
            setRole(getHomeRole(data.user));
            setAccount(getAccountPresentation(data.user));
          }
        } catch (error) {
          console.error("Unable to verify the signed-in account.", error);
        }
      }, 0);
    });

    return () => {
      verification += 1;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [allowAnonymousPreview]);

  async function signOut() {
    const supabase = createClient();
    if (!supabase) {
      setSignOutError("Sign out is unavailable because Supabase is not configured.");
      return;
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Sign out failed:", error.message);
        setSignOutError("Unable to sign out. Please try again.");
        return;
      }

      window.location.replace(`${basePath}/`);
    } catch (error) {
      console.error("Sign out failed.", error);
      setSignOutError("Unable to sign out. Please try again.");
    }
  }

  return (
    <HomeFeed reviews={reviews} role={role} activePage={activePage} account={account}
      signOut={signOut} signOutError={signOutError}>
      {children}
    </HomeFeed>
  );
}
