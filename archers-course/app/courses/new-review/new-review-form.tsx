"use client";

import Link from "next/link";
import { createReview } from "@/data/create-review.client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { loadReviewOptions } from "@/data/review-options.client";
import { coursesForCollege, selectReviewCollege, selectReviewCourse, type ReviewCollegeOption, type ReviewCourseOption, type ReviewSelection } from "@/data/review-options";
import { HomeIcon } from "../../home/home-controls";
import styles from "../courses.module.css";
import DifficultySelect from "./difficulty-select";

export default function NewReviewForm() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [reviewBody, setReviewBody] = useState("");
  const submitting = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [courses, setCourses] = useState<ReviewCourseOption[]>([]);
  const [colleges, setColleges] = useState<ReviewCollegeOption[]>([]);
  const [selection, setSelection] = useState<ReviewSelection>({ courseId: "", collegeId: "" });
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const visibleCourses = coursesForCollege(courses, selection.collegeId);

  useEffect(() => {
    let active = true;
    loadReviewOptions().then((options) => {
      if (!active) return;
      setCourses(options.courses);
      setColleges(options.colleges);
      setLoadingOptions(false);
    }).catch((error: unknown) => {
      if (!active) return;
      setOptionsError(error instanceof Error ? error.message : "Unable to load course options.");
      setLoadingOptions(false);
    });
    return () => { active = false; };
  }, [loadAttempt]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const fields = new FormData(event.currentTarget);
    submitting.current = true;
    setSaving(true);
    setSubmitError(null);
    try {
      await createReview({
        courseId: selection.courseId, collegeId: selection.collegeId,
        title: String(fields.get("title") ?? ""), body: String(fields.get("review") ?? ""),
        difficulty: String(fields.get("difficulty") ?? ""), workload: String(fields.get("workload") ?? ""), tags: String(fields.get("tags") ?? ""),
      });
      // Home reloads its feed from Supabase, including in static Pages builds.
      router.push("/home/");
      router.refresh();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to save your review. Please try again.");
      submitting.current = false;
      setSaving(false);
    }
  }
  return (
    <section className={styles.formPage} aria-labelledby="review-heading">
      <h1 id="review-heading" className={styles.pageTitle}>Create Course Review</h1>
      <form className={styles.formCard} onSubmit={handleSubmit} aria-busy={saving} onChange={() => setSubmitError(null)}>
        {optionsError && (
          <div role="alert" className={styles.formNotice}>
            <p>{optionsError}</p>
            <button type="button" className={styles.cancelButton} onClick={() => {
              setOptionsError(null);
              setLoadingOptions(true);
              setLoadAttempt((attempt) => attempt + 1);
            }}>Retry</button>
          </div>
        )}
        {!loadingOptions && !optionsError && !visibleCourses.length && (
          <p role="status" className={styles.formNotice}>
            {selection.collegeId ? "No courses are available for this college. Choose another college." : "No courses are available yet."}
          </p>
        )}
        <div className={styles.reviewTopFields}>
          <label className={styles.field}>
            <span>Course Name</span>
            <select name="course" required value={selection.courseId}
              disabled={saving || loadingOptions || Boolean(optionsError) || visibleCourses.length === 0}
              onChange={(event) => setSelection(selectReviewCourse(courses, event.target.value))}>
              <option value="" disabled>{loadingOptions ? "Loading courses…" : visibleCourses.length ? "Choose a Course" : "No courses available"}</option>
              {visibleCourses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.course_code}{course.course_name !== course.course_code ? ` — ${course.course_name}` : ""}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>Review Title</span>
            <input name="title" type="text" maxLength={120} readOnly={saving} placeholder="Set Review Title" required />
          </label>
        </div>

        <div className={styles.reviewMetaFields}>
          <label className={styles.field}>
            <span>College</span>
            <select name="college" required value={selection.collegeId}
              disabled={saving || loadingOptions || Boolean(optionsError) || colleges.length === 0}
              onChange={(event) => setSelection((current) => selectReviewCollege(courses, current, event.target.value))}>
              <option value="">{loadingOptions ? "Loading colleges…" : "All Colleges / Choose College"}</option>
              {colleges.map((college) => <option key={college.id} value={college.id}>{college.college_name}</option>)}
            </select>
          </label>
          <DifficultySelect disabled={saving} />
          <DifficultySelect disabled={saving} label="Workload Rating" name="workload" />
        </div>

        <label className={`${styles.field} ${styles.fullField}`}>
          <span>Review</span>
          <textarea maxLength={2048} readOnly={saving} name="review" value={reviewBody}
            onChange={(event) => setReviewBody(event.target.value)} aria-describedby="review-body-count"
            placeholder="What do you wanna let others know?" required />
          <span id="review-body-count" className={styles.characterCount}>{reviewBody.length.toLocaleString("en-US")} / 2,048 characters</span>
        </label>
        <label className={`${styles.field} ${styles.fullField}`}>
          <span>Tags</span>
          <input readOnly={saving} name="tags" type="text" placeholder="#Example_tag, #example_tag_2" />
        </label>

        <div className={styles.formActions}>
          <Link href="/courses" className={styles.cancelButton}>Cancel</Link>
          <button type="submit" disabled={saving || loadingOptions || Boolean(optionsError) || !selection.courseId || !selection.collegeId} className={styles.submitButton}>
            <HomeIcon name="plus" />
            {saving ? "Saving…" : "Create Review"}
          </button>
        </div>
        {submitError && (
          <p className={styles.formNotice} role="alert">
            {submitError}
          </p>
        )}
      </form>
    </section>
  );
}
