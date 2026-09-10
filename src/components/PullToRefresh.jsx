import React, { useRef, useState } from "react";
import { Loader2 } from "lucide-react";

const THRESHOLD = 70;
const MAX_PULL = 100;

/**
 * Touch-only pull-to-refresh wrapper. Ignored for mouse input (only touch
 * handlers are bound). When the page is scrolled to the top and the user
 * drags down, a loader appears; releasing past the threshold calls onRefresh
 * (the page's existing load function) then settles back.
 */
export default function PullToRefresh({ onRefresh, children }) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const active = useRef(false);

  const handleStart = (clientY) => {
    if (refreshing) return;
    if (window.scrollY > 0) {
      active.current = false;
      return;
    }
    startY.current = clientY;
    active.current = true;
  };

  const handleMove = (clientY) => {
    if (!active.current || refreshing) return;
    const delta = clientY - startY.current;
    if (delta > 0) setPull(Math.min(delta * 0.5, MAX_PULL));
  };

  const handleEnd = async () => {
    if (!active.current) return;
    active.current = false;
    if (pull >= THRESHOLD && !refreshing) {
      setRefreshing(true);
      setPull(THRESHOLD);
      try {
        await onRefresh?.();
      } finally {
        setRefreshing(false);
        setPull(0);
      }
    } else {
      setPull(0);
    }
  };

  return (
    <div
      onTouchStart={(e) => handleStart(e.touches[0].clientY)}
      onTouchMove={(e) => handleMove(e.touches[0].clientY)}
      onTouchEnd={handleEnd}
      onTouchCancel={handleEnd}
    >
      {(pull > 0 || refreshing) && (
        <div
          className="flex items-center justify-center overflow-hidden"
          style={{ height: refreshing ? THRESHOLD : pull }}
        >
          <Loader2 className={`w-5 h-5 text-primary ${refreshing ? "animate-spin" : ""}`} />
        </div>
      )}
      {children}
    </div>
  );
}