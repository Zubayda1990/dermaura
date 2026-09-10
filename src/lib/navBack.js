/**
 * navigate(-1) with a safe fallback: if there is no browser history to go
 * back to (the page was opened directly), navigate to the provided fallback
 * route instead. React Router stores an idx on history.state; idx > 0 means
 * there is a previous entry.
 */
export function goBack(navigate, fallback = "/") {
  try {
    const state = window.history.state;
    if (state && typeof state.idx === "number" && state.idx > 0) {
      navigate(-1);
      return;
    }
  } catch {}
  navigate(fallback);
}