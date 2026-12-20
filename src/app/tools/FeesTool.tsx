import { useState } from "react";
import { api, Field, useTask, TaskStatus, type ToolProps } from "./ui";
export default function FeesTool({ transaction }: ToolProps) {
  const [hash, setHash] = useState(transaction?.hash || "");
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Separate execution, L1 data and operator fees where the sealed receipt
        exposes them. Missing charges remain unknown; the subtotal is labelled
        accordingly.
      </p>
      <Field label="Transaction hash" value={hash} onChange={setHash} />
      <button
        disabled={task.busy}
        onClick={() => task.run(() => api("fees/" + hash))}
      >
        Inspect fees
      </button>
      <TaskStatus task={task} />
    </div>
  );
}
