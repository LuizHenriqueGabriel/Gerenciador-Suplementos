import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Product } from '../../models/product';
import { ProductService } from '../../services/product';
import { MatIconModule } from '@angular/material/icon';

import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

export const PRODUCT_CATEGORIES = [
  'Proteínas',
  'Aminoácidos',
  'Pré-Treino',
  'Vitaminas',
  'Termogênicos',
  'Carboidratos',
];

// Configura esta classe como um componente Angular.
@Component({
  selector: 'app-product-form',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    //linha alterada
    MatSnackBarModule,
    MatIconModule,
    MatDividerModule,
    MatTooltipModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './product-form.html',
  styleUrl: './product-form.css',
})
export class ProductForm {
  // Serviço usado para gravar o produto na API.
  private readonly productService = inject(ProductService);

  private readonly snackBar = inject(MatSnackBar);

  private readonly dialogRef = inject(MatDialogRef<ProductForm, Product>);

  private readonly product = inject<Product | null>(MAT_DIALOG_DATA, { optional: true });


  readonly isEdit = this.product?.id !== undefined;
 
  readonly categories =
    this.product?.category && !PRODUCT_CATEGORIES.includes(this.product.category)
      ? [...PRODUCT_CATEGORIES, this.product.category]
      : PRODUCT_CATEGORIES;

  // Formulário reativo; na edição os campos já nascem preenchidos.
  readonly form = new FormGroup({
    name: new FormControl(this.product?.name ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3), Validators.maxLength(80)],
    }),
    description: new FormControl(this.product?.description ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(5), Validators.maxLength(200)],
    }),
    price: new FormControl<number | null>(this.product?.price ?? null, {
      validators: [Validators.required, Validators.min(0.01)],
    }),
    category: new FormControl(this.product?.category ?? '', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  // Evita cliques duplicados
  readonly saving = signal(false);

  readonly errorMessage = signal('');

  save(): void {

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload: Product = {
      name: value.name.trim(),
      description: value.description.trim(),
      price: Number(value.price),
      category: value.category,
    };

    this.saving.set(true);
    this.errorMessage.set('');

    const request$ = this.isEdit
      ? this.productService.update(this.product!.id!, payload)
      : this.productService.create(payload);

    request$.subscribe({

      next: (saved) => this.dialogRef.close(saved),

      error: (error: unknown) => {
        console.error('Erro ao salvar o suplemento:', error);

        this.snackBar.open('Não foi possível salvar. Verifique se a API está rodando.', 'Fechar', { duration: 3000 });

        this.errorMessage.set('Não foi possível salvar. Verifique se a API está rodando.');
        this.saving.set(false);
      },
    });
  }
}
