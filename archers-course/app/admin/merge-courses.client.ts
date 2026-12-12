import { createClient } from "@/utils/supabase/client";

export function hasDistinctMergeSources(ids: readonly number[]) {
  return ids.length >= 2 && new Set(ids).size === ids.length &&
    ids.every((id) => Number.isSafeInteger(id) && id > 0);
}

export async function mergeCourses(input: {
  sourceIds: number[];
  title: string;
  code: string;
  description: string;
}) {
  if (!hasDistinctMergeSources(input.sourceIds)) {
    throw new Error("Select at least two different courses.");
  }

  const supabase = createClient();
  if (!supabase) throw new Error("Supabase is unavailable. Try again once it is configured.");

  const { data, error } = await supabase.rpc("merge_courses", {
    source_course_ids: input.sourceIds,
    merged_name: input.title,
    merged_code: input.code,
    merged_description: input.description,
  });
  if (error) throw new Error(error.message);
  return data;
}
