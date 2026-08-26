export const EMPTY_FILTERS = {
  search: "",
  gender: "",
  department: "",
  university: "",
  sort: "newest",
};

export function hasActiveDashboardFilters(filters) {
  return Boolean(
    filters.search ||
      filters.gender ||
      filters.department ||
      filters.university ||
      filters.sort !== "newest"
  );
}
