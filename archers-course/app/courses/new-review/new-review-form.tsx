"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { loadReviewOptions } from "@/data/review-options.client";
import { coursesForCollege, selectReviewCollege, selectReviewCourse, type ReviewCollegeOption, type ReviewCourseOption, type ReviewSelection } from "@/data/review-options";
import { HomeIcon } from "../../home/home-controls";
import styles from "../courses.module.css";
import DifficultySelect from "./difficulty-select";




export default function NewReviewForm() {
  const [submitted, setSubmitted] = useState(false);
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <section className={styles.formPage} aria-labelledby="review-heading">
      <h1 id="review-heading" className={styles.pageTitle}>Create Course Review</h1>
      <form className={styles.formCard} onSubmit={handleSubmit} onChange={() => setSubmitted(false)}>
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
              disabled={loadingOptions || Boolean(optionsError) || visibleCourses.length === 0}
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
            <input name="title" type="text" placeholder="Set Review Title" required />
          </label>
        </div>

        <div className={styles.reviewMetaFields}>
          <label className={styles.field}>
            <span>College</span>
            <select name="college" required value={selection.collegeId}
              disabled={loadingOptions || Boolean(optionsError) || colleges.length === 0}
              onChange={(event) => setSelection((current) => selectReviewCollege(courses, current, event.target.value))}>
              <option value="">{loadingOptions ? "Loading colleges…" : "All Colleges / Choose College"}</option>
              {colleges.map((college) => <option key={college.id} value={college.id}>{college.college_name}</option>)}
            </select>
          </label>
          <DifficultySelect />
        </div>

        <label className={`${styles.field} ${styles.fullField}`}>
          <span>Review</span>
          <textarea name="review" placeholder="What do you wanna let others know?" required />
        </label>
        <label className={`${styles.field} ${styles.fullField}`}>
          <span>Tags</span>
          <input name="tags" type="text" placeholder="#Example_tag, #example_tag_2" />
        </label>

        <div className={styles.formActions}>
          <Link href="/courses" className={styles.cancelButton}>Cancel</Link>
          <button type="submit" disabled={loadingOptions || Boolean(optionsError) || !selection.courseId || !selection.collegeId} className={styles.submitButton}>
            <HomeIcon name="plus" />
            Create Review
          </button>
        </div>
        {submitted && (
          <p className={styles.formNotice} role="status" aria-live="polite">
            Demo only: this review has not been submitted or saved.
          </p>
        )}
      </form>
    </section>
  );
}
