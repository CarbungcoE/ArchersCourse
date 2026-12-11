import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/utils/supabase/database.types";
import { mapCourseCatalogRow } from "./course-catalog";
import type { Course } from "./mock-courses";

export type CourseLinks = {
  prerequisites: Course[];
  requiredFor: Course[];
};

const courseColumns = "id, course_name, course_code, college_name, course_desc, course_rev_tot, is_demo";

export async function loadCourseLinks(client: SupabaseClient<Database>, courseId: string): Promise<CourseLinks> {
  const numericCourseId = Number(courseId);
  if (!Number.isSafeInteger(numericCourseId) || numericCourseId < 1) {
    throw new Error(`Cannot load prerequisites for invalid course id ${courseId}.`);
  }

  const { data: links, error: linksError } = await client.from("course_prerequisites")
    .select("course_id, prereq_course_id")
    .or(`course_id.eq.${numericCourseId},prereq_course_id.eq.${numericCourseId}`);
  if (linksError || !links) throw new Error("Unable to load course prerequisites.");

  const prerequisiteIds = links.filter((link) => link.course_id === numericCourseId).map((link) => link.prereq_course_id);
  const requiredForIds = links.filter((link) => link.prereq_course_id === numericCourseId).map((link) => link.course_id);
  const relatedIds = [...new Set([...prerequisiteIds, ...requiredForIds])];
  if (!relatedIds.length) return { prerequisites: [], requiredFor: [] };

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
  };
}
