import { useState } from "react";
import {
  api,
  Field,
  useTask,
  TaskStatus,
  downloadJSON,
  type ToolProps,
} from "./ui";
export default function BulkTool({ transaction }: ToolProps) {
  const [hashes, setHashes] = useState(transaction?.hash || "");
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Inspect up to ten unique hashes, with two requests in flight on the
        server. Each row retains its own failure. Large batches can take a few
        minutes.
      </p>
      <Field
        label="Transaction hashes (one per line or separated by commas)"
        value={hashes}
        onChange={setHashes}
        textarea
      />
      <button
        disabled={task.busy}
        onClick={() =>
          task.run(() =>
            api(
              "bulk",
              { hashes: hashes.split(/[\s,]+/).filter(Boolean) },
              AbortSignal.timeout(180000),
            ),
          )
        }
      >
        Inspect batch
      </button>
      {task.result && (
        <>
          <div className="tool-table">
            <table>
              <thead>
                <tr>
                  <th>Hash</th>
                  <th>Execution</th>
                  <th>Finality</th>
                </tr>
              </thead>
              <tbody>
                {task.result.results.map((r: any) => (
                  <tr key={r.hash}>
                    <td>{r.hash}</td>
                    <td>{r.ok ? r.transaction.status : r.error}</td>
                    <td>{r.transaction?.finality || "Unavailable"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            onClick={() => downloadJSON(task.result, "giwa-batch-report.json")}
          >
            Export batch report
          </button>
        </>
      )}
      <TaskStatus task={task} />
    </div>
  );
}
