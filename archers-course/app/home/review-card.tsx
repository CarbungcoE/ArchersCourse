"use client";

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
        <HomePopover label={`Options for ${review.title}`} trigger={<HomeIcon name="ellipsis" />}
          triggerClassName={`${styles.iconButton} ${styles.reviewOptions}`}>
          <p className={styles.reviewOptionsMessage}>Review actions are unavailable.</p>
        </HomePopover>
      </header>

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
