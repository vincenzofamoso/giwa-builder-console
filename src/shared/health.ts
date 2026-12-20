import type { Sample } from "./polling";
export function healthSummary(samples: Sample[]) {
  const successful = samples.filter(
    (s) => !s.error && Number.isFinite(s.value?.browserLatencyMs),
  );
  return {
    observations: samples.length,
    failures: samples.filter((s) => !!s.error).length,
    stale: successful.filter((s) => s.value.latest?.stale).length,
    meanLatencyMs: successful.length
      ? Math.round(
          successful.reduce((a, s) => a + s.value.browserLatencyMs, 0) /
            successful.length,
        )
      : null,
    note: "Measurements apply only to this browser session. Failed requests are counted separately and are not zero-latency samples.",
  };
}
