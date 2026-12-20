import { useState } from "react";
import { api, Field, useTask, TaskStatus, type ToolProps } from "./ui";
export default function TraceTool({ transaction }: ToolProps) {
  const [hash, setHash] = useState(transaction?.hash || "");
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Requires debug_traceTransaction with callTracer. Indentation shows call
        depth; an inner failure can be caught by its parent.
      </p>
      <Field label="Transaction hash" value={hash} onChange={setHash} />
      <button
        disabled={task.busy}
        onClick={() => task.run(() => api("trace/" + hash))}
      >
        Trace calls
      </button>
      <TaskStatus task={task} />
      {task.result?.result?.rows && (
        <div className="tool-table">
          <table>
            <thead>
              <tr>
                <th>Call</th>
                <th>Target</th>
                <th>Gas used</th>
                <th>Error</th>
              </tr>
            </thead>
            <tbody>
              {task.result.result.rows.map((r: any) => (
                <tr key={r.id}>
                  <td style={{ paddingLeft: 12 + r.depth * 16 }}>
                    {r.type || "CALL"}
                  </td>
                  <td>{r.to || "Creation"}</td>
                  <td>{r.gasUsed || "Unavailable"}</td>
                  <td>{r.error || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
