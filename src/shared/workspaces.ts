import { z } from "zod";
import { parseABI } from "./abi";
const entry = z
  .object({
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(80),
    address: z
      .string()
      .regex(/^0x[0-9a-fA-F]{40}$/)
      .optional(),
    hash: z
      .string()
      .regex(/^0x[0-9a-fA-F]{64}$/)
      .optional(),
    abi: z.unknown(),
  })
  .strict();
export function parseWorkspaces(text: string) {
  if (text.length > 262144)
    throw new Error("Workspace library exceeds 256 KB.");
  const value = z
    .object({ version: z.literal(1), entries: z.array(entry).max(50) })
    .strict()
    .parse(JSON.parse(text));
  if (new Set(value.entries.map((e) => e.id)).size !== value.entries.length)
    throw new Error("Duplicate workspace IDs.");
  return {
    ...value,
    entries: value.entries.map((e) => ({ ...e, abi: parseABI(e.abi) })),
  };
}
export type WorkspaceLibrary = ReturnType<typeof parseWorkspaces>;
export const WORKSPACE_KEY = "giwa-console-workspaces-v1";
