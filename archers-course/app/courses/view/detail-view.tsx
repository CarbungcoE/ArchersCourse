"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { loadCourseDetail } from "@/data/detail-pages.client";
import CourseDetail from "../course-detail";

type Detail = NonNullable<Awaited<ReturnType<typeof loadCourseDetail>>>;

function DetailLoader({ id }: { id: string }) {
  const [result, setResult] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    loadCourseDetail(id).then((value) => {
      if (active) { setResult(value); setLoading(false); }
    }).catch(() => {
      if (active) { setError("Unable to load this course. Please try again."); setLoading(false); }
    });
    return () => { active = false; };
  }, [id, attempt]);
  if (loading) return <p role="status">Loading course…</p>;
  if (error) return <div role="alert"><p>{error}</p><button type="button" onClick={() => { setError(null); setLoading(true); setAttempt((value) => value + 1); }}>Try again</button></div>;
  if (!result) return <div><p role="status">Course not found.</p><Link href="/courses">Back to courses</Link></div>;
  return <CourseDetail course={result.course} reviews={result.reviews}
    prerequisites={result.prerequisites} requiredFor={result.requiredFor} originalCourses={result.originalCourses} />;
}

export default function DetailView() {
  const id = useSearchParams().get("id") ?? "";
  return <DetailLoader key={id} id={id} />;
}
