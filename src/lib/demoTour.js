/**
 * Tiny store for the scripted demo tour. It only holds a running flag and
 * notifies subscribers, so the runner can survive route changes without
 * touching any existing app logic.
 */
const listeners = new Set();
let running = false;

export function isDemoTourRunning() {
  return running;
}

export function subscribeDemoTour(listener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function setRunning(next) {
  running = next;
  listeners.forEach((listener) => listener(next));
}

export function startDemoTour() {
  if (!running) setRunning(true);
}

export function stopDemoTour() {
  if (running) setRunning(false);
}