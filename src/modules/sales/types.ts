export type SaleSummary = {
  id: string;
  invoiceNumber: string;
  controlNumber: string;
  customerName: string;
  customerRif: string;
  sellerId: string;
  sellerName: string;
  subtotal: string;
  vatAmount: string;
  total: string;
  paymentMethod: string;
  state: "completada" | "anulada";
  createdAt: string;
  itemCount: number;
};

export type SaleListResult = {
  sales: SaleSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sellers: Array<{ id: string; fullName: string }>;
};
