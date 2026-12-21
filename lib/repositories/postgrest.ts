/**
 * Build a quoted, escaped ILIKE pattern for a PostgREST `or()` filter value.
 *
 * PostgREST splits `or()` on commas and gives `()`, `.` and `"` structural
 * meaning, so a user-typed query must be wrapped in double quotes with
 * backslashes and quotes escaped; otherwise a comma or parenthesis in the
 * search term changes which rows match (or fails the whole request).
 */
export function escapePostgrestFilterValue(query: string): string {
  const escaped = query
    .toLowerCase()
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
  return `"%${escaped}%"`;
}
