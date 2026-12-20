import { useState } from "react";
import { api, Field, useTask, TaskStatus, type ToolProps } from "./ui";
export default function ProxyTool({ transaction }: ToolProps) {
  const [address, setAddress] = useState(transaction?.to || "");
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Inspect ERC-1967 implementation, admin and beacon slots, plus the
        standard EIP-1167 minimal-clone runtime. All reads use one sealed block.
      </p>
      <Field label="Contract address" value={address} onChange={setAddress} />
      <button
        disabled={task.busy}
        onClick={() => task.run(() => api("proxy/" + address))}
      >
        Inspect proxy
      </button>
      <TaskStatus task={task} />
    </div>
  );
}
