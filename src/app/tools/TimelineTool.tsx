import { useState } from "react";
import { api, Field, Result, type ToolProps } from "./ui";
import { usePolling } from "./usePolling";
import { timeline } from "../../shared/polling";
export default function TimelineTool({ transaction }: ToolProps) {
  const [hash, setHash] = useState(transaction?.hash || "");
  const watcher = usePolling((signal) =>
    api("observe/" + hash, undefined, signal),
  );
  return (
    <div className="tool-form">
      <p>
        Observe every five seconds for up to 15 minutes. Hidden tabs pause
        requests. Times are when this browser observed each stage; stages that
        occurred between polls can be missed.
      </p>
      <Field label="Transaction hash" value={hash} onChange={setHash} />
      <button
        disabled={watcher.running || !/^0x[0-9a-fA-F]{64}$/.test(hash)}
        onClick={watcher.start}
      >
        Start timeline
      </button>
      <button disabled={!watcher.running} onClick={watcher.stop}>
        Stop timeline
      </button>
      <p role="status">
        {watcher.running ? "Observing" : "Stopped"} · {watcher.samples.length}{" "}
        observations
      </p>
      <Result value={timeline(watcher.samples)} />
    </div>
  );
}
