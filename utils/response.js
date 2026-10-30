/**
 * Standardized success response
 */
export function successResponse(data = null, message = "Success", extra = {}) {
  return { success: true, message, data, ...extra };
}

/**
 * Standardized error response
 */
export function errorResponse(message = "An error occurred", code = "INTERNAL_ERROR", errors = null) {
  return { success: false, message, code, ...(errors ? { errors } : {}) };
}

/**
 * Standardized paginated response
 */
export function paginatedResponse(data, pagination) {
  return {
    success: true,
    data,
    pagination: {
      page: pagination.page,
      pageSize: pagination.pageSize,
      total: pagination.total,
      totalPages: Math.ceil(pagination.total / pagination.pageSize),
      hasNextPage: pagination.page < Math.ceil(pagination.total / pagination.pageSize),
      hasPrevPage: pagination.page > 1,
    },
  };
}
