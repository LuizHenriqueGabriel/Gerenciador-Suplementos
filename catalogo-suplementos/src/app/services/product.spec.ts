import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ProductService } from './product';

describe('ProductService', () => {
  let service: ProductService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('list() envia parâmetros de busca, ordenação e paginação e lê X-Total-Count', () => {
    let result: any;
    service
      .list({ search: 'whey', sort: 'price', order: 'desc', page: 2, limit: 5 })
      .subscribe((r) => (result = r));

    const req = http.expectOne((r) => r.url === 'http://localhost:3000/products');
    expect(req.request.params.get('q')).toBe('whey');
    expect(req.request.params.get('_sort')).toBe('price');
    expect(req.request.params.get('_order')).toBe('desc');
    expect(req.request.params.get('_page')).toBe('2');
    expect(req.request.params.get('_limit')).toBe('5');

    req.flush([{ id: 1, name: 'A', description: 'd', price: 1, category: 'c' }], {
      headers: { 'X-Total-Count': '12' },
    });
    expect(result.total).toBe(12);
    expect(result.items.length).toBe(1);
  });
});
