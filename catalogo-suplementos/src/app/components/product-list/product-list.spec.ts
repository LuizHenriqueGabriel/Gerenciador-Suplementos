import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';

import { ProductList } from './product-list';

describe('ProductList', () => {
  let component: ProductList;
  let fixture: ComponentFixture<ProductList>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductList],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductList);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Responde à carga inicial feita no ngOnInit.
    http
      .expectOne((req) => req.url.endsWith('/products'))
      .flush([], { headers: { 'X-Total-Count': '0' } });
  });
""
  afterEach(() => http.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('abre o formulário modal ao pedir um novo suplemento', () => {
    const dialog = TestBed.inject(MatDialog);
    const openSpy = vi
      .spyOn(dialog, 'open')
      .mockReturnValue({ afterClosed: () => of(undefined) } as never);

    component['openForm']();

    expect(openSpy).toHaveBeenCalledTimes(1);
  });

  it('recarrega a lista quando o formulário devolve um produto salvo', () => {
    const dialog = TestBed.inject(MatDialog);
    const saved = { id: 9, name: 'X', description: 'Y', price: 1, category: 'Z' };
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(saved) } as never);

    component['openForm']();

    http
      .expectOne((req) => req.url.endsWith('/products'))
      .flush([saved], { headers: { 'X-Total-Count': '1' } });
    expect(component['dataSource'].length).toBe(1);
  });
});
