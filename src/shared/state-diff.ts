export function stateChanges(diff: any) {
  if (
    !diff ||
    typeof diff.pre !== "object" ||
    !diff.pre ||
    typeof diff.post !== "object" ||
    !diff.post
  )
    throw new Error("RPC returned an invalid prestate diff");
  const rows: any[] = [];
  let truncated = false;
  const accounts = new Set([
    ...Object.keys(diff.pre),
    ...Object.keys(diff.post),
  ]);
  for (const address of accounts) {
    const before = diff.pre[address] || {},
      after = diff.post[address] || {};
    for (const field of ["balance", "nonce", "code"]) {
      if (before[field] !== after[field] && (field in before || field in after))
        rows.push({
          address,
          field,
          before: before[field] ?? null,
          after: after[field] ?? null,
        });
    }
    const slots = new Set([
      ...Object.keys(before.storage || {}),
      ...Object.keys(after.storage || {}),
    ]);
    for (const slot of slots) {
      if (rows.length >= 1000) {
        truncated = true;
        break;
      }
      const a = before.storage?.[slot],
        b = after.storage?.[slot];
      if (a !== b)
        rows.push({
          address,
          field: "storage",
          slot,
          before: a ?? null,
          after: b ?? null,
        });
    }
    if (rows.length >= 1000) {
      truncated = true;
      break;
    }
  }
  return {
    changes: rows.slice(0, 1000),
    truncated,
    note: "Null means omitted by the tracer, not a zero value. Diff semantics and coverage depend on the provider; this is not an ERC-20 balance index.",
  };
}
