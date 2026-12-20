import { expect, test } from "vitest";
import { zeroHash, encodeAbiParameters } from "viem";
import {
  attestationStatus,
  inspectAttestation,
  schemas,
} from "../src/server/dojang";
import { Diagnostics } from "../src/server/diagnostics";
test("expiry boundary, revocation and future issuance fail active status", () => {
  const a = { uid: "0x1", time: 10n, expirationTime: 20n, revocationTime: 0n };
  expect(attestationStatus(a, 20n).active).toBe(false);
  expect(attestationStatus({ ...a, revocationTime: 12n }, 15n).active).toBe(
    false,
  );
  expect(attestationStatus(a, 9n).active).toBe(false);
  expect(attestationStatus({ ...a, uid: zeroHash }, 15n).found).toBe(false);
});
test("decodes a false claim without trusting an active attestation and pins reads", async () => {
  const uid = "0x" + "11".repeat(32),
    attester = "0x" + "22".repeat(20),
    recipient = "0x" + "33".repeat(20);
  const d = new Diagnostics({
    getChainId: async () => 91342,
    getBlock: async () => ({ number: 100n, timestamp: 15n }),
    readContract: async ({ functionName, blockNumber }: any) => {
      expect(blockNumber).toBe(100n);
      return functionName === "getAttestation"
        ? {
            uid,
            attester,
            recipient,
            schema: schemas.address,
            time: 10n,
            expirationTime: 0n,
            revocationTime: 0n,
            data: encodeAbiParameters([{ type: "bool" }], [false]),
          }
        : { schema: "bool isVerified" };
    },
  });
  const r = await inspectAttestation(d, { uid, issuer: recipient });
  expect(r.active).toBe(true);
  if (!("claim" in r)) throw new Error("Expected found attestation");
  expect(r.claim).toMatchObject({ isVerified: false });
  expect(r.expectations?.issuer).toBe(false);
  expect(r.expectations?.recipient).toBeNull();
});
