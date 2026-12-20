import { z } from "zod";
import { parseAbi, decodeAbiParameters, zeroHash } from "viem";
import { addressInput, hashInput } from "./rpc-support";
import type { Diagnostics } from "./diagnostics";
export const EAS = "0x4200000000000000000000000000000000000021";
const REGISTRY = "0x4200000000000000000000000000000000000020";
export const schemas = {
  address: "0x072d75e18b2be4f89a13a7147240477481c4b526d5795802acba59046b426e08",
  code: "0x55ac1369dac97522d062b89ffdc4e752b48fbeba86915fdb956c7c2d0501d280",
  balance: "0x77bf88ca262cc63e1b185dccd870aacc5320b8987ef6c7169920f265fe6ab5e9",
  root: "0x369faa9c2cd261c45be3db5e230b585f5f1abecf8e12be575bb543e917e6db52",
};
const abi = parseAbi([
  "function getAttestation(bytes32 uid) view returns ((bytes32 uid,bytes32 schema,uint64 time,uint64 expirationTime,uint64 revocationTime,bytes32 refUID,address recipient,address attester,bool revocable,bytes data))",
  "function getSchema(bytes32 uid) view returns ((bytes32 uid,address resolver,bool revocable,string schema))",
]);
const input = z
  .object({
    uid: hashInput,
    issuer: addressInput.optional(),
    recipient: addressInput.optional(),
    schema: hashInput.optional(),
  })
  .strict();
export function attestationStatus(a: any, now: bigint) {
  return {
    found: a.uid !== zeroHash,
    revoked: a.revocationTime !== 0n,
    expired: a.expirationTime !== 0n && a.expirationTime <= now,
    issued: a.time > 0n && a.time <= now,
    active:
      a.uid !== zeroHash &&
      a.time > 0n &&
      a.time <= now &&
      a.revocationTime === 0n &&
      (a.expirationTime === 0n || a.expirationTime > now),
  };
}
function decodeClaim(a: any) {
  try {
    const schema = a.schema.toLowerCase();
    if (schema === schemas.address) {
      if (a.data.length !== 66) throw new Error();
      const [isVerified] = decodeAbiParameters([{ type: "bool" }], a.data);
      return { kind: "Verified Address", isVerified };
    }
    if (schema === schemas.code) {
      const [codeHash, domain] = decodeAbiParameters(
        [{ type: "bytes32" }, { type: "string" }],
        a.data,
      );
      return { kind: "Verified Code", codeHash, domain };
    }
    if (schema === schemas.balance) {
      const [balance, salt, proofs] = decodeAbiParameters(
        [{ type: "uint256" }, { type: "bytes32" }, { type: "bytes32[]" }],
        a.data,
      );
      return {
        kind: "Verified Balance",
        balance,
        salt,
        proofs,
        note: "Decoded payload only; no Merkle-proof validation is performed.",
      };
    }
    if (schema === schemas.root) {
      const [coinType, snapshotAt, leafCount, totalAmount, root] =
        decodeAbiParameters(
          [
            { type: "uint256" },
            { type: "uint64" },
            { type: "uint192" },
            { type: "uint256" },
            { type: "bytes32" },
          ],
          a.data,
        );
      return {
        kind: "Balance Root",
        coinType,
        snapshotAt,
        leafCount,
        totalAmount,
        root,
      };
    }
    return { kind: "Unknown schema", raw: a.data };
  } catch {
    return { kind: "Malformed schema payload", raw: a.data };
  }
}
export async function inspectAttestation(d: Diagnostics, value: unknown) {
  const p = input.parse(value);
  await d.assertNetwork();
  const block = await d.rpc.getBlock({ blockTag: "latest" });
  const a = await d.rpc.readContract({
    address: EAS,
    abi,
    functionName: "getAttestation",
    args: [p.uid],
    blockNumber: block.number,
  });
  const status = attestationStatus(a, block.timestamp);
  if (!status.found)
    return { chainId: 91342, uid: p.uid, block: block.number, ...status };
  if (a.uid.toLowerCase() !== p.uid.toLowerCase())
    throw new Error("Attestation UID mismatch");
  let schemaRecord = null,
    schemaNote = null;
  try {
    schemaRecord = await d.rpc.readContract({
      address: REGISTRY,
      abi,
      functionName: "getSchema",
      args: [a.schema],
      blockNumber: block.number,
    });
  } catch {
    schemaNote = "Schema registry read unavailable";
  }
  const matches = (expected: string | undefined, actual: string) =>
    expected ? expected.toLowerCase() === actual.toLowerCase() : null;
  return {
    chainId: 91342,
    block: block.number,
    chainTime: block.timestamp,
    ...status,
    attestation: a,
    schemaRecord,
    schemaNote,
    claim: decodeClaim(a),
    expectations: {
      issuer: matches(p.issuer, a.attester),
      recipient: matches(p.recipient, a.recipient),
      schema: matches(p.schema, a.schema),
    },
    note: "Active means unrevoked and unexpired at this sealed block, not trusted or eligible. Compare issuer, recipient, schema and decoded claim with your application policy. This inspector does not issue, revoke, sign or authorize access.",
  };
}
