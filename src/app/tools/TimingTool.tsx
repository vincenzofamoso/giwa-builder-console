import { useState } from "react";
import { api, Field, Result, type ToolProps } from "./ui";
import { usePolling } from "./usePolling";
import { observedTiming } from "../../shared/timing";
export default function TimingTool({ transaction }: ToolProps) {
  const [hash, setHash] = useState(transaction?.hash || ""),
    [saved, setSaved] = useState<any[]>([]);
  const watcher = usePolling((signal) =>
    api("observe/" + hash, undefined, signal),
  );
  const timing = observedTiming(watcher.samples);
  return (
    <div className="tool-form">
      <p>
        Start before sealing to capture both preconfirmation and sealing.
        Five-second polling can miss short-lived stages. This dashboard does not
        submit transactions.
      </p>
      <Field label="Transaction hash" value={hash} onChange={setHash} />
      <button
        disabled={watcher.running || !/^0x[0-9a-fA-F]{64}$/.test(hash)}
        onClick={watcher.start}
      >
        Measure timing
      </button>
      <button disabled={!watcher.running} onClick={watcher.stop}>
        Stop measurement
      </button>
      <p role="status">
        {watcher.running ? "Measuring" : "Stopped"} · {watcher.samples.length}{" "}
        observations
      </p>
      <Result value={timing} />
      <button
        disabled={watcher.running || !watcher.samples.length}
        onClick={() =>
          setSaved((old) =>
            [...old.filter((s) => s.hash !== hash), { hash, ...timing }].slice(
              -20,
            ),
          )
        }
      >
        Save measurement in this session
      </button>
      <Result value={saved} />
    </div>
  );
}
