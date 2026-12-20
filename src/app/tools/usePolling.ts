import { useEffect, useRef, useState } from "react";
import { Poller, type Sample } from "../../shared/polling";
export function usePolling(
  fetcher: (signal: AbortSignal) => Promise<any>,
  options: {
    interval?: number;
    duration?: number;
    terminal?: (v: any) => boolean;
  } = {},
) {
  const [samples, setSamples] = useState<Sample[]>([]),
    [running, setRunning] = useState(false);
  const ref = useRef<Poller | null>(null);
  useEffect(() => () => ref.current?.stop(), []);
  const stop = () => {
    ref.current?.stop();
    setRunning(false);
  };
  const start = () => {
    ref.current?.stop();
    setSamples([]);
    setRunning(true);
    const poller = new Poller(
      fetcher,
      (s) => setSamples((old) => [...old, s].slice(-200)),
      () => setRunning(false),
      () => document.hidden,
      options.interval,
      options.duration,
      options.terminal,
    );
    ref.current = poller;
    poller.start();
  };
  return { samples, running, start, stop };
}
