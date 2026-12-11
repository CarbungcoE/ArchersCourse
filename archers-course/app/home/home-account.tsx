"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Review } from "@/data/mock-reviews";
import { basePath } from "@/utils/deployment";
import { createClient } from "@/utils/supabase/client";
import { getAccountPresentation, type AccountPresentation } from "./account-presentation";
import { profileSubtitle, type ProfileDetails } from "@/data/profile-details.client";
import HomeFeed from "./home-feed";
import ProfileCompletion from "./profile-completion";
import { ProfileUpdaterContext } from "./profile-updater";
import { getHomeRole, type HomePage, type HomeRoleState } from "./home-role";
export default function HomeAccount({
  reviews,
  allowAnonymousPreview,
  activePage = "home",
  initialRole,
  initialAccount,
  initialUserId,
  children,
}: {
  reviews: readonly Review[];
  allowAnonymousPreview: boolean;
  activePage?: HomePage;
  initialRole: HomeRoleState;
  initialAccount: AccountPresentation | null;
  initialUserId: string | null;
  children?: ReactNode;
}) {
  const [role, setRole] = useState<HomeRoleState>(initialRole);
  const [account, setAccount] = useState<AccountPresentation | null>(initialAccount);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [sidebarProfile, setSidebarProfile] = useState<{ userId: string; subtitle: string } | null>(null);
  const updateSidebarProfile = useCallback((userId: string, profile: ProfileDetails) => {
    setSidebarProfile({ userId, subtitle: profileSubtitle(profile) });
  }, []);
  const verifiedUserId = useRef(initialUserId);
  const [profileUserId, setProfileUserId] = useState(initialUserId);

  useEffect(() => {
    function handleSignedOut() {
      setAccount(null);
      setRole("user");
      verifiedUserId.current = null;
      setProfileUserId(null);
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

      if (!session) {
        handleSignedOut();
        return;
      }

      const identityChanged = session.user.id !== verifiedUserId.current;
      if (identityChanged) {
        setProfileUserId(null);
        setRole("loading");
        setAccount(null);
      }
      setSignOutError(null);
      // Let Supabase finish notifying its subscribers before making another auth call.
      timer = setTimeout(async () => {
        try {
          const { data, error } = await supabase.auth.getUser(session.access_token);
          if (currentVerification === verification && !error && data.user?.id === session.user.id) {
            setRole(getHomeRole(data.user));
            setAccount(getAccountPresentation(data.user));
            verifiedUserId.current = data.user.id;
            setProfileUserId(data.user.id);
          } else if (
            currentVerification === verification &&
            (identityChanged || (data.user !== null && data.user.id !== session.user.id))
          ) {
            if (error) console.error("Unable to verify the signed-in account.", error.message);
            setRole("user");
            setAccount(null);
            verifiedUserId.current = null;
            setProfileUserId(null);
          } else if (currentVerification === verification && error) {
            console.error("Unable to refresh the verified account role.", error.message);
          }
        } catch (error) {
          console.error("Unable to verify the signed-in account.", error);
          if (currentVerification === verification && identityChanged) {
            setRole("user");
            setAccount(null);
            verifiedUserId.current = null;
            setProfileUserId(null);
          }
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
    <>
      <ProfileUpdaterContext.Provider value={updateSidebarProfile}>
        <HomeFeed key={`feed-${profileUserId ?? "signed-out"}`} reviews={reviews} userId={profileUserId} role={role} activePage={activePage}
          account={account && sidebarProfile && sidebarProfile.userId === profileUserId ? { ...account, subtitle: sidebarProfile.subtitle } : account}
          signOut={signOut} signOutError={signOutError}>
          {children}
        </HomeFeed>
        {profileUserId && <ProfileCompletion key={`profile-${profileUserId}`} userId={profileUserId} onProfile={updateSidebarProfile} signOut={signOut} signOutError={signOutError} />}
      </ProfileUpdaterContext.Provider>
    </>
  );
}


