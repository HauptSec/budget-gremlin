import { z } from "zod";
import type { Transaction } from "../../packages/shared/schema.ts";

export const tagRuleSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(100),
  contains: z.string().trim().min(3).max(100),
  tag: z.string().trim().min(1).max(40),
  enabled: z.boolean().default(true),
});
export type TagRule = z.infer<typeof tagRuleSchema> & { id: string };
export function applyTagRules(tx: Transaction, rules: TagRule[]): Transaction {
  if (
    tx.transfer_id ||
    tx.allocations.some((a) => a.category_id === "transfer")
  )
    return tx;
  const text = `${tx.merchant} ${tx.raw_description}`
    .normalize("NFKC")
    .toLowerCase();
  const tags = rules
    .filter(
      (r) =>
        r.enabled && text.includes(r.contains.normalize("NFKC").toLowerCase()),
    )
    .map((r) => r.tag);
  if (!tags.length) return tx;
  return {
    ...tx,
    allocations: tx.allocations.map((a) => ({
      ...a,
      tags: [...new Set([...a.tags, ...tags])],
    })),
  };
}
