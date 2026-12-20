import { useState } from "react";
import { api, Field, useTask, TaskStatus, type ToolProps } from "./ui";
export default function AllowanceTool({ transaction }: ToolProps) {
  const [token, setToken] = useState(transaction?.to || ""),
    [owner, setOwner] = useState(transaction?.from || ""),
    [spender, setSpender] = useState("");
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Read an ERC-20 allowance at a sealed block. This tool does not request
        approval or submit revocations.
      </p>
      <Field label="Token address" value={token} onChange={setToken} />
      <Field label="Owner address" value={owner} onChange={setOwner} />
      <Field label="Spender address" value={spender} onChange={setSpender} />
      <button
        disabled={task.busy}
        onClick={() =>
          task.run(() => api("allowance", { token, owner, spender }))
        }
      >
        Check allowance
      </button>
      <TaskStatus task={task} />
    </div>
  );
}
