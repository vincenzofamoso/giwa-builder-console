import { useState } from "react";
import { api, Field, useTask, TaskStatus, type ToolProps } from "./ui";
export default function SimulationTool({ transaction }: ToolProps) {
  const [to, setTo] = useState(transaction?.to || ""),
    [from, setFrom] = useState(transaction?.from || ""),
    [data, setData] = useState(transaction?.calldata || "0x"),
    [value, setValue] = useState("0x0"),
    [blockTag, setBlockTag] = useState("pending"),
    [mode, setMode] = useState("execution"),
    [gas, setGas] = useState("0x7a120"),
    [maxFee, setMaxFee] = useState(""),
    [priorityFee, setPriorityFee] = useState("0x0");
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Preview one call using eth_simulateV1. Value is hexadecimal wei. This
        tool never connects a wallet or sends a transaction.
      </p>
      <label className="field">
        Simulation mode
        <select value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="execution">
            Execution only (skips transaction validation)
          </option>
          <option value="transaction">
            Transaction validation (requires sender funding and fee cap)
          </option>
        </select>
      </label>
      <Field label="To address" value={to} onChange={setTo} />
      <Field label="From address (optional)" value={from} onChange={setFrom} />
      <Field label="Calldata" value={data} onChange={setData} textarea />
      <Field label="Value (hex wei)" value={value} onChange={setValue} />
      <Field
        label="Gas limit (hex; maximum 10 million)"
        value={gas}
        onChange={setGas}
      />
      {mode === "transaction" && (
        <>
          <Field
            label="Maximum fee per gas (hex wei, required)"
            value={maxFee}
            onChange={setMaxFee}
          />
          <Field
            label="Priority fee per gas (hex wei)"
            value={priorityFee}
            onChange={setPriorityFee}
          />
        </>
      )}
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
              mode,
              gas,
              maxFeePerGas: mode === "transaction" ? maxFee : undefined,
              maxPriorityFeePerGas:
                mode === "transaction" ? priorityFee : undefined,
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
