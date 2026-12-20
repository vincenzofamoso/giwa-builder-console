import { useState } from "react";
import { parseReport } from "../../shared/reports";
import { compareReports } from "../../shared/report-diff";
import { Field, useTask, TaskStatus } from "./ui";
export default function CompareTool() {
  const [before, setBefore] = useState(""),
    [after, setAfter] = useState(""),
    [ignore, setIgnore] = useState(true);
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Compare two diagnostic snapshots locally. Missing values remain distinct
        from null. No API requests are made by this tool.
      </p>
      {[
        ["Before report", before, setBefore],
        ["After report", after, setAfter],
      ].map(([label, value, setter]: any) => (
        <div key={label}>
          <label className="field">
            {label} file
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file)
                  void task.run(async () => {
                    if (file.size > 1048576)
                      throw new Error("Report exceeds 1 MB.");
                    const text = await file.text();
                    parseReport(text);
                    setter(text);
                    return null;
                  });
              }}
            />
          </label>
          <Field
            label={label + " JSON"}
            value={value}
            onChange={setter}
            textarea
          />
        </div>
      ))}
      <label>
        <input
          type="checkbox"
          checked={ignore}
          onChange={(e) => setIgnore(e.target.checked)}
        />{" "}
        Ignore observation timestamps
      </label>
      <button
        disabled={task.busy}
        onClick={() =>
          task.run(async () =>
            compareReports(parseReport(before), parseReport(after), ignore),
          )
        }
      >
        Compare reports
      </button>
      <TaskStatus task={task} />
    </div>
  );
}
