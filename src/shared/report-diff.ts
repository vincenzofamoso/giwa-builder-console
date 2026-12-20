export function compareReports(
  before: unknown,
  after: unknown,
  ignoreTimestamps = false,
) {
  function flatten(root: unknown) {
    const leaves = new Map<string, unknown>();
    function visit(v: any, path: string) {
      if (v && typeof v === "object" && Object.keys(v).length) {
        for (const key of Object.keys(v)) {
          if (ignoreTimestamps && ["checkedAt", "generatedAt"].includes(key))
            continue;
          visit(
            v[key],
            path + "/" + key.replaceAll("~", "~0").replaceAll("/", "~1"),
          );
        }
      } else leaves.set(path, v);
    }
    visit(root, "");
    return leaves;
  }
  const a = flatten(before),
    b = flatten(after),
    changes: any[] = [];
  let total = 0;
  for (const path of new Set([...a.keys(), ...b.keys()])) {
    if (
      a.has(path) === b.has(path) &&
      JSON.stringify(a.get(path)) === JSON.stringify(b.get(path))
    )
      continue;
    total++;
    if (changes.length < 2000)
      changes.push({
        path,
        before: a.has(path)
          ? { present: true, value: a.get(path) }
          : { present: false },
        after: b.has(path)
          ? { present: true, value: b.get(path) }
          : { present: false },
      });
  }
  return {
    changes,
    total,
    truncated: total > changes.length,
    ignoreTimestamps,
    note: "Structural snapshot comparison. Different observation times or provider views do not by themselves prove a reorganization.",
  };
}
