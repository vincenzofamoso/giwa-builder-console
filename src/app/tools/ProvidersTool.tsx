import { useState } from "react";
import { api, Field, useTask, TaskStatus, type ToolProps } from "./ui";
export default function ProvidersTool({ transaction }: ToolProps) {
  const [hash, setHash] = useState(transaction?.hash || ""),
    [address, setAddress] = useState(transaction?.from || "");
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Compare the operator-configured sealed and Flashblocks providers.
        Endpoints are never accepted from the browser or included in reports.
      </p>
      <Field
        label="Transaction hash (optional)"
        value={hash}
        onChange={setHash}
      />
      <Field
        label="Wallet address (optional)"
        value={address}
        onChange={setAddress}
      />
      <button
        disabled={task.busy}
        onClick={() =>
          task.run(() =>
            api("providers", {
              hash: hash || undefined,
              address: address || undefined,
            }),
          )
        }
      >
        Compare RPC providers
      </button>
      <TaskStatus task={task} />
    </div>
  );
}
