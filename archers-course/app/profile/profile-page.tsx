"use client";

import { useContext, useEffect, useState, type FormEvent } from "react";
import { getAccountPresentation, type AccountPresentation } from "@/app/home/account-presentation";
import ProfileAvatar from "@/app/home/profile-avatar";
import HomeReviews from "@/app/home/home-reviews";
import { ProfileUpdaterContext } from "@/app/home/profile-updater";
import { ReviewViewer } from "@/app/home/review-viewer";
import {
  loadProfileDetails, profileSubtitle, saveProfileDetails, type College, type ProfileDetails, type ProfileInput,
} from "@/data/profile-details.client";
import { createClient } from "@/utils/supabase/client";
import styles from "./profile.module.css";

type ProfilePageState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; profile: ProfileDetails; colleges: readonly College[]; account: AccountPresentation };

function toInput(profile: ProfileDetails, colleges: readonly College[]): ProfileInput {
  const collegeExists = colleges.some((college) => college.id === profile.college_id);
  return {
    collegeId: collegeExists ? String(profile.college_id) : "",
    degree: profile.degree ?? "",
    yearLevel: profile.year_level?.toString() ?? "",
  };
}

export default function ProfilePage() {
  const { userId } = useContext(ReviewViewer);
  const updateSidebarProfile = useContext(ProfileUpdaterContext);
  const [page, setPage] = useState<ProfilePageState>({ status: "loading" });
  const [input, setInput] = useState<ProfileInput>({ collegeId: "", degree: "", yearLevel: "" });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

  useEffect(() => {
    if (!userId) return;
    const activeUserId = userId;
    let active = true;

    async function load() {
      const supabase = createClient();
      if (!supabase) throw new Error("Profile details are unavailable. Please try again.");
      const [details, userResult] = await Promise.all([
        loadProfileDetails(activeUserId, true),
        supabase.auth.getUser(),
      ]);
      if (userResult.error || !userResult.data.user || userResult.data.user.id !== activeUserId) {
        throw new Error("Unable to verify your account. Please refresh the page.");
      }

      const profile = {
        ...details.profile,
        year_level: details.profile.year_level,
      };
      if (active) {
        setPage({
          status: "ready",
          profile,
          colleges: details.colleges,
          account: getAccountPresentation(userResult.data.user),
        });
        setInput(toInput(profile, details.colleges));
        updateSidebarProfile?.(activeUserId, profile);
      }
    }

    load().catch((error: unknown) => {
      console.error("Unable to load profile page.", error);
      if (active) setPage({
        status: "error",
        message: error instanceof Error ? error.message : "Unable to load your profile. Please try again.",
      });
    });

    return () => { active = false; };
  }, [userId, updateSidebarProfile]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || page.status !== "ready") return;
    setSaving(true);
    setNotice(null);
    try {
      const profile = await saveProfileDetails(userId, input, page.colleges);
      setPage({ ...page, profile });
      setInput(toInput(profile, page.colleges));
      updateSidebarProfile?.(userId, profile);
      setEditing(false);
      setNotice({ text: "Profile changes saved.", error: false });
    } catch (error) {
      setNotice({
        text: error instanceof Error ? error.message : "Unable to save your profile. Please try again.",
        error: true,
      });
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    if (page.status !== "ready") return;
    setInput(toInput(page.profile, page.colleges));
    setNotice(null);
  }

  if (page.status === "loading") return <p role="status">Loading your profile…</p>;
  if (page.status === "error") return <p role="alert" className={styles.error}>{page.message}</p>;

  const college = page.colleges.find((option) => option.id === page.profile.college_id)?.college_name ?? "";
  const subtitle = profileSubtitle(page.profile);
  const batch = subtitle.split(" · ")[0] ?? "";

  return (
    <section className={styles.profilePage} aria-labelledby="profile-name">
      <header className={styles.profileSummary}>
        <ProfileAvatar name={page.account.displayName} url={page.account.avatarUrl} large />
        <div className={styles.profileIdentity}>
          <h1 id="profile-name">{page.account.displayName}</h1>
          <p className={styles.profileMeta}>
            {batch && <span>{batch}</span>}
            {batch && college && <span aria-hidden="true">|</span>}
            {college && <span>{college}</span>}
          </p>
          {page.profile.degree && <p className={styles.profileCourse}>{page.profile.degree}</p>}
          {!editing && (
            <button type="button" className={styles.editButton}
              onClick={() => { setInput(toInput(page.profile, page.colleges)); setNotice(null); setEditing(true); }}>
              Edit Profile
            </button>
          )}
        </div>
      </header>

      {notice && <p className={notice.error ? styles.error : styles.notice} role={notice.error ? "alert" : "status"}>{notice.text}</p>}

      {editing && (
        <form className={styles.profileForm} aria-label="Edit profile" onSubmit={(event) => void submit(event)}>
          <fieldset disabled={saving}>
            <label htmlFor="edit-profile-college">College</label>
            <p id="edit-profile-college-description" className={styles.fieldDescription}>
              Select what college you are currently enrolled at.
            </p>
            <select id="edit-profile-college" aria-describedby="edit-profile-college-description" required value={input.collegeId}
              onChange={(event) => setInput({ ...input, collegeId: event.target.value })}>
              <option value="" disabled>Select your college</option>
              {page.colleges.map((option) => (
                <option key={option.id} value={option.id}>{option.college_name}</option>
              ))}
            </select>

            <label htmlFor="edit-profile-course">Course</label>
            <p id="edit-profile-course-description" className={styles.fieldDescription}>
              Provide your full course name that is seen on your flowchart.
            </p>
            <input id="edit-profile-course" aria-describedby="edit-profile-course-description" required maxLength={50} value={input.degree}
              onChange={(event) => setInput({ ...input, degree: event.target.value })} />

            <label htmlFor="edit-profile-batch">Batch ID Number</label>
            <p id="edit-profile-batch-description" className={styles.fieldDescription}>
              Provide your batch ID number (ex. 121)
            </p>
            <input id="edit-profile-batch" aria-describedby="edit-profile-batch-description"
              type="text" inputMode="numeric" pattern="[0-9]{3}" maxLength={3} required value={input.yearLevel}
              onChange={(event) => setInput({ ...input, yearLevel: event.target.value })} />

            <div className={styles.formActions}>
              <button type="submit" className={styles.saveButton}>{saving ? "Saving…" : "Save Changes"}</button>
              <button type="button" className={styles.resetButton} onClick={reset}>Reset</button>
            </div>
          </fieldset>
        </form>
      )}

      <section className={styles.reviewsSection} aria-labelledby="profile-reviews-heading">
        <h2 id="profile-reviews-heading">Reviews made:</h2>
        <HomeReviews initialReviews={[]} authorId={userId} />
      </section>
    </section>
  );
}
