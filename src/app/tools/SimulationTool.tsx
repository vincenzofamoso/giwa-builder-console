import { useState } from "react";
import { api, Field, useTask, TaskStatus, type ToolProps } from "./ui";
export default function SimulationTool({ transaction }: ToolProps) {
  const [to, setTo] = useState(transaction?.to || ""),
    [from, setFrom] = useState(transaction?.from || ""),
    [data, setData] = useState(transaction?.calldata || "0x"),
    [value, setValue] = useState("0x0"),
    [blockTag, setBlockTag] = useState("pending");
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Preview one call using eth_simulateV1. Value is hexadecimal wei. This
        tool never connects a wallet or sends a transaction.
      </p>
      <Field label="To address" value={to} onChange={setTo} />
      <Field label="From address (optional)" value={from} onChange={setFrom} />
      <Field label="Calldata" value={data} onChange={setData} textarea />
      <Field label="Value (hex wei)" value={value} onChange={setValue} />
      <label className="field">
        State
        <select value={blockTag} onChange={(e) => setBlockTag(e.target.value)}>
          {["pending", "latest", "safe", "finalized"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <button
        disabled={task.busy}
        onClick={() =>
          task.run(() =>
            api("simulate", {
              to,
              from: from || undefined,
              data,
              value,
              blockTag,
            }),
          )
        }
      >
        Simulate call
      </button>
      <TaskStatus task={task} />
    </div>
  );
}
