import { offlineMode } from "../shared/reports";
import { useState, useEffect } from "react";
import Workbench from "./Workbench";
import {
  Activity,
  Search,
  ArrowUpRight,
  Download,
  RefreshCw,
  Terminal,
  ShieldCheck,
  Blocks,
  FileJson,
  Wallet,
} from "lucide-react";
const pretty = (v: unknown) => JSON.stringify(v, null, 2);
async function get(url: string) {
  if (offlineMode())
    throw new Error("Offline mode: API requests are disabled.");
  const r = await fetch(url);
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || "Request failed");
  return d;
}
export default function App() {
  const [network, setNetwork] = useState<any>(null),
    [tx, setTx] = useState<any>(null),
    [hash, setHash] = useState(""),
    [address, setAddress] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [tab, setTab] = useState("Overview");
  async function refresh() {
    setError("");
    setBusy(true);
    try {
      setNetwork(
        await get(
          `api/network${address ? "?address=" + encodeURIComponent(address) : ""}`,
        ),
      );
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!offlineMode()) void refresh();
  }, []);
  async function inspect(value = hash) {
    setBusy(true);
    setError("");
    setTx(null);
    try {
      const t = await get("api/transactions/" + value.trim());
      setTx(t);
      setTab("Overview");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function recent() {
    setBusy(true);
    setError("");
    try {
      const d = await get("api/recent");
      if (!d.hash)
        throw new Error(
          "No transactions in the latest five blocks. Paste a transaction hash to continue.",
        );
      setHash(d.hash);
      await inspect(d.hash);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function download() {
    const report = {
      generatedBy: "GIWA Builder Console",
      network,
      transaction: tx,
    };
    const url = URL.createObjectURL(
      new Blob([pretty(report)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "giwa-diagnostics.json";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="shell">
      <aside className="sidebar">
        <a className="brand" href="./">
          <span className="mark" />
          <span>
            GIWA<small>BUILDER CONSOLE</small>
          </span>
        </a>
        <nav className="nav" aria-label="Primary">
          <a className="active" href="#diagnostics">
            <Activity />
            Diagnostics
          </a>
          <a href="#tools">Builder tools</a>
          <a href="#network">
            <Blocks />
            Network status
          </a>
          <a href="#nonce">
            <Wallet />
            Nonce inspector
          </a>
          <a href="https://docs.giwa.io" target="_blank" rel="noreferrer">
            <ArrowUpRight />
            Documentation
          </a>
        </nav>
        <div className="sidebar-bottom">
          <span className="pill">
            <span className="dot" />
            Read-only tools
          </span>
          <p>
            Built for builders.
            <br />
            <strong>Independent community tooling.</strong>
          </p>
          <a href="https://github.com/vincenzofamoso/giwa-builder-console">
            View source ↗
          </a>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <span className="crumb">
            Workspace / <strong>Diagnostics</strong>
          </span>
          <span className="pill">
            <span className="dot" />
            GIWA Sepolia · 91342
          </span>
        </header>
        <div className="content">
          {offlineMode() && (
            <p className="notice">
              Offline report mode · All API requests are disabled.{" "}
              <a href="?">Return to live mode</a>
            </p>
          )}
          <section className="hero">
            <div>
              <span className="eyebrow">YOUR CHAIN, IN CONTEXT</span>
              <h1>Understand every transaction.</h1>
              <p>
                Inspect calls, check your connection and find the next step.
                <br />
                Live diagnostics for the GIWA testnet.
              </p>
            </div>
            <button
              className="button secondary"
              onClick={download}
              disabled={!network && !tx}
            >
              <Download />
              Export report
            </button>
          </section>
          {error && (
            <div className="notice error" role="alert">
              {error}
            </div>
          )}
          <section className="stats" aria-label="Network summary">
            <div className="stat">
              <label>Latest sealed block</label>
              <strong>
                {network ? Number(network.latest.number).toLocaleString() : "—"}
              </strong>
              <small>
                {network
                  ? `${network.latest.seconds}s since last block`
                  : "Waiting for RPC"}
              </small>
            </div>
            <div className="stat">
              <label>RPC round trip</label>
              <strong>{network ? `${network.latencyMs} ms` : "—"}</strong>
              <small>Head checks, including optional endpoints</small>
            </div>
            <div className="stat">
              <label>Flashblocks endpoint</label>
              <strong>
                {network
                  ? network.flashblocks.available
                    ? "Available"
                    : "Unavailable"
                  : "—"}
              </strong>
              <small>Preconfirmations are speculative</small>
            </div>
            <div className="stat">
              <label>Network health</label>
              <strong>
                {network
                  ? network.latest.stale
                    ? "Stale"
                    : network.warnings.length
                      ? "Partial"
                      : "Current"
                  : "—"}
              </strong>
              <small>
                {network
                  ? `${network.warnings.length} optional checks unavailable`
                  : "No status fabricated"}
              </small>
            </div>
          </section>
          <section className="panel" id="diagnostics">
            <div className="panel-head">
              <h2>
                <Search size={15} /> Transaction inspector
              </h2>
              <span>GIWA Sepolia transactions only</span>
            </div>
            <div className="panel-body">
              <form
                className="form-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  void inspect();
                }}
              >
                <div className="field">
                  <label htmlFor="hash">Transaction hash</label>
                  <input
                    id="hash"
                    className="mono"
                    value={hash}
                    onChange={(e) => setHash(e.target.value)}
                    placeholder="0x… paste a transaction hash"
                    required
                    pattern="0x[0-9a-fA-F]{64}"
                  />
                </div>
                <button className="button accent" disabled={busy}>
                  <Search />
                  {busy ? "Checking…" : "Inspect transaction"}
                </button>
              </form>
              <div className="hint">
                No wallet connection needed.{" "}
                <button
                  className="button secondary"
                  type="button"
                  onClick={recent}
                  disabled={busy}
                >
                  Use a recent transaction ↗
                </button>
              </div>
            </div>
          </section>
          <div className="grid-two">
            <section className="panel">
              <div className="panel-head">
                <h2>Transaction details</h2>
                {tx && (
                  <a
                    href={`https://sepolia-explorer.giwa.io/tx/${tx.hash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="status"
                  >
                    Open explorer <ArrowUpRight size={12} />
                  </a>
                )}
              </div>
              {tx ? (
                <>
                  <div className="tabs">
                    {["Overview", "Call data", "Events", "Report"].map((t) => (
                      <button
                        key={t}
                        className={tab === t ? "active" : ""}
                        onClick={() => setTab(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="panel-body">
                    {tab === "Overview" ? (
                      <>
                        <div
                          className={`notice ${tx.status === "reverted" ? "error" : tx.status === "success" ? "success" : ""}`}
                        >
                          <strong>{tx.status.toUpperCase()}</strong> ·{" "}
                          {tx.finality}
                          <br />
                          {tx.decoded.name}
                        </div>
                        <dl className="result-grid">
                          {[
                            ["From", tx.from],
                            ["To", tx.to || "Contract creation"],
                            ["Value", `${tx.value} ETH`],
                            ["Block", tx.block || "Pending"],
                            ["Nonce", tx.nonce],
                            ["Gas used", tx.gasUsed || "—"],
                            [
                              "Execution fee",
                              tx.executionFee ? `${tx.executionFee} ETH` : "—",
                            ],
                          ].map(([k, v]) => (
                            <div style={{ display: "contents" }} key={k}>
                              <dt>{k}</dt>
                              <dd className="mono">{v}</dd>
                            </div>
                          ))}
                        </dl>
                        <p className="hint">{tx.feeNote}</p>
                        {tx.suggestions.map((s: string) => (
                          <div className="notice" key={s}>
                            {s}
                          </div>
                        ))}
                        {tx.replay && (
                          <details>
                            <summary>Best-effort revert replay</summary>
                            <pre>{pretty(tx.replay)}</pre>
                          </details>
                        )}
                      </>
                    ) : (
                      <pre>
                        {pretty(
                          tab === "Call data"
                            ? tx.decoded
                            : tab === "Events"
                              ? tx.logs
                              : tx,
                        )}
                      </pre>
                    )}
                  </div>
                </>
              ) : (
                <div className="empty">
                  <Terminal />
                  <strong>A clear view of what happened.</strong>
                  <br />
                  Inspect a transaction to see its decoded call,
                  <br />
                  execution status and practical next steps.
                </div>
              )}
            </section>
            <div>
              <section className="panel" id="network">
                <div className="panel-head">
                  <h2>Chain checkpoints</h2>
                  <button
                    aria-label="Refresh network status"
                    className="button secondary"
                    onClick={refresh}
                    disabled={busy}
                  >
                    <RefreshCw />
                  </button>
                </div>
                <div className="panel-body">
                  {[
                    ["Sealed", network?.latest.number],
                    ["Safe", network?.safe],
                    ["Finalized", network?.finalized],
                    ["Pending (Flashblocks)", network?.flashblocks.pending],
                  ].map(([k, v]) => (
                    <div className="network-row" key={k}>
                      <span>{k}</span>
                      <strong className="mono">{v ?? "Unavailable"}</strong>
                    </div>
                  ))}
                  <p className="hint">
                    Sealed blocks can still reorganize. Safe and finalized refer
                    to settlement on Ethereum.
                  </p>
                  {network?.warnings.map((w: string) => (
                    <p className="status bad" key={w}>
                      {w}
                    </p>
                  ))}
                </div>
              </section>
              <section className="panel" id="nonce">
                <div className="panel-head">
                  <h2>Nonce inspector</h2>
                  <ShieldCheck size={16} />
                </div>
                <form
                  className="panel-body"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!offlineMode()) void refresh();
                  }}
                >
                  <div className="field">
                    <label htmlFor="address">Wallet address</label>
                    <input
                      id="address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="0x…"
                      pattern="0x[0-9a-fA-F]{40}"
                      required
                    />
                  </div>
                  <button className="button secondary" disabled={busy}>
                    Compare nonces
                  </button>
                  {network?.nonce && (
                    <>
                      <div className="network-row">
                        <span>Sealed / pending</span>
                        <strong>
                          {network.nonce.sealed} / {network.nonce.pending}
                        </strong>
                      </div>
                      <p className="hint">{network.nonce.note}</p>
                    </>
                  )}
                </form>
              </section>
            </div>
          </div>
          <Workbench
            transaction={tx}
            network={network}
            onImportReport={(report) => {
              setTx(report.transaction || null);
              setNetwork(report.network || null);
            }}
          />
          <div className="notice">
            Testnet environment · GIWA mainnet is under development. Reports
            describe the configured RPC’s view at the time of inspection.
          </div>
        </div>
        <footer>
          <span>GIWA Builder Console · Independent & open source</span>
          <span>Read-only by design. Your keys stay with you.</span>
        </footer>
      </main>
    </div>
  );
}
