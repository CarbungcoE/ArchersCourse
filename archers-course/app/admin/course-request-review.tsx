"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { describeAdminError } from "./admin-accounts";
import {
  mapCourseRequestRow, pendingRequestColumns, type CourseRequest, type PrerequisiteOption,
} from "./course-requests";
import styles from "./admin.module.css";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; requests: readonly CourseRequest[]; prerequisiteOptions: readonly PrerequisiteOption[] };

const unavailable = "Course requests are unavailable because Supabase isn't configured for this deployment.";

export default function CourseRequestReview() {
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ text: string; isError: boolean } | null>(null);
  const [selectedPrerequisites, setSelectedPrerequisites] = useState<Readonly<Record<number, readonly number[]>>>({});

  useEffect(() => {
    let active = true;

    async function loadRequests() {
      const supabase = createClient();
      if (!supabase) {
        setLoad({ status: "error", message: unavailable });
        return;
      }

      const [requestsResult, optionsResult] = await Promise.all([
        supabase.from("course_requests").select(pendingRequestColumns)
          .eq("approval_status", "Pending").order("created_at"),
        supabase.from("courses").select("id, course_code, course_name").order("course_code"),
      ]);
      if (!active) return;

      const error = requestsResult.error ?? optionsResult.error;
      if (error) {
        setLoad({ status: "error", message: describeAdminError(error) });
        return;
      }
      if (!requestsResult.data || !optionsResult.data) throw new Error("Course request data is missing.");
      setLoad({
        status: "ready",
        requests: requestsResult.data.map(mapCourseRequestRow),
        prerequisiteOptions: optionsResult.data,
      });
    }

    loadRequests().catch((error: unknown) => {
      console.error("Unable to load course requests.", error);
      if (active) setLoad({ status: "error", message: "Unable to load course requests. Please try again." });
    });

    return () => { active = false; };
  }, []);

  async function review(request: CourseRequest, approve: boolean, prerequisiteCourseIds: readonly number[]) {
    const label = `${request.code} (${request.name})`;
    const prerequisiteCodes = prerequisiteCourseIds.map((id) =>
      load.status === "ready" ? load.prerequisiteOptions.find((course) => course.id === id)?.course_code : null)
      .filter((code): code is string => code !== null);
    const question = approve
      ? `Approve ${label}${prerequisiteCodes.length ? ` with prerequisites ${prerequisiteCodes.join(", ")}` : ""} and add it to the catalog?`
      : `Deny the request for ${label}?`;
    if (!window.confirm(question)) return;

    const supabase = createClient();
    if (!supabase) {
      setNotice({ text: unavailable, isError: true });
      return;
    }

    setPendingId(request.id);
    setNotice(null);
    try {
      const { error } = await supabase.rpc("review_course_request", {
        request_id: request.id,
        approve,
        prerequisite_course_ids: approve ? [...prerequisiteCourseIds] : [],
      });
      if (error) {
        setNotice({ text: describeAdminError(error), isError: true });
        return;
      }

      setLoad((current) => current.status === "ready"
        ? { ...current, requests: current.requests.filter((item) => item.id !== request.id) }
        : current);
      setNotice({
        text: approve
          ? `${label} was added to the catalog${prerequisiteCodes.length ? ` with prerequisites ${prerequisiteCodes.join(", ")}` : ""}.`
          : `The request for ${label} was denied.`,
        isError: false,
      });
    } catch (error) {
      console.error("Unable to review course request.", error);
      setNotice({ text: "Unable to review the request. Please try again.", isError: true });
    } finally {
      setPendingId(null);
    }
  }

  return (
    <details className={styles.disclosure}>
      <summary className={styles.sectionTitle}>Course Requests</summary>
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
                <span className={styles.requestActions}>
                <fieldset className={styles.prerequisiteOptions} disabled={pendingId !== null}>
                  <legend>Prerequisites (optional)</legend>
                  {load.prerequisiteOptions.length ? load.prerequisiteOptions.map((course) => (
                    <label key={course.id} className={styles.prerequisiteOption}>
                      <input type="checkbox" checked={(selectedPrerequisites[request.id] ?? []).includes(course.id)}
                        onChange={(event) => setSelectedPrerequisites((current) => {
                          const selected = current[request.id] ?? [];
                          const next = event.target.checked
                            ? [...selected, course.id]
                            : selected.filter((id) => id !== course.id);
                          return { ...current, [request.id]: next };
                        })} />
                      <span>{course.course_code} · {course.course_name}</span>
                    </label>
                  )) : <span className={styles.actionNote}>No existing courses are available to link.</span>}
                </fieldset>
                <span className={styles.actions}>
                  <button type="button" disabled={pendingId !== null} className={styles.removeButton}
                    aria-label={`Deny ${request.code}`} onClick={() => void review(request, false, [])}>
                    {pendingId === request.id ? "Saving…" : "Deny"}
                  </button>
                  <button type="button" disabled={pendingId !== null} className={styles.makeButton}
                    aria-label={`Approve ${request.code}`}
                    onClick={() => void review(request, true, selectedPrerequisites[request.id] ?? [])}>
                    {pendingId === request.id ? "Saving…" : "Approve"}
                  </button>
                </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.notice}>No pending course requests.</p>
        ))}
    </details>
  );
}
