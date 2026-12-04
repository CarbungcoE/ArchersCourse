"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { loadProfileDetails, needsProfileDetails, saveProfileDetails, type ProfileDetails, type College, type ProfileInput } from "@/data/profile-details.client";
import styles from "./profile-completion.module.css";

export default function ProfileCompletion({ userId, signOut, signOutError, onProfile }: { onProfile: (userId: string, details: ProfileDetails) => void; userId: string; signOut: () => Promise<void>; signOutError: string | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<"loading" | "required" | "complete" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [colleges, setColleges] = useState<College[]>([]);
  const [input, setInput] = useState<ProfileInput>({ collegeId: "", degree: "", yearLevel: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    loadProfileDetails(userId).then(({ profile, colleges }) => {
      if (!active) return;
      onProfile(userId, profile);
      setColleges(colleges);
      setInput({ collegeId: profile.college_id?.toString() ?? "", degree: profile.degree ?? "", yearLevel: profile.year_level?.toString() ?? "" });
      setStatus(needsProfileDetails(profile) ? "required" : "complete");
    }).catch(() => {
      if (!active) return;
      setError("We couldn't load your profile details. Please try again.");
      setStatus("error");
    });
    return () => { active = false; };
  }, [userId, attempt, onProfile]);

  useEffect(() => {
    const element = dialog.current;
    if (status === "required" || status === "error") element?.showModal();
    else element?.close();
    return () => element?.close();
  }, [status]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const saved = await saveProfileDetails(userId, input, colleges);
      onProfile(userId, saved);
      setStatus("complete");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save your profile. Please try again.");
    } finally { setSaving(false); }
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="profile-completion-title"
      aria-describedby="profile-completion-description" onCancel={(event) => event.preventDefault()}>
      <h2 id="profile-completion-title">Complete your profile</h2>
      <p id="profile-completion-description">Tell us a little about your studies to get started.</p>
      {signOutError && <p className={styles.error} role="alert">{signOutError}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {status === "error" ? (
        <button className={styles.primary} type="button" onClick={() => { setError(""); setStatus("loading"); setAttempt((value) => value + 1); }}>Try again</button>
      ) : (
        <form onSubmit={submit}>
          <fieldset disabled={saving}>
            <label htmlFor="profile-college">College</label>
            <select id="profile-college" required value={input.collegeId} onChange={(event) => setInput({ ...input, collegeId: event.target.value })}>
              <option value="" disabled>Select your college</option>
              {colleges.map((college) => <option key={college.id} value={college.id}>{college.college_name}</option>)}
            </select>
            <label htmlFor="profile-degree">Degree</label>
            <input id="profile-degree" required maxLength={50} value={input.degree}
              placeholder="BS Computer Science Major in Software Technology"
              onChange={(event) => setInput({ ...input, degree: event.target.value })} />
            <label htmlFor="profile-year">Year level</label>
            <input id="profile-year" type="text" inputMode="numeric" pattern="[0-9]+" required
              placeholder="123, 124, 1xx" value={input.yearLevel}
              onChange={(event) => setInput({ ...input, yearLevel: event.target.value })} />
            <button className={styles.primary} type="submit">{saving ? "Saving…" : "Save and continue"}</button>
          </fieldset>
        </form>
      )}
      <button className={styles.signOut} type="button" disabled={saving} onClick={() => void signOut()}>Sign out</button>
    </dialog>
  );
}

