import { useState } from "react";
import { parseABI, decodeManualCall } from "../../shared/abi";
import { Field, useTask, TaskStatus, type ToolProps } from "./ui";
export default function AbiTool({ transaction, abi, setAbi }: ToolProps) {
  const [text, setText] = useState(""),
    [data, setData] = useState("");
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Upload a JSON ABI or artifact. Decoding stays in your browser; the ABI
        is user-provided and does not establish contract authenticity.
      </p>
      <label className="field">
        ABI JSON file
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f)
              void task.run(async () => {
                if (f.size > 100000) throw new Error("ABI exceeds 100 KB.");
                const text = await f.text();
                const parsed = parseABI(text);
                setText(text);
                setAbi(parsed);
                return { loaded: parsed.length, source: "User-provided ABI" };
              });
          }}
        />
      </label>
      <Field
        label="ABI JSON"
        textarea
        value={text}
        onChange={setText}
        placeholder='[{"type":"function",...}]'
      />
      <button
        className="button secondary"
        disabled={task.busy}
        onClick={() =>
          void task.run(async () => {
            const parsed = parseABI(text);
            setAbi(parsed);
            return { loaded: parsed.length, source: "User-provided ABI" };
          })
        }
      >
        Load ABI
      </button>
      <Field
        label="Calldata (empty uses inspected transaction)"
        textarea
        value={data}
        onChange={setData}
        placeholder={transaction?.calldata || "0x"}
      />
      <button
        className="button accent"
        disabled={task.busy}
        onClick={() =>
          void task.run(async () =>
            decodeManualCall(abi, data || transaction?.calldata || "0x"),
          )
        }
      >
        Decode calldata
      </button>
      <TaskStatus task={task} />
    </div>
  );
}
