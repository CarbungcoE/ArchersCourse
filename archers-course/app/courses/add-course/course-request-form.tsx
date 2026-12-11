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
  const [editingRequest, setEditingRequest] = useState<MyCourseRequest | null>(null);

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
    const request = readCourseRequest(new FormData(form));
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

      const { data, error } = editingRequest
        ? await supabase.from("course_requests").update(request)
          .eq("id", editingRequest.id).eq("user_id", userId).eq("approval_status", "Pending")
          .select(myRequestColumns).maybeSingle()
        : await supabase.from("course_requests").insert({ user_id: userId, ...request })
          .select(myRequestColumns).single();
      if (error) {
        console.error(editingRequest ? "Unable to update course request." : "Unable to submit course request.", error);
        setNotice({
          text: editingRequest
            ? "Unable to update the request. Please check the details and try again."
            : "Unable to submit the request. Please check the details and try again.",
          isError: true,
        });
        return;
      }

      if (!data) {
        setNotice({
          text: editingRequest
            ? "This request is no longer pending and can’t be edited."
            : "Unable to submit the request. Please try again.",
          isError: true,
        });
        return;
      }

      if (editingRequest) {
        const updatedRequest = mapMyCourseRequestRow(data);
        setMyRequests((current) => current?.map((item) => item.id === updatedRequest.id ? updatedRequest : item) ?? null);
        setEditingRequest(null);
        setNotice({ text: "Request updated. An admin will review the changes before the course is added.", isError: false });
      } else {
        form.reset();
        setMyRequests((current) => [mapMyCourseRequestRow(data), ...(current ?? [])]);
        setNotice({ text: "Request submitted. An admin will review it before the course is added.", isError: false });
      }
    } catch (error) {
      console.error(editingRequest ? "Unable to update course request." : "Unable to submit course request.", error);
      setNotice({
        text: editingRequest ? "Unable to update the request. Please try again." : "Unable to submit the request. Please try again.",
        isError: true,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className={styles.formPage} aria-labelledby="request-heading">
      <h1 id="request-heading" className={styles.pageTitle}>Request to add a Course</h1>
      <form key={editingRequest?.id ?? "new"} className={styles.formCard} onSubmit={(event) => void handleSubmit(event)}>
        <div className={styles.requestTopFields}>
          <label className={styles.field}>
            <span>Course Code</span>
            <input name="code" type="text" placeholder="Ex. CSSWENG" maxLength={20} required defaultValue={editingRequest?.code} />
          </label>
          <label className={styles.field}>
            <span>Course Name</span>
            <input name="name" type="text" placeholder="Ex. Software Engineering" maxLength={50} required defaultValue={editingRequest?.name} />
          </label>
          <label className={styles.field}>
            <span>College</span>
            <select name="college" required defaultValue={editingRequest?.collegeId ?? ""}>
              <option value="" disabled>Choose College</option>
              {colleges.map((college) => (
                <option key={college.id} value={college.id}>{college.college_name}</option>
              ))}
            </select>
          </label>
        </div>

        <label className={`${styles.field} ${styles.fullField}`}>
          <span>Course Information</span>
          <textarea name="information" placeholder="What should we know before adding this course?" maxLength={250}
            required defaultValue={editingRequest?.information} />
        </label>
        <label className={`${styles.field} ${styles.fullField}`}>
          <span>Proof of Course Existence</span>
          <input name="proof" type="url" pattern="https?://.+" title="A web link starting with http:// or https://"
            placeholder="Ex. Google Drive Flowchart Link" maxLength={255} required defaultValue={editingRequest?.proof} />
        </label>

        <div className={styles.formActions}>
          {editingRequest
            ? <button type="button" className={styles.cancelButton} onClick={() => setEditingRequest(null)}>Cancel editing</button>
            : <Link href="/courses" className={styles.cancelButton}>Cancel</Link>}
          <button type="submit" className={styles.submitButton} disabled={submitting}>
            {!editingRequest && <HomeIcon name="plus" />}
            {submitting ? "Saving…" : editingRequest ? "Save Changes" : "Submit Request"}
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
                <span className={styles.requestActions}>
                  <span className={`${styles.requestStatus} ${styles[`status${request.status}`]}`}>{request.status}</span>
                  {request.status === "Pending" && (
                    <button type="button" className={styles.requestEditButton} disabled={submitting}
                      aria-label={`Edit ${request.code} request`}
                      onClick={() => { setEditingRequest(request); setNotice(null); }}>
                      Edit
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
