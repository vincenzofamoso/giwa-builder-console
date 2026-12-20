import { api, Result } from "./ui";
import { usePolling } from "./usePolling";
import { healthSummary } from "../../shared/health";
export default function HealthTool() {
  const watcher = usePolling(
    async (signal) => {
      const start = performance.now();
      const value = await api("health", undefined, signal);
      return {
        ...value,
        browserLatencyMs: Math.round(performance.now() - start),
      };
    },
    { interval: 10000, duration: 600000, terminal: () => false },
  );
  const samples = watcher.samples.slice(-60),
    max = Math.max(1, ...samples.map((s) => s.value?.browserLatencyMs || 0));
  return (
    <div className="tool-form">
      <p>
        Measure every ten seconds for up to ten minutes. Hidden tabs pause
        requests; no background server worker is created. Graph points show
        successful request latency, red marks show failed requests.
      </p>
      <button disabled={watcher.running} onClick={watcher.start}>
        Start health history
      </button>
      <button disabled={!watcher.running} onClick={watcher.stop}>
        Stop health history
      </button>
      <p role="status">{watcher.running ? "Recording" : "Stopped"}</p>
      <Result value={healthSummary(samples)} />
      <svg
        viewBox="0 0 600 150"
        role="img"
        aria-label="RPC latency samples, with failures marked in red"
      >
        {samples.map((s, i) => (
          <circle
            key={i}
            cx={10 + (i * 580) / 59}
            cy={
              s.error
                ? 140
                : 140 - ((s.value?.browserLatencyMs || 0) / max) * 120
            }
            r="4"
            fill={s.error ? "#ef6666" : "#68e6bf"}
          >
            <title>
              {new Date(s.at).toISOString()}:{" "}
              {s.error || `${s.value?.browserLatencyMs} ms`}
            </title>
          </circle>
        ))}
      </svg>
      <Result value={samples} />
    </div>
  );
}
