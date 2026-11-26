import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});

export type Pagination = z.infer<typeof paginationSchema>;

export interface PaginatedResult<TItem> {
  readonly data: readonly TItem[];
  readonly pagination: Pagination;
}

export function paginatedResponseSchema<TItem extends z.ZodType>(itemSchema: TItem) {
  return z.object({
    data: z.array(itemSchema),
    pagination: paginationSchema,
  });
}

export function dataResponseSchema<TItem extends z.ZodType>(itemSchema: TItem) {
  return z.object({ data: itemSchema });
}

export const apiErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().nullable().optional(),
    requestId: z.string().nullable().optional(),
  }),
});

export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;

export interface PageRequest {
  readonly page: number;
  readonly pageSize: number;
}

export function paginate<TItem>(
  items: readonly TItem[],
  { page, pageSize }: PageRequest,
): PaginatedResult<TItem> {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    data: items.slice(start, start + pageSize),
    pagination: { page: safePage, pageSize, totalItems, totalPages },
  };
}
