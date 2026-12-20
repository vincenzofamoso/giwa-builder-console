import type { Diagnostics } from "./diagnostics";
import { addressInput } from "./rpc-support";
export const proxySlots = {
  implementation:
    "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc",
  admin: "0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103",
  beacon: "0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50",
} as const;
export function slotAddress(word: unknown) {
  if (typeof word !== "string" || !/^0x0{24}[0-9a-fA-F]{40}$/.test(word))
    throw new Error("Invalid address slot response");
  return /^0x0{64}$/.test(word) ? null : "0x" + word.slice(-40);
}
export function cloneImplementation(code: string) {
  return (
    /^0x363d3d373d3d3d363d73([0-9a-fA-F]{40})5af43d82803e903d91602b57fd5bf3$/
      .exec(code)?.[1]
      ?.replace(/^/, "0x") || null
  );
}
export async function inspectProxy(d: Diagnostics, value: unknown) {
  const address = addressInput.parse(value);
  await d.assertNetwork();
  const block = await d.rpc.getBlockNumber();
  const tag = "0x" + block.toString(16);
  const [code, ...words] = await Promise.all([
    d.rpc.request({ method: "eth_getCode", params: [address, tag] }),
    ...Object.values(proxySlots).map((slot) =>
      d.rpc.request({
        method: "eth_getStorageAt",
        params: [address, slot, tag],
      }),
    ),
  ]);
  const [implementation, admin, beacon] = words.map(slotAddress);
  const clone = cloneImplementation(code);
  let beaconImplementation = null;
  if (beacon && !implementation)
    beaconImplementation = slotAddress(
      await d.rpc.request({
        method: "eth_call",
        params: [{ to: beacon, data: "0x5c60da1b" }, tag],
      }),
    );
  return {
    address,
    block,
    hasCode: code !== "0x",
    patterns: [
      ...(clone ? ["EIP-1167 minimal clone"] : []),
      ...(implementation ? ["ERC-1967 implementation slot"] : []),
      ...(beacon ? ["ERC-1967 beacon slot"] : []),
    ],
    implementation: implementation || clone,
    adminSlot: admin,
    beacon,
    beaconImplementation,
    note: "Slot values and recognized bytecode are observations, not a security assessment. No match does not rule out other proxy patterns; an admin slot does not prove current upgrade authority.",
  };
}
