"use client";

import { useContext, useRef, useState } from "react";
import { ReviewViewer } from "./review-viewer";
import { deleteReview } from "@/data/reviews.client";
import { basePath } from "@/utils/deployment";
import Link from "next/link";
import ProfileAvatar from "./profile-avatar";
import { courseHref, reviewHref } from "@/utils/detail-links";
import type { Review } from "@/data/mock-reviews";
import { DemoBadge } from "../components/demo-badge";
import { HomeIcon, HomePopover } from "./home-controls";
import styles from "./home.module.css";

const formatDate = new Intl.DateTimeFormat("en-US", {
  month: "2-digit",
  day: "2-digit",
  year: "2-digit",
  timeZone: "UTC",
});

export function ReviewCard({ review, voted, onVote, voteCount = review.upvotes, voteDisabled = false, votePending = false, voteTitle, linkToReview = true, fullBody = false }: {
  review: Review;
  voted: boolean;
  onVote?: () => void;
  voteCount?: number;
  voteDisabled?: boolean;
  votePending?: boolean;
  voteTitle?: string;
  linkToReview?: boolean;
  fullBody?: boolean;
}) {
  const { userId, isAdmin } = useContext(ReviewViewer);
  const owner = Boolean(userId && userId === review.authorId && !review.isDemo);
  const canDelete = Boolean(userId && (owner || isAdmin) && /^[1-9]\d*$/.test(review.id));
  const dialog = useRef<HTMLDialogElement>(null);
  const optionsButton = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function removeReview() {
    if (!canDelete || busy.current) return;
    busy.current = true;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteReview(review.id);
      window.location.replace(`${basePath}/${owner ? "my-reviews" : "home"}/`);
    } catch {
      setDeleteError("Unable to delete this review. Refresh and try again.");
      busy.current = false;
      setDeleting(false);
    }
  }

  const titleId = `review-${review.id}`;

  return (
    <article aria-labelledby={titleId} className={`${styles.review} ${fullBody ? styles.reviewFull : styles.reviewPreview}`}
      data-demo={review.isDemo ? "true" : undefined}>
      {linkToReview && (
        <Link href={reviewHref(review.id)} className={styles.reviewCardLink}
          aria-label={`Read full review: ${review.title}`} />
      )}
      <header className={styles.reviewHeader}>
        <ProfileAvatar name={review.author} url={review.avatarUrl} />
        <div className={styles.byline}>
          <span className={styles.author} title={review.author}>{review.author}</span>
          <span className={styles.studentId}>{review.studentId}</span>
        </div>
        <time dateTime={review.date} className={styles.date}>{formatDate.format(new Date(review.date))}</time>
        {canDelete && <HomePopover buttonRef={optionsButton} label={`Options for ${review.title}`} trigger={<HomeIcon name="ellipsis" />}
          triggerClassName={`${styles.iconButton} ${styles.reviewOptions}`}>
          {owner && <Link href={`/reviews/edit/?id=${review.id}`} className={styles.editAction}>Edit review</Link>}
          <button type="button" className={styles.signOutButton} aria-haspopup="dialog" onClick={() => {
            setDeleteError(null);
            dialog.current?.showModal();
          }}>
            Delete review
          </button>
        </HomePopover>}
      </header>
      {canDelete && <dialog ref={dialog} className={styles.deleteDialog}
        aria-labelledby={titleId + "-delete"} aria-describedby={titleId + "-warning"}
        onClose={() => optionsButton.current?.focus()}
        onCancel={(event) => { if (busy.current) event.preventDefault(); }}>
        <span className={styles.trashBadge}><HomeIcon name="trash" /></span>
        <h2 id={titleId + "-delete"}>Delete review?</h2>
        <p id={titleId + "-warning"}>This review will be permanently deleted.</p>
        {deleteError && <p role="alert" className={styles.voteError}>{deleteError}</p>}
        <div className={styles.deleteButtons}>
          <button type="button" disabled={deleting} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="button" disabled={deleting} onClick={removeReview}>
            {deleting ? "Deleting…" : "Delete review"}
          </button>
        </div>
      </dialog>}

      <h2 id={titleId} className={styles.reviewHeading}>
        <Link href={courseHref(review.courseId)} className={`${styles.courseName} ${styles.courseLink}`}>
          {review.course}
        </Link>
        {review.isDemo && <DemoBadge />}
        {linkToReview ? (
          <Link href={reviewHref(review.id)} className={`${styles.reviewTitle} ${styles.courseLink}`}>
            {review.title}
          </Link>
        ) : (
          <span className={styles.reviewTitle}>{review.title}</span>
        )}
      </h2>

      <div className={styles.reviewMeta}>
        <span className={styles.courseType}><HomeIcon name="book" />{review.courseType}</span>
        <span className={styles.difficulty}><HomeIcon name="difficulty" />Difficulty Level <strong>{review.difficulty}/10</strong></span>
        {review.workload != null && <span className={styles.difficulty}><HomeIcon name="workload" />Workload Level <strong>{review.workload}/10</strong></span>}
      </div>

      <p className={styles.reviewBody}>{review.body}</p>

      <footer className={styles.reviewFooter}>
        {onVote && (
          <button type="button" className={styles.vote} aria-label={`${voted ? "Remove upvote from" : "Upvote"} ${review.title}, ${voteCount} ${voteCount === 1 ? "vote" : "votes"}`}
            aria-pressed={voted} aria-busy={votePending} disabled={voteDisabled} title={voteTitle} onClick={onVote}>
            <HomeIcon name="arrowUp" />
            <span>{voteCount} upvotes</span>
          </button>
        )}
        <div className={styles.tags}>
          <span>tags</span>
          <ul aria-label="Tags">{review.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
        </div>
      </footer>
    </article>
  );
}
