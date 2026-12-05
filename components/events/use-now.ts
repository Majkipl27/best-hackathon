"use client";

import { useEffect, useState } from "react";

/**
 * The current time, read only after mount: reading the clock during a prerender breaks the
 * build under Cache Components. Null on the server and in the first client render.
 */
export function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}
