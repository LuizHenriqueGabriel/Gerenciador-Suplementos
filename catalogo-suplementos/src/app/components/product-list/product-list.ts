import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { ProductForm } from '../product-form/product-form';
import { ConfirmDialog, ConfirmDialogData } from '../confirm-dialog/confirm-dialog';
import { MatSortModule, Sort } from '@angular/material/sort';
import { Product, ProductQuery } from '../../models/product';
import { CurrencyPipe } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { ProductService } from '../../services/product';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';

// Cuida da tela de produtos: busca, tabela, paginação e ações.
@Component({

  selector: 'app-product-list',

  imports: [
    
    CurrencyPipe,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    ReactiveFormsModule, 
    MatPaginatorModule,
    MatInputModule,
    MatTableModule, 
    MatSortModule,
    MatSnackBarModule,
    MatCardModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule,

  ],

  templateUrl: './product-list.html',
  styleUrl: './product-list.css',

})

export class ProductList implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  private searchTerm = '';
  protected readonly displayedColumns = [
    'id',
    'name',
    'description',
    'category',
    'price',
    'actions',
  ];
  private readonly sortableFields: (keyof Product)[] = [
    'id',
    'name',
    'description',
    'category',
    'price',
  ];


  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected pageIndex = 0;
  protected pageSize = 5;
  protected totalItems = 0;
  private sortField: keyof Product | undefined;
  private sortOrder: 'asc' | 'desc' | undefined;
  protected dataSource: Product[] = [];
  protected loading = true;
  protected errorMessage = '';

  // Carrega a lista e acompanha o que for digitado na busca.
  ngOnInit(): void {
    this.loadProducts();
    this.searchControl.valueChanges
      .pipe(
        // Evita chamar a API a cada tecla.
        debounceTime(300),
        map((searchTerm) => searchTerm.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((searchTerm) => {
        this.searchTerm = searchTerm;
        this.pageIndex = 0;
        this.loadProducts();
      });
  }

  // Abre o formulário; com um produto, edita. Sem ele, cadastra.
  protected openForm(product?: Product): void {
    this.dialog
      .open<ProductForm, Product | null, Product>(ProductForm, {
        width: '520px',
        maxWidth: '95vw',
        disableClose: true,
        data: product ?? null,
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved) {
          this.snackBar.open(product ? 'Suplemento atualizado com sucesso.' : 'Suplemento cadastrado com sucesso.', 'Fechar', { duration: 3000 });

          this.loadProducts();
        }
      });
  }

  // Confirma antes de apagar o produto.
  protected onDelete(product: Product): void {
    // Sem ID, não dá para pedir a exclusão à API.
    if (product.id === undefined) {
      return;
    }
    const id = product.id;
    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        width: '420px',
        maxWidth: '95vw',
        data: {
          title: 'Excluir suplemento',
          message: `Deseja realmente excluir "${product.name}"? Esta ação não pode ser desfeita.`,
          confirmText: 'Excluir',
        },
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (confirmed) {
          this.deleteProduct(id);
        }
      });
  }
  
  // Apaga o produto e atualiza a lista.
  private deleteProduct(id: number): void {
    this.productService.delete(id).subscribe({
      next: () => {
        this.snackBar.open('Suplemento excluído com sucesso.', 'Fechar', { duration: 3000 });

        // Se a página ficou vazia, volta para a anterior.
        if (this.dataSource.length === 1 && this.pageIndex > 0) {
          this.pageIndex -= 1;
        }
        this.loadProducts();
      },
      error: (error: unknown) => {
        console.error('Erro ao excluir o suplemento:', error);

        this.snackBar.open('Não foi possível excluir. Verifique se a API está rodando.', 'Fechar', { duration: 3000 });

        this.errorMessage = 'Não foi possível excluir o suplemento. Verifique se a API está rodando.';
        this.changeDetectorRef.markForCheck();
      },
    });
  }

  
  // Atualiza a ordenação e volta para a primeira página.
  protected onSortChange(sort: Sort): void {
    const sortField = this.sortableFields.find((field) => field === sort.active);
    if (!sort.direction || !sortField) {
      this.sortField = undefined;
      this.sortOrder = undefined;
    } else {
      this.sortField = sortField;
      this.sortOrder = sort.direction;
    }
    this.pageIndex = 0;
    this.loadProducts();
  }

  // Atualiza a página e a quantidade de produtos exibidos.
  protected onPageChange(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadProducts();
  }

  // Busca os produtos usando a página, busca e ordenação atuais
  protected loadProducts(): void {
    this.loading = true;
    this.errorMessage = '';
    this.changeDetectorRef.markForCheck();
    const query: ProductQuery = {
      // O paginador começa em 0, mas a API espera que a primeira página seja 1
      page: this.pageIndex + 1,
      limit: this.pageSize,
    };
    if (this.searchTerm) {
      query.search = this.searchTerm;
    }
    if (this.sortField && this.sortOrder) {
      query.sort = this.sortField;
      query.order = this.sortOrder;
    }
    this.productService.list(query).subscribe({
      next: (result) => {
        this.dataSource = result.items;
        this.totalItems = result.total;
        this.loading = false;
        this.changeDetectorRef.markForCheck();
      },
      error: (error: unknown) => {
        console.error('Erro ao carregar os suplementos:', error);

        this.snackBar.open('Não foi possível carregar os suplementos. Verifique se a API está rodando.', 'Fechar', { duration: 3000 });

        this.errorMessage = 'Não foi possível carregar os suplementos. Verifique se a API está rodando.';
        this.loading = false;
        this.changeDetectorRef.markForCheck();
      },
    });
  }
}