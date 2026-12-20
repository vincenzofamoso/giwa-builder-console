import { useEffect, useState } from "react";
import {
  parseWorkspaces,
  WORKSPACE_KEY,
  type WorkspaceLibrary,
} from "../../shared/workspaces";
import { Field, downloadJSON, stringify, type ToolProps } from "./ui";
export default function WorkspaceTool({ transaction, abi, setAbi }: ToolProps) {
  const [library, setLibrary] = useState<WorkspaceLibrary>({
      version: 1,
      entries: [],
    }),
    [id, setId] = useState(""),
    [name, setName] = useState(""),
    [address, setAddress] = useState(transaction?.to || ""),
    [hash, setHash] = useState(transaction?.hash || ""),
    [message, setMessage] = useState("");
  useEffect(() => {
    try {
      const text = localStorage.getItem(WORKSPACE_KEY);
      if (text) setLibrary(parseWorkspaces(text));
    } catch {
      setMessage(
        "Stored library could not be read. Export or repair it before saving changes.",
      );
    }
  }, []);
  function save(next: WorkspaceLibrary) {
    const valid = parseWorkspaces(stringify(next));
    localStorage.setItem(WORKSPACE_KEY, stringify(valid));
    setLibrary(valid);
    setMessage("Saved in this browser.");
  }
  function attempt(fn: () => void) {
    try {
      fn();
    } catch (e: any) {
      setMessage(
        e.message ||
          "Could not save workspace. Browser storage may be unavailable or full.",
      );
    }
  }
  return (
    <div className="tool-form">
      <p>
        Save labels, addresses, hashes and the currently loaded ABI locally.
        Nothing is uploaded. Shared browsers can read this library; do not store
        secrets.
      </p>
      <Field label="Workspace name" value={name} onChange={setName} />
      <Field
        label="Saved contract address (optional)"
        value={address}
        onChange={setAddress}
      />
      <Field
        label="Saved transaction hash (optional)"
        value={hash}
        onChange={setHash}
      />
      <p>{abi.length} ABI entries currently loaded</p>
      <button
        onClick={() =>
          attempt(() => {
            const nextId = id || crypto.randomUUID();
            save({
              version: 1,
              entries: [
                ...library.entries.filter((e) => e.id !== nextId),
                {
                  id: nextId,
                  name,
                  address: address || undefined,
                  hash: hash || undefined,
                  abi,
                },
              ],
            });
            setId(nextId);
          })
        }
      >
        Save workspace
      </button>
      <button
        onClick={() => {
          setId("");
          setName("");
          setAddress("");
          setHash("");
        }}
      >
        New workspace
      </button>
      <p role="status">{message}</p>
      {library.entries.map((e) => (
        <div key={e.id}>
          <strong>{e.name}</strong>{" "}
          <button
            onClick={() => {
              setId(e.id);
              setName(e.name);
              setAddress(e.address || "");
              setHash(e.hash || "");
              setAbi(e.abi);
              setMessage(
                "Workspace fields and ABI loaded. No RPC request was made.",
              );
            }}
          >
            Load
          </button>{" "}
          <button
            onClick={() =>
              attempt(() => {
                save({
                  ...library,
                  entries: library.entries.filter((x) => x.id !== e.id),
                });
                if (id === e.id) setId("");
              })
            }
          >
            Delete
          </button>
        </div>
      ))}
      <button onClick={() => downloadJSON(library, "giwa-workspaces.json")}>
        Export workspaces
      </button>
      <label className="field">
        Import library (replaces saved workspaces)
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              if (file.size > 262144)
                throw new Error("Workspace library exceeds 256 KB.");
              const imported = parseWorkspaces(await file.text());
              attempt(() => save(imported));
            } catch (error: any) {
              setMessage(error.message || "Invalid library");
            }
            e.target.value = "";
          }}
        />
      </label>
    </div>
  );
}
