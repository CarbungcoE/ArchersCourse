"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { courseHref } from "@/utils/detail-links";
import { createClient } from "@/utils/supabase/client";
import { hasDistinctMergeSources, mergeCourses } from "./merge-courses.client";
import styles from "./admin.module.css";

type MergeOption = {
  id: number;
  college_id: number;
  college_name: string | null;
  course_name: string;
  course_code: string;
};

const unavailable = "Supabase is unavailable. Try again once it is configured.";

export default function CourseMerge({ onMerged }: { onMerged: () => void }) {
  const [courses, setCourses] = useState<MergeOption[]>([]);
  const [selected, setSelected] = useState([0, 0]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mergedId, setMergedId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function loadCourses() {
      const supabase = createClient();
      if (!supabase) throw new Error(unavailable);
      const options: MergeOption[] = [];
      const pageSize = 100;
      for (let offset = 0; active; offset += pageSize) {
        const { data, error } = await supabase.from("course_catalog")
          .select("id, college_id, college_name, course_name, course_code")
          .order("course_code").order("id").range(offset, offset + pageSize - 1);
        if (error) throw new Error(error.message);
        for (const row of data) {
          const { id, college_id, course_name, course_code } = row;
          if (id !== null && college_id !== null && course_name !== null && course_code !== null) {
            options.push({ ...row, id, college_id, course_name, course_code });
          }
        }
        if (data.length < pageSize) break;
      }
      if (active) setCourses(options);
    }
    void loadCourses().catch((failure: unknown) => {
      if (active) setLoadError(failure instanceof Error ? failure.message : "Unable to load courses.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [attempt]);

  const first = courses.find(({ id }) => id === selected[0]);
  const collegeCounts = new Map<number, number>();
  for (const { college_id } of courses) {
    collegeCounts.set(college_id, (collegeCounts.get(college_id) ?? 0) + 1);
  }
  const eligible = first ? courses.filter(({ college_id }) => college_id === first.college_id) : [];
  const ready = hasDistinctMergeSources(selected) && selected.every((id) => eligible.some((course) => course.id === id));

  function selectCourse(index: number, id: number) {
    const next = courses.find((course) => course.id === id);
    if (index === 0 && next?.college_id !== first?.college_id) {
      setSelected([id, 0]);
      return;
    }
    setSelected((current) => current.map((previous, position) => position === index ? id : previous));
  }

  function reloadCourses() {
    setLoadError(null);
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  async function merge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || pending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setPending(true);
    setError(null);
    setMergedId(null);
    try {
      const id = await mergeCourses({
        sourceIds: selected,
        title: String(fields.get("title")),
        code: String(fields.get("code")),
        description: String(fields.get("description")),
      });
      form.reset();
      setSelected([0, 0]);
      setMergedId(id);
      reloadCourses();
      onMerged();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to merge the courses. Refresh the catalog before trying again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {mergedId !== null && <p role="status" className={styles.notice}>
        Courses merged. <Link className={styles.proofLink} href={courseHref(String(mergedId))}>View merged course</Link>
      </p>}
      {loading && <p role="status" className={styles.notice}>Loading courses…</p>}
      {loadError && <p role="alert" className={styles.error}>
        {loadError} <button type="button" className={styles.removeButton} onClick={reloadCourses}>Retry</button>
      </p>}
      {!loading && !loadError && ![...collegeCounts.values()].some((count) => count >= 2) && (
        <p className={styles.notice}>No college has two courses available to merge.</p>
      )}
      <form onSubmit={merge} hidden={!!loadError}>
        <fieldset className={styles.mergeFields} disabled={loading || pending}>
          <label>Course title <input name="title" required maxLength={50} /></label>
          <label>Course code <input name="code" required maxLength={20} /></label>
          <label>Description <textarea name="description" required maxLength={250} rows={3} /></label>

          {selected.map((id, index) => {
            const options = index === 0
              ? courses.filter(({ college_id }) => (collegeCounts.get(college_id) ?? 0) >= 2)
              : eligible;
            return (
              <div className={styles.mergeSource} key={index}>
                <label>Source course {index + 1}
                  <select required value={id || ""} disabled={index > 0 && !first}
                    onChange={(event) => selectCourse(index, Number(event.target.value))}>
                    <option value="">Select a course</option>
                    {options.filter((course) => course.id === id || !selected.includes(course.id)).map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.course_code} · {course.course_name}{index === 0 ? ` (${course.college_name})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
                {index >= 2 && <button type="button" className={styles.removeButton}
                  aria-label={`Remove source course ${index + 1}`}
                  onClick={() => setSelected((current) => current.filter((_, position) => position !== index))}>
                  Remove
                </button>}
              </div>
            );
          })}
          <button type="button" className={styles.removeButton} disabled={!ready || selected.length >= eligible.length}
            onClick={() => setSelected((current) => [...current, 0])}>Add another course</button>
          <p className={styles.intro}>Source courses will be hidden from the catalog. Their reviews and prerequisites will move to the merged course.</p>
          <button type="submit" className={styles.makeButton} disabled={!ready}>
            {pending ? "Merging…" : "Merge courses"}
          </button>
        </fieldset>
      </form>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </>
  );
}
