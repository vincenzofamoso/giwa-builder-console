import { expect, test } from "vitest";
import { encodeEventTopics, parseAbi, encodeAbiParameters } from "viem";
import { decodeEvents } from "../src/shared/events";
test("decodes fungible events and preserves unmatched indexed NFT layouts", () => {
  const abi = parseAbi([
    "event Transfer(address indexed from,address indexed to,uint256 value)",
  ]);
  const topics = encodeEventTopics({
    abi,
    eventName: "Transfer",
    args: {
      from: "0x0000000000000000000000000000000000000001",
      to: "0x0000000000000000000000000000000000000002",
    },
  });
  const log = {
    topics,
    data: encodeAbiParameters([{ type: "uint256" }], [42n]),
  };
  expect(decodeEvents([log])[0].args).toHaveProperty("value", 42n);
  const nft = { topics: [...topics, "0x" + "0".repeat(64)], data: "0x" };
  expect(decodeEvents([nft])[0].raw).toEqual(nft);
  expect(decodeEvents([nft])[0].name).toBe("Unknown event");
});
