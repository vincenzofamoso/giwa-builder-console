import { timeline, type Sample } from "./polling";
export function observedTiming(samples: Sample[]) {
  const rows = timeline(samples);
  const unstable = rows.some((r) => r.reorgSuspected);
  const first = (stage: string) =>
    rows.find((r) => r.stage === stage)?.observedAt ?? null;
  const preconfirmed = first("preconfirmed"),
    sealed = first("sealed"),
    safe = first("safe"),
    finalized = first("finalized");
  const delta = (a: number | null, b: number | null) =>
    !unstable && a !== null && b !== null && b >= a ? b - a : null;
  return {
    preconfirmed,
    sealed,
    safe,
    finalized,
    preconfirmedToSealedMs: delta(preconfirmed, sealed),
    sealedToSafeMs: delta(sealed, safe),
    sealedToFinalizedMs: delta(sealed, finalized),
    unstable,
    note: "Browser observation intervals, not consensus latency. Null means a stage was missed or the sequence was unstable. Poll cadence, endpoint lag and network latency affect these measurements.",
  };
}
