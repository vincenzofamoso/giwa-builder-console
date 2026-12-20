import { useState } from "react";
import { api, Field, useTask, TaskStatus, type ToolProps } from "./ui";
export default function ReadTool({ transaction, abi }: ToolProps) {
  const [address, setAddress] = useState(transaction?.to || ""),
    [index, setIndex] = useState(""),
    [args, setArgs] = useState("[]"),
    [blockTag, setBlockTag] = useState("latest");
  const task = useTask();
  const functions = abi
    .map((f, i) => ({ f, i }))
    .filter(
      ({ f }) =>
        f.type === "function" && ["view", "pure"].includes(f.stateMutability),
    );
  return (
    <div className="tool-form">
      <p>
        Load an ABI in the custom decoder first. Only view and pure functions
        are callable. Integer arguments can be decimal strings to preserve
        precision; tuples use JSON arrays.
      </p>
      <Field label="Contract address" value={address} onChange={setAddress} />
      <label className="field">
        Read function
        <select value={index} onChange={(e) => setIndex(e.target.value)}>
          <option value="">Select function</option>
          {functions.map(({ f, i }) => (
            <option key={i} value={i}>
              {f.type === "function"
                ? `${f.name}(${f.inputs.map((p) => p.type).join(",")})`
                : ""}
            </option>
          ))}
        </select>
      </label>
      <Field
        label="Arguments (JSON array)"
        value={args}
        onChange={setArgs}
        textarea
      />
      <label className="field">
        Block state
        <select value={blockTag} onChange={(e) => setBlockTag(e.target.value)}>
          {["latest", "safe", "finalized"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <button
        disabled={task.busy || index === ""}
        onClick={() =>
          task.run(() =>
            api("read", {
              address,
              abi,
              index: Number(index),
              args: JSON.parse(args),
              blockTag,
            }),
          )
        }
      >
        Read contract
      </button>
      <TaskStatus task={task} />
    </div>
  );
}
