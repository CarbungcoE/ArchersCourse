"use client";

import { useContext, useEffect, useState } from "react";
import { ReviewViewer } from "@/app/home/review-viewer";
import { fetchCourseCatalog } from "@/data/course-catalog";
import type { Course } from "@/data/mock-courses";
import { createClient } from "@/utils/supabase/client";
import CoursesList from "./courses-list";

export default function LiveCourses() {
  const { userId } = useContext(ReviewViewer);
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    async function load() {
      const client = createClient();
      if (!client) throw new Error("Supabase is unavailable.");
      const catalog = await fetchCourseCatalog(client);
      if (active) setCourses(catalog);
    }
    load().catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [userId, attempt]);

  if (failed) return <div role="alert">Unable to load courses.{" "}
    <button type="button" onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>Try again</button>
  </div>;
  if (!courses || !userId) return <p role="status">Loading courses…</p>;
  return <CoursesList courses={courses} />;
}
