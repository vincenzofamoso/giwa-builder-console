import { decodeFunctionData, type Abi, type Hex } from "viem";
export function parseABI(value: unknown): Abi {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  if (typeof text !== "string" || text.length > 100_000)
    throw new Error("ABI must be smaller than 100 KB.");
  const data = JSON.parse(text);
  const entries = Array.isArray(data) ? data : data?.abi;
  if (!Array.isArray(entries) || entries.length > 1000)
    throw new Error(
      "Use a JSON ABI array or an artifact containing abi (maximum 1000 entries).",
    );
  let nodes = 0;
  function validate(items: any[], depth = 0) {
    if (depth > 10) throw new Error("ABI nesting is too deep.");
    for (const item of items) {
      if (
        ++nodes > 5000 ||
        !item ||
        typeof item !== "object" ||
        typeof item.type !== "string"
      )
        throw new Error("Invalid ABI entry.");
      for (const key of ["inputs", "outputs", "components"])
        if (item[key] !== undefined) {
          if (!Array.isArray(item[key]))
            throw new Error("Invalid ABI parameters.");
          validate(item[key], depth + 1);
        }
    }
  }
  validate(entries);
  return entries as Abi;
}
export function decodeManualCall(abi: Abi, calldata: string) {
  if (!/^0x(?:[a-fA-F0-9]{2})*$/.test(calldata) || calldata.length > 131074)
    throw new Error("Use hex calldata up to 64 KB.");
  const decoded = decodeFunctionData({ abi, data: calldata as Hex });
  return {
    ...decoded,
    source: "User-provided ABI",
    note: "A successful decode does not verify this ABI against the deployed contract.",
  };
}
