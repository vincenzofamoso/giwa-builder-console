import { useState } from "react";
import { parseReport, offlineMode } from "../../shared/reports";
import { Field, Result, type ToolProps } from "./ui";
export default function OfflineTool({ onImportReport }: ToolProps) {
  const [text, setText] = useState(""),
    [report, setReport] = useState<any>(null),
    [error, setError] = useState("");
  function load(value: string) {
    try {
      const parsed = parseReport(value);
      setReport(parsed);
      setError("");
      onImportReport?.(parsed);
    } catch (e: any) {
      setError(e.message || "Invalid report");
    }
  }
  return (
    <div className="tool-form">
      <p>
        Imported reports are untrusted historical snapshots. This viewer never
        verifies them against the chain.{" "}
        {offlineMode() ? (
          "Offline mode blocks all API requests."
        ) : (
          <>
            For zero RPC requests,{" "}
            <a href="?offline=1#tools">open offline mode</a> before importing.
          </>
        )}
      </p>
      <label className="field">
        Report JSON file
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > 1048576) {
              setError("Report exceeds 1 MB.");
              return;
            }
            load(await f.text());
            e.target.value = "";
          }}
        />
      </label>
      <Field
        label="Or paste report JSON"
        value={text}
        onChange={setText}
        textarea
      />
      <button onClick={() => load(text)}>Open report locally</button>
      {error && <p role="alert">{error}</p>}
      <Result value={report} />
    </div>
  );
}
