import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

//linha alterada
import { MatSnackBar } from '@angular/material/snack-bar';

import { ProductForm } from './product-form';
import { Product } from '../../models/product';

describe('ProductForm', () => {
  let http: HttpTestingController;
  let close: ReturnType<typeof vi.fn>;

  //linha alterada
  let snackBarOpen: ReturnType<typeof vi.fn>;

  async function setup(data: Product | null) {
    close = vi.fn();

    //linha alterada
    snackBarOpen = vi.fn();

    await TestBed.configureTestingModule({
      imports: [ProductForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close } },

      ],

      //linha alterada
    })

      //linha alterada
      .overrideComponent(ProductForm, { add: { providers: [{ provide: MatSnackBar, useValue: { open: snackBarOpen } }] } })

      //linha alterada
      .compileComponents();

    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductForm);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  afterEach(() => http.verify());

  it('começa vazio e inválido no modo cadastro', async () => {
    const component = await setup(null);

    expect(component.isEdit).toBe(false);
    expect(component.form.invalid).toBe(true);
  });

  it('pré-preenche os campos no modo edição', async () => {
    const product: Product = {
      id: 1,
      name: 'Whey Protein',
      description: 'Proteína do soro do leite',
      price: 119.9,
      category: 'Proteínas',
    };
    const component = await setup(product);

    expect(component.isEdit).toBe(true);
    expect(component.form.getRawValue()).toEqual({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
    });
    expect(component.form.valid).toBe(true);
  });

  it('rejeita preço zero ou negativo', async () => {
    const component = await setup(null);

    component.form.controls.price.setValue(0);
    expect(component.form.controls.price.hasError('min')).toBe(true);
  });

  it('envia POST ao cadastrar e fecha o modal com o produto salvo', async () => {
    const component = await setup(null);
    component.form.setValue({
      name: 'Creatina',
      description: 'Creatina monohidratada',
      price: 89.9,
      category: 'Aminoácidos',
    });

    component.save();

    const req = http.expectOne((r) => r.url.endsWith('/products'));
    expect(req.request.method).toBe('POST');
    req.flush({ id: 7, ...req.request.body });
    expect(close).toHaveBeenCalledWith(expect.objectContaining({ id: 7, name: 'Creatina' }));
  });

  it('envia PUT ao editar', async () => {
    const component = await setup({
      id: 3,
      name: 'Pré-Treino Haze',
      description: 'Suplemento energético',
      price: 109.9,
      category: 'Pré-Treino',
    });
    component.form.controls.price.setValue(99.9);

    component.save();

    const req = http.expectOne((r) => r.url.endsWith('/products/3'));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.price).toBe(99.9);
    req.flush({ id: 3, ...req.request.body });
    expect(close).toHaveBeenCalled();
  });

  it('mantém o modal aberto e mostra erro se a API falhar', async () => {
    const component = await setup(null);

    component.form.setValue({
      name: 'Creatina',
      description: 'Creatina monohidratada',
      price: 89.9,
      category: 'Aminoácidos',
    });

    component.save();
    http
      .expectOne((r) => r.url.endsWith('/products'))
      .flush('erro', { status: 500, statusText: 'Server Error' });

    expect(close).not.toHaveBeenCalled();
    expect(component.errorMessage()).not.toBe('');
    expect(component.saving()).toBe(false);

    //linha alterada
    expect(snackBarOpen).toHaveBeenCalledWith('Não foi possível salvar. Verifique se a API está rodando.', 'Fechar', { duration: 3000 });
  });

  //linha alterada
  it('exibe snackbar de erro ao falhar a edição', async () => {

    //linha alterada
    const component = await setup({ id: 3, name: 'Whey', description: 'Proteína', price: 99, category: 'Proteínas' });

    //linha alterada
    component.save();

    //linha alterada
    http.expectOne((r) => r.url.endsWith('/products/3')).flush('erro', { status: 500, statusText: 'Server Error' });

    //linha alterada
    expect(snackBarOpen).toHaveBeenCalledWith('Não foi possível salvar. Verifique se a API está rodando.', 'Fechar', { duration: 3000 });

    //linha alterada
    expect(close).not.toHaveBeenCalled();
  });
});
