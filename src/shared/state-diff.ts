export function stateChanges(diff: any) {
  if (
    !diff ||
    typeof diff.pre !== "object" ||
    !diff.pre ||
    typeof diff.post !== "object" ||
    !diff.post ||
    Array.isArray(diff.pre) ||
    Array.isArray(diff.post)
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
    const existed = Object.hasOwn(diff.pre, address),
      exists = Object.hasOwn(diff.post, address);
    if (!existed || !exists)
      rows.push({
        address,
        field: "account",
        change: exists ? "created" : "removed",
      });
    for (const field of ["balance", "nonce", "code"]) {
      // Geth includes unchanged basic fields only on the pre side.
      if (existed && exists && !Object.hasOwn(after, field)) continue;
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
          change:
            a === undefined
              ? "inserted"
              : b === undefined
                ? "cleared"
                : "updated",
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
    note: "Geth diff-mode semantics: basic fields omitted from post are unchanged when the account exists on both sides. Storage insertions/clears and account creation/removal are labelled separately. Null is an omitted tracer value, not a numeric zero. This is not an ERC-20 balance index.",
  };
}
