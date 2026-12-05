"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { describeAdminError } from "./admin-accounts";
import { mapCourseRequestRow, pendingRequestColumns, type CourseRequest } from "./course-requests";
import styles from "./admin.module.css";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; requests: readonly CourseRequest[] };

const unavailable = "Course requests are unavailable because Supabase isn't configured for this deployment.";

export default function CourseRequestReview() {
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    let active = true;

    async function loadRequests() {
      const supabase = createClient();
      if (!supabase) {
        setLoad({ status: "error", message: unavailable });
        return;
      }

      const { data, error } = await supabase
        .from("course_requests")
        .select(pendingRequestColumns)
        .eq("approval_status", "Pending")
        .order("created_at");
      if (!active) return;

      setLoad(error
        ? { status: "error", message: describeAdminError(error) }
        : { status: "ready", requests: data.map(mapCourseRequestRow) });
    }

    loadRequests().catch((error: unknown) => {
      console.error("Unable to load course requests.", error);
      if (active) setLoad({ status: "error", message: "Unable to load course requests. Please try again." });
    });

    return () => { active = false; };
  }, []);

  async function review(request: CourseRequest, approve: boolean) {
    const label = `${request.code} (${request.name})`;
    const question = approve ? `Approve ${label} and add it to the catalog?` : `Deny the request for ${label}?`;
    if (!window.confirm(question)) return;

    const supabase = createClient();
    if (!supabase) {
      setNotice({ text: unavailable, isError: true });
      return;
    }

    setPendingId(request.id);
    setNotice(null);
    try {
      const { error } = await supabase.rpc("review_course_request", { request_id: request.id, approve });
      if (error) {
        setNotice({ text: describeAdminError(error), isError: true });
        return;
      }

      setLoad((current) => current.status === "ready"
        ? { ...current, requests: current.requests.filter((item) => item.id !== request.id) }
        : current);
      setNotice({ text: approve ? `${label} was added to the catalog.` : `The request for ${label} was denied.`, isError: false });
    } catch (error) {
      console.error("Unable to review course request.", error);
      setNotice({ text: "Unable to review the request. Please try again.", isError: true });
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section className={styles.section} aria-labelledby="course-requests-heading">
      <h2 id="course-requests-heading" className={styles.sectionTitle}>Course Requests</h2>
      <p className={styles.intro}>Approve a request to add the course to the catalog, or deny it.</p>

      {notice && (
        <p role={notice.isError ? "alert" : "status"} className={notice.isError ? styles.error : styles.notice}>
          {notice.text}
        </p>
      )}

      {load.status === "loading" && <p role="status" className={styles.notice}>Loading course requests…</p>}
      {load.status === "error" && <p role="alert" className={styles.error}>{load.message}</p>}
      {load.status === "ready" && (load.requests.length ? (
        <ul className={styles.accountList} aria-label="Pending course requests">
          {load.requests.map((request) => (
            <li key={request.id} className={styles.accountCard}>
              <span className={styles.accountDetails}>
                <span className={styles.accountName}>{request.code} · {request.name}</span>
                <span className={styles.accountEmail}>{request.college} · Requested by {request.requestedBy} on {request.requestedOn}</span>
                {request.info && <span className={styles.requestInfo}>{request.info}</span>}
                {request.proofUrl
                  ? <a className={styles.proofLink} href={request.proofUrl} target="_blank" rel="noopener noreferrer">View proof</a>
                  : <span className={styles.actionNote}>Proof link is not a web address</span>}
              </span>
              <span className={styles.actions}>
                <button type="button" disabled={pendingId !== null} className={styles.removeButton}
                  aria-label={`Deny ${request.code}`} onClick={() => void review(request, false)}>
                  {pendingId === request.id ? "Saving…" : "Deny"}
                </button>
                <button type="button" disabled={pendingId !== null} className={styles.makeButton}
                  aria-label={`Approve ${request.code}`} onClick={() => void review(request, true)}>
                  {pendingId === request.id ? "Saving…" : "Approve"}
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.notice}>No pending course requests.</p>
      ))}
    </section>
  );
}
