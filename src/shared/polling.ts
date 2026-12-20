export type Sample = { at: number; value?: any; error?: string };
export class Poller {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private controller = new AbortController();
  private started = 0;
  constructor(
    private fetcher: (signal: AbortSignal) => Promise<any>,
    private receive: (sample: Sample) => void,
    private done: () => void,
    private hidden = () => false,
    private interval = 5000,
    private duration = 900000,
    private terminal = (v: any) => v?.finality === "finalized",
  ) {}
  start() {
    this.started = Date.now();
    void this.tick();
  }
  stop() {
    this.controller.abort();
    clearTimeout(this.timer);
  }
  private async tick() {
    if (this.controller.signal.aborted) return;
    if (Date.now() - this.started >= this.duration) {
      this.stop();
      this.done();
      return;
    }
    if (!this.hidden()) {
      try {
        const value = await this.fetcher(this.controller.signal);
        if (this.controller.signal.aborted) return;
        this.receive({ at: Date.now(), value });
        if (this.terminal(value)) {
          this.stop();
          this.done();
          return;
        }
      } catch (error: any) {
        if (!this.controller.signal.aborted)
          this.receive({
            at: Date.now(),
            error: error.message || "Request failed",
          });
      }
    }
    if (!this.controller.signal.aborted)
      this.timer = setTimeout(() => void this.tick(), this.interval);
  }
}
export function timeline(samples: Sample[]) {
  const rows: any[] = [];
  let previous: any;
  for (const sample of samples) {
    if (sample.error) {
      rows.push({ observedAt: sample.at, error: sample.error });
      continue;
    }
    const v = sample.value;
    if (!v) continue;
    const rank = ["pending", "preconfirmed", "sealed", "safe", "finalized"];
    const changed =
      previous &&
      ((previous.blockHash &&
        v.blockHash &&
        previous.blockHash !== v.blockHash) ||
        rank.indexOf(v.finality) < rank.indexOf(previous.finality));
    if (!previous || v.finality !== previous.finality || changed)
      rows.push({
        observedAt: sample.at,
        stage: v.finality,
        block: v.block,
        blockHash: v.blockHash,
        reorgSuspected: !!changed,
      });
    previous = v;
  }
  return rows;
}
