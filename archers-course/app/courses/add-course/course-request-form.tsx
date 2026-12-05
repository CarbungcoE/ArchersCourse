"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { College } from "@/data/profile-details.client";
import { createClient } from "@/utils/supabase/client";
import { HomeIcon } from "../../home/home-controls";
import {
  mapMyCourseRequestRow, myRequestColumns, readCourseRequest, statusDescriptions, type MyCourseRequest,
} from "./course-request";
import styles from "../courses.module.css";

type Notice = { text: string; isError: boolean };

const unavailable = "Course requests are unavailable because Supabase isn't configured for this deployment.";

export default function CourseRequestForm() {
  const [colleges, setColleges] = useState<readonly College[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [myRequests, setMyRequests] = useState<readonly MyCourseRequest[] | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    if (!supabase) return; // submitting shows the "unavailable" notice

    supabase.from("colleges").select("id, college_name").order("college_name").then(({ data, error }) => {
      if (!active) return;
      if (error) setNotice({ text: "Unable to load colleges. Please reload the page.", isError: true });
      else setColleges(data);
    });

    (async () => {
      const { data: claims } = await supabase.auth.getClaims();
      const userId = claims?.claims.sub;
      if (!userId) return;
      // Admins can read every request, so filter to this user's own.
      const { data, error } = await supabase.from("course_requests").select(myRequestColumns)
        .eq("user_id", userId).order("created_at", { ascending: false });
      if (!active) return;
      if (error) console.error("Unable to load your course requests.", error);
      setMyRequests(error ? null : data.map(mapMyCourseRequestRow));
    })().catch((error: unknown) => console.error("Unable to load your course requests.", error));

    return () => { active = false; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const supabase = createClient();
    if (!supabase) {
      setNotice({ text: unavailable, isError: true });
      return;
    }

    setSubmitting(true);
    setNotice(null);
    try {
      const { data: claims } = await supabase.auth.getClaims();
      const userId = claims?.claims.sub;
      if (!userId) {
        setNotice({ text: "Please sign in again to submit a request.", isError: true });
        return;
      }

      const { data, error } = await supabase.from("course_requests").insert({
        user_id: userId,
        ...readCourseRequest(new FormData(form)),
      }).select(myRequestColumns).single();
      if (error) {
        console.error("Unable to submit course request.", error);
        setNotice({ text: "Unable to submit the request. Please check the details and try again.", isError: true });
        return;
      }

      form.reset();
      setMyRequests((current) => [mapMyCourseRequestRow(data), ...(current ?? [])]);
      setNotice({ text: "Request submitted. An admin will review it before the course is added.", isError: false });
    } catch (error) {
      console.error("Unable to submit course request.", error);
      setNotice({ text: "Unable to submit the request. Please try again.", isError: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className={styles.formPage} aria-labelledby="request-heading">
      <h1 id="request-heading" className={styles.pageTitle}>Request to add a Course</h1>
      <form className={styles.formCard} onSubmit={(event) => void handleSubmit(event)}>
        <div className={styles.requestTopFields}>
          <label className={styles.field}>
            <span>Course Code</span>
            <input name="code" type="text" placeholder="Ex. CSSWENG" maxLength={20} required />
          </label>
          <label className={styles.field}>
            <span>Course Name</span>
            <input name="name" type="text" placeholder="Ex. Software Engineering" maxLength={50} required />
          </label>
          <label className={styles.field}>
            <span>College</span>
            <select name="college" required defaultValue="">
              <option value="" disabled>Choose College</option>
              {colleges.map((college) => (
                <option key={college.id} value={college.id}>{college.college_name}</option>
              ))}
            </select>
          </label>
        </div>

        <label className={`${styles.field} ${styles.fullField}`}>
          <span>Course Information</span>
          <textarea name="information" placeholder="What should we know before adding this course?" maxLength={250} required />
        </label>
        <label className={`${styles.field} ${styles.fullField}`}>
          <span>Proof of Course Existence</span>
          <input name="proof" type="url" pattern="https?://.+" title="A web link starting with http:// or https://"
            placeholder="Ex. Google Drive Flowchart Link" maxLength={255} required />
        </label>

        <div className={styles.formActions}>
          <Link href="/courses" className={styles.cancelButton}>Cancel</Link>
          <button type="submit" className={styles.submitButton} disabled={submitting}>
            <HomeIcon name="plus" />
            {submitting ? "Submitting…" : "Submit Request"}
          </button>
        </div>
        {notice && (
          <p className={styles.formNotice} role={notice.isError ? "alert" : "status"} aria-live="polite">
            {notice.text}
          </p>
        )}
      </form>

      {myRequests && myRequests.length > 0 && (
        <section className={styles.myRequests} aria-labelledby="my-requests-heading">
          <h2 id="my-requests-heading" className={styles.myRequestsTitle}>Your Requests</h2>
          <ul className={styles.courseList}>
            {myRequests.map((request) => (
              <li key={request.id} className={styles.requestCard}>
                <span className={styles.courseDetails}>
                  <span className={styles.requestTitle}>{request.code} · {request.name}</span>
                  <span className={styles.requestMeta}>{request.college} · Requested {request.requestedOn}</span>
                  <span className={styles.requestMeta}>{statusDescriptions[request.status]}</span>
                </span>
                <span className={`${styles.requestStatus} ${styles[`status${request.status}`]}`}>{request.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
