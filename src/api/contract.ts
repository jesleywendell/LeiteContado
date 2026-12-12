/**
 * The contract between the app and the server: one definition of what is asked and what
 * is answered, so both sides are checked by the same schema.
 *
 * Only the total of each category, month by month, leaves the phone. No name, no item,
 * no day. Who is asking is decided from the device key in the header, never from the body.
 */
import { z } from 'zod';
import { COMMUNITY_CODE_PATTERN } from '../domain/community-code';
import { MONTH_ID_PATTERN } from '../domain/month';
import { CATEGORY_IDS, type CommunityAverages } from '../domain/types';

// Every complaint a person may read is in Portuguese. A schema that has no message of its own
// falls back to this one, so no English default reaches the screen.
z.config({ customError: () => 'Confira o que foi preenchido.' });

export const MAX_SYNC_MONTHS = 24;

/** An average of fewer producers would let a neighbour read another's spending. */
export const MIN_OTHERS_FOR_AVERAGE = 3;
const MAX_REAIS_PER_CATEGORY = 1_000_000;

export const categorySchema = z.enum(CATEGORY_IDS);
export const monthSchema = z.string().regex(MONTH_ID_PATTERN, 'Mês inválido.');
export const communityCodeSchema = z.string().regex(COMMUNITY_CODE_PATTERN, 'Confira o código da comunidade.');

/** 32 random bytes, in base64url, made on the phone. */
export const deviceKeySchema = z.string().regex(/^[A-Za-z0-9_-]{32,128}$/, 'Aparelho não identificado.');

export const syncRequestSchema = z.object({
  communityCode: communityCodeSchema,
  months: z
    .array(
      z.object({
        month: monthSchema,
        totals: z.partialRecord(categorySchema, z.number().positive().max(MAX_REAIS_PER_CATEGORY)),
      }),
    )
    .max(MAX_SYNC_MONTHS)
    .refine((months) => new Set(months.map(({ month }) => month)).size === months.length, 'Mês repetido.'),
});
export type SyncRequest = z.infer<typeof syncRequestSchema>;

export const syncResponseSchema = z.object({
  communityName: z.string(),
  syncedAt: z.number().int(),
  months: z.record(
    monthSchema,
    z.object({
      others: z.number().int().positive(),
      average: z.record(categorySchema, z.number().min(0)),
    }),
  ),
}) satisfies z.ZodType<CommunityAverages>;

export const apiErrorSchema = z.object({ error: z.object({ code: z.string(), message: z.string() }) });
