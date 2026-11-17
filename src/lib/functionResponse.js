/**
 * Reading the body of a backend-function call.
 *
 * The SDK's functions client resolves to the HTTP response itself, so the JSON
 * a function returned sits at `.data` (older builds resolved to the body
 * directly). Reading only one of the two shapes makes every answer look empty,
 * which is indistinguishable from "nothing was found" — so both are handled
 * here and callers ask for the entries they expect.
 */

export function functionBody(response) {
  if (!response || typeof response !== "object") return {};
  const data = response.data;
  if (data && typeof data === "object" && !("entries" in response)) return data;
  return response;
}

/** The entries array a function returned, or [] when it genuinely returned none. */
export function functionEntries(response) {
  const body = functionBody(response);
  return Array.isArray(body?.entries) ? body.entries : [];
}