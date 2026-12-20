import { useState } from "react";
import { api, Field, useTask, TaskStatus } from "./ui";
export default function DojangTool() {
  const [uid, setUid] = useState(""),
    [issuer, setIssuer] = useState(""),
    [recipient, setRecipient] = useState(""),
    [schema, setSchema] = useState("");
  const task = useTask();
  return (
    <div className="tool-form">
      <p>
        Read a Dojang/EAS attestation at a sealed GIWA Sepolia block. Inspect
        expiry, revocation, known schema payloads and optional expectations.
        Active attestations are not automatically trusted.
      </p>
      <Field label="Attestation UID" value={uid} onChange={setUid} />
      <Field
        label="Expected issuer (optional)"
        value={issuer}
        onChange={setIssuer}
      />
      <Field
        label="Expected recipient (optional)"
        value={recipient}
        onChange={setRecipient}
      />
      <Field
        label="Expected schema UID (optional)"
        value={schema}
        onChange={setSchema}
      />
      <button
        disabled={task.busy}
        onClick={() =>
          task.run(() =>
            api("dojang", {
              uid,
              issuer: issuer || undefined,
              recipient: recipient || undefined,
              schema: schema || undefined,
            }),
          )
        }
      >
        Inspect attestation
      </button>
      <TaskStatus task={task} />
      <a
        href="https://docs.giwa.io/giwa-chain/en/giwa-ecosystem/dojang/contracts"
        target="_blank"
        rel="noreferrer"
      >
        Official Dojang deployments and schemas
      </a>
    </div>
  );
}
