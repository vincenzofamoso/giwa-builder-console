export type RedactionOptions = {
  addresses: boolean;
  calldata: boolean;
  logs: boolean;
  urls: boolean;
  terms: string[];
};
export function redactReport(report: unknown, options: RedactionOptions) {
  if (
    options.terms.length > 20 ||
    options.terms.some((t) => t.length < 3 || t.length > 256)
  )
    throw new Error("Use up to 20 private terms, each 3–256 characters.");
  const terms = options.terms.map(
    (term) => new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"),
  );
  const redactedPaths: string[] = [];
  let nodes = 0;
  function maskText(value: string) {
    let out = value;
    if (options.urls)
      out = out.replace(/https?:\/\/[^\s"<>]+/gi, "[redacted URL]");
    if (options.addresses)
      out = out.replace(/0x[0-9a-f]{40}(?![0-9a-f])/gi, "[redacted address]");
    for (const pattern of terms) out = out.replace(pattern, "[redacted term]");
    return out;
  }
  function walk(value: any, path: string, depth: number): any {
    if (++nodes > 20000 || depth > 20)
      throw new Error("Report is too complex.");
    if (typeof value === "string") return maskText(value);
    if (Array.isArray(value))
      return value.map((v, i) => walk(v, path + "/" + i, depth + 1));
    if (value && typeof value === "object") {
      const out: Record<string, any> = {};
      for (const [key, v] of Object.entries(value)) {
        const p = path + "/" + key;
        if (options.logs && key.toLowerCase() === "logs") {
          out[key] = [];
          redactedPaths.push(p);
        } else if (
          options.calldata &&
          ["calldata", "input", "output", "data"].includes(key.toLowerCase())
        ) {
          out[key] = "[redacted bytes]";
          redactedPaths.push(p);
        } else {
          const maskedKey = maskText(key);
          if (maskedKey !== key) redactedPaths.push(p);
          out[maskedKey] = walk(v, p, depth + 1);
        }
      }
      return out;
    }
    return typeof value === "bigint" ? value.toString() : value;
  }
  return {
    sanitized: true,
    report: walk(report, "", 0),
    redactedPaths: redactedPaths.map(maskText),
    note: "Review this preview before sharing. Redaction is best effort and cannot establish that arbitrary contract data is private-information free. Sanitized exports are shareable bundles, not original diagnostic snapshots.",
  };
}
export function issueDraft(sanitized: ReturnType<typeof redactReport>) {
  const preview =
    "## Diagnostic report\n\nGIWA Sepolia (91342). Historical observations; please describe the expected and actual behavior.\n\n```json\n" +
    JSON.stringify(sanitized, null, 2) +
    "\n```";
  const root =
    "https://github.com/vincenzofamoso/giwa-builder-console/issues/new?title=Diagnostic%20report&body=";
  return {
    preview,
    url:
      (root + encodeURIComponent(preview)).length <= 6000
        ? root + encodeURIComponent(preview)
        : null,
    note: "Opening the issue editor does not submit it. For larger reports, download the sanitized bundle and attach it manually.",
  };
}
