export type CategorySummary = {
  id: string;
  name: string;
  description: string | null;
};

export type ProductSummary = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  unitPrice: string;
  stock: number;
  categoryId: string | null;
  category: CategorySummary | null;
  imageUrl: string | null;
  active: boolean;
};

export type ProductListResult = {
  products: ProductSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
