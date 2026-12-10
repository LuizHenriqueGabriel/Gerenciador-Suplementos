import { ComponentFixture, TestBed } from '@angular/core/testing';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { ProductList } from './product-list';

registerLocaleData(localePt, 'pt-BR');

describe('ProductList', () => {
  let component: ProductList;
  let fixture: ComponentFixture<ProductList>;
  let http: HttpTestingController;

  let snackBarOpen: ReturnType<typeof vi.fn>;

  beforeEach(async () => {


    snackBarOpen = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ProductList],

      providers: [provideHttpClient(), provideHttpClientTesting()],

    
    })

   
      .overrideComponent(ProductList, { add: { providers: [{ provide: MatSnackBar, useValue: { open: snackBarOpen } }] } })

    
      .compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductList);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Responde à carga inicial feita no ngOnInit.
    http
      .expectOne((req) => req.url.endsWith('/products'))
      .flush([], { headers: { 'X-Total-Count': '0' } });
  });

  afterEach(() => http.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('encerra o carregamento e renderiza os produtos retornados', async () => {
    const product = { id: 1, name: 'Whey Protein', description: 'Proteína', price: 119.9, category: 'Proteínas' };

    component['loadProducts']();
    http
      .expectOne((req) => req.url.endsWith('/products'))
      .flush([product], { headers: { 'X-Total-Count': '1' } });

    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).not.toContain('Carregando suplementos...');
    expect(text).toContain('Whey Protein');
    expect(text).toContain('R$');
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

  
    expect(snackBarOpen).toHaveBeenCalledWith('Suplemento cadastrado com sucesso.', 'Fechar', { duration: 3000 });

    http
      .expectOne((req) => req.url.endsWith('/products'))
      .flush([saved], { headers: { 'X-Total-Count': '1' } });
    expect(component['dataSource'].length).toBe(1);
  });

  it('exibe sucesso ao editar um suplemento', () => {


    const dialog = TestBed.inject(MatDialog);


    const product = { id: 9, name: 'X', description: 'Y', price: 1, category: 'Z' };


    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(product) } as never);


    component['openForm'](product);


    expect(snackBarOpen).toHaveBeenCalledWith('Suplemento atualizado com sucesso.', 'Fechar', { duration: 3000 });


    http.expectOne((req) => req.url.endsWith('/products')).flush([product], { headers: { 'X-Total-Count': '1' } });
  });

  it('exclui o produto e recarrega a lista quando a pessoa confirma', () => {
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(true) } as never);

    component['onDelete']({ id: 4, name: 'Whey', description: 'd', price: 1, category: 'c' });

    const del = http.expectOne((req) => req.url.endsWith('/products/4'));
    expect(del.request.method).toBe('DELETE');
    del.flush({});


    expect(snackBarOpen).toHaveBeenCalledWith('Suplemento excluído com sucesso.', 'Fechar', { duration: 3000 });

    http
      .expectOne((req) => req.url.endsWith('/products'))
      .flush([], { headers: { 'X-Total-Count': '0' } });
  });


  it('exibe erro se a exclusão falhar', () => {


    const dialog = TestBed.inject(MatDialog);


    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(true) } as never);


    component['onDelete']({ id: 4, name: 'Whey', description: 'd', price: 1, category: 'c' });


    http.expectOne((req) => req.url.endsWith('/products/4')).flush('erro', { status: 500, statusText: 'Server Error' });


    expect(snackBarOpen).toHaveBeenCalledWith('Não foi possível excluir. Verifique se a API está rodando.', 'Fechar', { duration: 3000 });
  });


  it('exibe erro se o carregamento da lista falhar', async () => {


    component['loadProducts']();


    http.expectOne((req) => req.url.endsWith('/products')).flush('erro', { status: 500, statusText: 'Server Error' });

    await fixture.whenStable();


    expect(snackBarOpen).toHaveBeenCalledWith('Não foi possível carregar os suplementos. Verifique se a API está rodando.', 'Fechar', { duration: 3000 });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Não foi possível carregar os suplementos.');
  });

  it('não exclui nada quando a pessoa cancela', () => {
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(false) } as never);

    component['onDelete']({ id: 4, name: 'Whey', description: 'd', price: 1, category: 'c' });

    http.expectNone((req) => req.method === 'DELETE');
  });
});