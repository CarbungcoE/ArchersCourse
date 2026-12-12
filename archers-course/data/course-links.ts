import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/utils/supabase/database.types";
import { mapCourseCatalogRow } from "./course-catalog";
import type { Course } from "./mock-courses";

export type OriginalCourse = { id: number; code: string; name: string };

export type CourseLinks = {
  prerequisites: Course[];
  requiredFor: Course[];
  originalCourses: OriginalCourse[];
};

const courseColumns = "id, course_name, course_code, college_name, course_desc, course_rev_tot, is_demo";

export async function loadCourseLinks(client: SupabaseClient<Database>, courseId: string): Promise<CourseLinks> {
  const numericCourseId = Number(courseId);
  if (!Number.isSafeInteger(numericCourseId) || numericCourseId < 1) {
    throw new Error(`Cannot load prerequisites for invalid course id ${courseId}.`);
  }

  const [{ data: links, error: linksError }, originalCourses] = await Promise.all([
    client.from("course_prerequisites").select("course_id, prereq_course_id")
      .or(`course_id.eq.${numericCourseId},prereq_course_id.eq.${numericCourseId}`),
    loadOriginalCourses(client, numericCourseId),
  ]);
  if (linksError || !links) throw new Error("Unable to load course prerequisites.");

  const prerequisiteIds = links.filter((link) => link.course_id === numericCourseId).map((link) => link.prereq_course_id);
  const requiredForIds = links.filter((link) => link.prereq_course_id === numericCourseId).map((link) => link.course_id);
  const relatedIds = [...new Set([...prerequisiteIds, ...requiredForIds])];
  if (!relatedIds.length) return { prerequisites: [], requiredFor: [], originalCourses };

  const { data: rows, error: coursesError } = await client.from("course_catalog")
    .select(courseColumns).in("id", relatedIds);
  if (coursesError || !rows) throw new Error("Unable to load linked courses.");

  const relatedById = new Map(rows.map((row) => {
    const course = mapCourseCatalogRow(row);
    return [Number(course.id), course];
  }));
  const resolveRelated = (ids: readonly number[]) =>
    ids.map((id) => relatedById.get(id)).filter((course) => course !== undefined);
  return {
    prerequisites: resolveRelated(prerequisiteIds),
    requiredFor: resolveRelated(requiredForIds),
    originalCourses,
  };
}

async function loadOriginalCourses(client: SupabaseClient<Database>, courseId: number): Promise<OriginalCourse[]> {
  const originals: OriginalCourse[] = [];
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.from("original_merged_courses")
      .select("original_course_id, original_course_code, original_course_name")
      .eq("merged_course_id", courseId).order("original_course_code").order("original_course_id")
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error("Unable to load original courses.");
    originals.push(...data.map((row) => ({
      id: row.original_course_id,
      code: row.original_course_code,
      name: row.original_course_name,
    })));
    if (data.length < pageSize) return originals;
  }
}
