import { offlineMode } from "../../shared/reports";
import { useState } from "react";
import type { Abi } from "viem";
export type ToolProps = {
  onImportReport?: (report: any) => void;
  transaction: any;
  network: any;
  abi: Abi;
  setAbi: (value: Abi) => void;
};
export const stringify = (value: unknown) =>
  JSON.stringify(
    value,
    (_, v) => (typeof v === "bigint" ? v.toString() : v),
    2,
  );
export function Result({ value }: { value: unknown }) {
  return value === null ? null : (
    <pre className="tool-result">{stringify(value)}</pre>
  );
}
export async function api(path: string, body?: unknown, signal?: AbortSignal) {
  if (offlineMode())
    throw new Error("Offline mode: API requests are disabled.");
  const response = await fetch("api/tools/" + path, {
    method: body === undefined ? "GET" : "POST",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : stringify(body),
    signal: signal || AbortSignal.timeout(30000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
export function useTask() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [result, setResult] = useState<any>(null);
  return {
    busy,
    error,
    result,
    run: async (fn: () => Promise<any>) => {
      setBusy(true);
      setError("");
      setResult(null);
      try {
        setResult(await fn());
      } catch (e: any) {
        setError(e.message || "Request failed");
      } finally {
        setBusy(false);
      }
    },
  };
}
export function TaskStatus({ task }: { task: ReturnType<typeof useTask> }) {
  return (
    <>
      {task.busy && <p role="status">Request in progress…</p>}
      {task.error && (
        <p className="notice error" role="alert">
          {task.error}
        </p>
      )}
      <Result value={task.result} />
    </>
  );
}
export function Field({
  label,
  value,
  onChange,
  textarea = false,
  placeholder = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  textarea?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="field">
      {label}
      {textarea ? (
        <textarea
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}

export function downloadJSON(value: unknown, filename: string) {
  const url = URL.createObjectURL(
    new Blob([stringify(value)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
