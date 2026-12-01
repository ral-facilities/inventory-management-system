import { z } from 'zod';

export const CodeContentSchema = z.object({
  entity_id: z.string(),
  type: z.enum(['item', 'system']),
});
