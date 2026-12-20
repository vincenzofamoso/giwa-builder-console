import { useState } from "react";
import { api, Field, useTask, TaskStatus, type ToolProps } from "./ui";
export default function StateTool({ transaction }: ToolProps) {
  const [hash, setHash] = useState(transaction?.hash || "");
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Compare native balances, nonces, code and storage from prestateTracer
        diff mode. Requires debug tracing. Unchanged basic fields are omitted
        from the change list; storage insertions and clears are labelled.
      </p>
      <Field label="Transaction hash" value={hash} onChange={setHash} />
      <button
        disabled={task.busy}
        onClick={() => task.run(() => api("state/" + hash))}
      >
        Inspect state changes
      </button>
      <TaskStatus task={task} />
    </div>
  );
}
