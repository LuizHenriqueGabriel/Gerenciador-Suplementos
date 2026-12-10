export interface Product {
  id?: number; // gerado pelo json-server ao criar
  name: string;
  description: string;
  price: number;
  category: string;
}

export interface ProductQuery {
  search?: string;
  category?: string;
  sort?: keyof Product;
  order?: 'asc' | 'desc';
  page?: number; // começa em 1
  limit?: number;
}

export interface PagedResult<T> {
  items: T[];
  total: number;
}