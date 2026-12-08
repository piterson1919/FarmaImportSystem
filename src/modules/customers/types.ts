export type CustomerSummary = {
  id: string;
  name: string;
  rif: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  createdAt: string;
};

export type CustomerListResult = {
  customers: CustomerSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};
