export function escapeRegex(value: string) {
  return value.replace(/[|\{}()[\]^$+*?.]/g, '\$&');
}

export function paginationMeta(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit))
  };
}
