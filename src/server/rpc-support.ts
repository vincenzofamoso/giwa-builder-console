import { z } from "zod";
export const hashInput = z.string().regex(/^0x[0-9a-fA-F]{64}$/);
export const addressInput = z.string().regex(/^0x[0-9a-fA-F]{40}$/);
export const hexInput = z
  .string()
  .regex(/^0x(?:[0-9a-fA-F]{2})*$/)
  .max(131074);
export function unsupported(error: any) {
  for (let e = error, n = 0; e && n < 8; e = e.cause, n++)
    if (e.code === -32601 || e.code === 4200) return true;
  return false;
}
export async function capability(
  client: any,
  method: string,
  params: unknown[],
) {
  try {
    return {
      available: true,
      method,
      result: await client.request({ method, params }),
    };
  } catch (error) {
    if (unsupported(error))
      return {
        available: false,
        method,
        reason: "This RPC does not support this method.",
      };
    throw error;
  }
}
