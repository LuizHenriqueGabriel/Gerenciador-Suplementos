import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { PagedResult, Product, ProductQuery } from '../models/product';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/products';

  /** GET /products com busca (q), filtro, ordenação e paginação do json-server. */
  list(query: ProductQuery = {}): Observable<PagedResult<Product>> {
    let params = new HttpParams();

    if (query.search?.trim()) params = params.set('q', query.search.trim());
    if (query.category) params = params.set('category', query.category);
    if (query.sort) {
      params = params.set('_sort', query.sort).set('_order', query.order ?? 'asc');
    }
    if (query.page) params = params.set('_page', query.page);
    if (query.limit) params = params.set('_limit', query.limit);

    return this.http.get<Product[]>(this.apiUrl, { params, observe: 'response' }).pipe(
      map((res) => ({
        items: res.body ?? [],
        // json-server devolve o total no header X-Total-Count (só quando há _page/_limit)
        total: Number(res.headers.get('X-Total-Count') ?? res.body?.length ?? 0),
      })),
    );
  }

  getById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  create(product: Product): Observable<Product> {
    return this.http.post<Product>(this.apiUrl, product);
  }

  update(id: number, product: Product): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/${id}`, product);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
