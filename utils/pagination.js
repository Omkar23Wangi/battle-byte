import { DEFAULT_PAGE_SIZE } from "@/constants";

/**
 * Parse and normalize pagination params from a request/object
 */
export function getPaginationParams(params = {}) {
  const page = Math.max(1, parseInt(params.page || 1, 10));
  const pageSize = Math.min(100, Math.max(1, parseInt(params.pageSize || DEFAULT_PAGE_SIZE, 10)));
  const offset = (page - 1) * pageSize;
  return { page, pageSize, offset };
}

/**
 * Build pagination metadata object
 */
export function buildPaginationMeta(page, pageSize, total) {
  const totalPages = Math.ceil(total / pageSize);
  return {
    page,
    pageSize,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
