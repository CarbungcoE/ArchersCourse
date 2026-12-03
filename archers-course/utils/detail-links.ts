import { isPagesBuild } from "./deployment";

export function reviewHref(id: string, pages = isPagesBuild) {
  return pages ? `/reviews/view/?id=${encodeURIComponent(id)}` : `/reviews/${encodeURIComponent(id)}`;
}

export function courseHref(id: string, pages = isPagesBuild) {
  return pages ? `/courses/view/?id=${encodeURIComponent(id)}` : `/courses/${encodeURIComponent(id)}`;
}
