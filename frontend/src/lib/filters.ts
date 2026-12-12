import type { Category } from "../types";

export const CATEGORIES: Category[] = ["CONCERT", "CONFERENCE", "SPORTS", "THEATRE"];

export interface Filters {
  q: string;
  venue: string;
  category: Category | "";
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
}

export const EMPTY_FILTERS: Filters = {
  q: "",
  venue: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  minPrice: "",
  maxPrice: "",
};

const KEYS = Object.keys(EMPTY_FILTERS) as (keyof Filters)[];

/** Reads filters from the URL. An unknown category is ignored. */
export const parseFilters = (params: URLSearchParams): Filters => {
  const category = params.get("category") ?? "";
  return {
    q: params.get("q") ?? "",
    venue: params.get("venue") ?? "",
    category: (CATEGORIES as string[]).includes(category) ? (category as Category) : "",
    dateFrom: params.get("dateFrom") ?? "",
    dateTo: params.get("dateTo") ?? "",
    minPrice: params.get("minPrice") ?? "",
    maxPrice: params.get("maxPrice") ?? "",
  };
};

/** Empty values are skipped, so they are never sent to the API. */
export const filtersToParams = (filters: Filters): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const key of KEYS) {
    const value = filters[key].trim();
    if (value) out[key] = value;
  }
  return out;
};

export const hasActiveFilters = (filters: Filters): boolean =>
  Object.keys(filtersToParams(filters)).length > 0;

export interface FilterErrors {
  price?: string;
  date?: string;
}

export const validateFilters = (f: Filters): FilterErrors => {
  const errors: FilterErrors = {};
  if (f.minPrice !== "" && f.maxPrice !== "" && Number(f.minPrice) > Number(f.maxPrice)) {
    errors.price = "Min price must not be above max price";
  }
  if (f.dateFrom && f.dateTo && f.dateFrom > f.dateTo) {
    errors.date = "From date must not be after To date";
  }
  return errors;
};

export const CATEGORY_LABELS: Record<Category, string> = {
  CONCERT: "Concert",
  CONFERENCE: "Conference",
  SPORTS: "Sports",
  THEATRE: "Theatre",
};