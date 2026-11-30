export interface Product {
  id?: number; // gerado pelo json-server ao criar
  name: string;
  description: string;
  price: number;
  category: string;
}

/** Parâmetros aceitos na listagem (busca, filtro, ordenação e paginação). */
export interface ProductQuery {
  search?: string;
  category?: string;
  sort?: keyof Product;
  order?: 'asc' | 'desc';
  page?: number; // começa em 1
  limit?: number;
}

/** Resposta paginada: itens da página + total de registros. */
export interface PagedResult<T> {
  items: T[];
  total: number;
}