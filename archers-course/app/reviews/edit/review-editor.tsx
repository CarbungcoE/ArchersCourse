"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useContext, useEffect, useRef, useState, type FormEvent } from "react";
import DifficultySelect from "@/app/courses/new-review/difficulty-select";
import { ReviewViewer } from "@/app/home/review-viewer";
import { HomeIcon } from "@/app/home/home-controls";
import { loadReviewForEdit, saveReviewEdits } from "@/data/edit-review.client";
import { reviewHref } from "@/utils/detail-links";
import { basePath } from "@/utils/deployment";
import styles from "@/app/courses/courses.module.css";

type LoadedReview = Awaited<ReturnType<typeof loadReviewForEdit>>;

function EditForm({ loaded, userId }: { loaded: LoadedReview; userId: string }) {
  const { review, courseCode, college } = loaded;
  const [body, setBody] = useState(review.body);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const detail = reviewHref(review.id);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const fields = new FormData(event.currentTarget);
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      await saveReviewEdits(review.id, userId, {
        title: String(fields.get("title") ?? ""), body,
        tags: String(fields.get("tags") ?? ""), difficulty: String(fields.get("difficulty") ?? ""), workload: String(fields.get("workload") ?? ""),
      });
      window.location.replace(basePath + detail);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save changes. Please try again.");
      busy.current = false;
      setSaving(false);
    }
  }

  return <section className={styles.formPage} aria-labelledby="edit-review-heading">
    <h1 id="edit-review-heading" className={styles.pageTitle}>Edit review</h1>
    <form onSubmit={submit} className={styles.formCard} aria-busy={saving}>
      <dl className={styles.reviewContext}>
        <dt><HomeIcon name="lock" /> Course</dt>
        <dd>{courseCode && courseCode !== review.course ? courseCode + " · " : ""}{review.course}</dd>
        <dt><HomeIcon name="lock" /> College</dt><dd>{college}</dd>
      </dl>
      <label className={styles.field}>Review title
        <input name="title" defaultValue={review.title} maxLength={120} required readOnly={saving} />
      </label>
      <label className={`${styles.field} ${styles.fullField}`}>Review body
        <textarea name="body" required maxLength={2048} readOnly={saving} value={body}
          onChange={event => setBody(event.target.value)} aria-describedby="edit-body-count" />
        <span id="edit-body-count" className={styles.characterCount}>{body.length.toLocaleString("en-US")} / 2,048 characters</span>
      </label>
      <div className={styles.reviewMetaFields}>
        <label className={styles.field}>Tags
          <input name="tags" defaultValue={review.tags.join(", ")} readOnly={saving} />
        </label>
        <DifficultySelect initialValue={review.difficulty} disabled={saving} />
        <DifficultySelect initialValue={review.workload ?? 1} disabled={saving} label="Workload Rating" name="workload" />
      </div>
      {error && <p role="alert" className={styles.formNotice}>{error}</p>}
      <div className={`${styles.formActions} ${styles.editActions}`}>
        <Link href={detail} aria-disabled={saving} onClick={event => { if (busy.current) event.preventDefault(); }}
          className={styles.cancelButton}>Cancel</Link>
        <button type="submit" className={styles.submitButton} disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  </section>;
}

function EditorLoader({ id, userId }: { id: string; userId: string }) {
  const [loaded, setLoaded] = useState<LoadedReview | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    loadReviewForEdit(id, userId).then(value => {
      if (active) setLoaded(value);
    }).catch(cause => {
      if (active) setError(cause instanceof Error ? cause.message : "Unable to load the review.");
    });
    return () => { active = false; };
  }, [id, userId]);
  if (error) return <div><p role="alert">{error}</p><Link href="/my-reviews/">Back to My Reviews</Link></div>;
  if (!loaded) return <p role="status">Loading review…</p>;
  return <EditForm loaded={loaded} userId={userId} />;
}

export default function ReviewEditor() {
  const id = useSearchParams().get("id") ?? "";
  const { userId } = useContext(ReviewViewer);
  if (!userId) return <p role="status">Checking your session…</p>;
  return <EditorLoader key={`${userId}-${id}`} id={id} userId={userId} />;
}
