import { useState } from "react";
import { parseReport } from "../../shared/reports";
import {
  redactReport,
  issueDraft,
  type RedactionOptions,
} from "../../shared/redaction";
import { Field, Result, useTask, downloadJSON, type ToolProps } from "./ui";
export default function RedactionTool({ transaction, network }: ToolProps) {
  const [text, setText] = useState(""),
    [terms, setTerms] = useState(""),
    [options, setOptions] = useState<RedactionOptions>({
      addresses: true,
      calldata: true,
      logs: true,
      urls: true,
      terms: [],
    });
  const task = useTask();
  const draft = task.result ? issueDraft(task.result) : null;
  return (
    <div className="tool-form">
      <p>
        Build a local sharing bundle from the current inspector or a pasted
        report. Review every field before sharing; decoded arguments and
        arbitrary strings can contain private information.
      </p>
      <Field
        label="Report JSON (optional; blank uses current inspector)"
        value={text}
        onChange={setText}
        textarea
      />
      {(["addresses", "calldata", "logs", "urls"] as const).map((key) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={options[key]}
            onChange={(e) =>
              setOptions({ ...options, [key]: e.target.checked })
            }
          />{" "}
          Redact {key}
        </label>
      ))}
      <Field
        label="Additional private terms (one per line)"
        value={terms}
        onChange={setTerms}
        textarea
      />
      <button
        disabled={task.busy}
        onClick={() =>
          task.run(async () => {
            if (!text && !transaction && !network)
              throw new Error("Inspect a transaction or paste a report first.");
            return redactReport(
              text
                ? parseReport(text)
                : { generatedBy: "GIWA Builder Console", transaction, network },
              {
                ...options,
                terms: terms
                  .split("\n")
                  .map((t) => t.trim())
                  .filter(Boolean),
              },
            );
          })
        }
      >
        Build sanitized preview
      </button>
      {task.error && <p role="alert">{task.error}</p>}
      <Result value={task.result} />
      {draft && (
        <>
          <button
            onClick={() =>
              downloadJSON(task.result, "giwa-sanitized-bundle.json")
            }
          >
            Download sanitized bundle
          </button>
          <details>
            <summary>GitHub issue draft preview</summary>
            <pre className="tool-result">{draft.preview}</pre>
          </details>
          <p>{draft.note}</p>
          {draft.url && (
            <a href={draft.url} target="_blank" rel="noreferrer">
              Open issue editor with this sanitized draft
            </a>
          )}
        </>
      )}
    </div>
  );
}
