// Importa os recursos Angular para componente, injeção e sinais.
import { Component, inject, signal } from '@angular/core';
// Importa os formulários reativos e as regras de validação.
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
// Importa os recursos do diálogo (modal) do Angular Material.
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

//linha alterada
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

// Importa os botões do Angular Material.
import { MatButtonModule } from '@angular/material/button';
// Importa os campos de formulário do Angular Material.
import { MatFormFieldModule } from '@angular/material/form-field';
// Importa a diretiva matInput, que estiliza as caixas de texto.
import { MatInputModule } from '@angular/material/input';
// Importa a lista de seleção usada na categoria.
import { MatSelectModule } from '@angular/material/select';
// Importa o tipo Product.
import { Product } from '../../models/product';
// Importa o serviço que conversa com a API de produtos.
import { ProductService } from '../../services/product';

import { MatIconModule } from '@angular/material/icon';

// Importa os separadores do Angular Material.
import { MatDividerModule } from '@angular/material/divider';

// Importa as dicas de identificação dos botões.
import { MatTooltipModule } from '@angular/material/tooltip';

// Importa o indicador de carregamento.
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

// Categorias oferecidas no formulário (as mesmas usadas no db.json e novas opções).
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

  //linha alterada
  private readonly snackBar = inject(MatSnackBar);

  // Referência ao diálogo, usada para fechá-lo devolvendo o resultado.
  private readonly dialogRef = inject(MatDialogRef<ProductForm, Product>);
  // Produto recebido para edição; null quando for um cadastro novo.
  private readonly product = inject<Product | null>(MAT_DIALOG_DATA, { optional: true });

  // Indica se o formulário está no modo de edição.
  readonly isEdit = this.product?.id !== undefined;
  // Lista de categorias; inclui a do produto editado caso ela não esteja na lista padrão.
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

  // Indica que a gravação está em andamento (evita cliques duplicados).
  readonly saving = signal(false);
  // Mensagem mostrada dentro do modal se a gravação falhar.
  readonly errorMessage = signal('');

  // Valida o formulário e cria ou atualiza o produto na API.
  save(): void {
    // Se houver erro, marca os campos como tocados para exibir as mensagens.
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    // Lê os valores e prepara o objeto no formato da API.
    const value = this.form.getRawValue();
    const payload: Product = {
      name: value.name.trim(),
      description: value.description.trim(),
      price: Number(value.price),
      category: value.category,
    };

    this.saving.set(true);
    this.errorMessage.set('');

    // Escolhe PUT (edição) ou POST (cadastro).
    const request$ = this.isEdit
      ? this.productService.update(this.product!.id!, payload)
      : this.productService.create(payload);

    request$.subscribe({
      // Sucesso: fecha o modal devolvendo o produto salvo para a lista recarregar.
      next: (saved) => this.dialogRef.close(saved),
      // Erro: mantém o modal aberto e avisa a pessoa usuária.
      error: (error: unknown) => {
        console.error('Erro ao salvar o suplemento:', error);

        //linha alterada
        this.snackBar.open('Não foi possível salvar. Verifique se a API está rodando.', 'Fechar', { duration: 3000 });

        this.errorMessage.set('Não foi possível salvar. Verifique se a API está rodando.');
        this.saving.set(false);
      },
    });
  }
}
