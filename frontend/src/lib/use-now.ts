import { useEffect, useState } from 'react';

const REFRESH_INTERVAL = 15_000;

/** The current time, kept fresh so a page left open notices when an event starts. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), REFRESH_INTERVAL);
    return () => clearInterval(timer);
  }, []);

  return now;
}
