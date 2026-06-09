export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export function paginate<T>(data: T[], total: number, page: number, pageSize: number): Paginated<T> {
  return {
    data,
    meta: {
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

export function paginationParams(page = 1, pageSize = 20): { skip: number; take: number } {
  const p = Math.max(1, +page || 1);
  const ps = Math.min(100, Math.max(1, +pageSize || 20));
  return { skip: (p - 1) * ps, take: ps };
}
