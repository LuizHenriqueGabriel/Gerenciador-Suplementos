// Importa o serviço que abre janelas modais (diálogos) do Angular Material.
import { MatDialog } from '@angular/material/dialog';

//linha alterada
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

// Importa os ícones do Angular Material usados no botão de novo suplemento.
import { MatIconModule } from '@angular/material/icon';
// Importa o formulário modal de cadastro e edição.
import { ProductForm } from '../product-form/product-form';
// Importa o modal de confirmação e o tipo dos dados que ele recebe.
import { ConfirmDialog, ConfirmDialogData } from '../confirm-dialog/confirm-dialog';

// Importa o módulo de ordenação e o tipo do evento emitido pelos cabeçalhos.
import { MatSortModule, Sort } from '@angular/material/sort';

// Importa Product e ProductQuery, usados para tipar dados e consultas.
import { Product, ProductQuery } from '../../models/product';

// Importa o recurso que formata preços como valores monetários.
import { CurrencyPipe } from '@angular/common';

// Importa os recursos Angular para componente, ciclo de vida, injeção e limpeza.
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';

// Importa a integração de formulários reativos com o Angular.
import { ReactiveFormsModule, FormControl } from '@angular/forms';

// Importa o recurso que encerra a inscrição quando o componente é destruído.
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

// Importa o paginador do Angular Material e o tipo do evento de página.
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';

// Importa os botões do Angular Material usados no HTML.
import { MatButtonModule } from '@angular/material/button';

// Importa os campos de formulário do Angular Material usados na busca.
import { MatFormFieldModule } from '@angular/material/form-field';

// Importa a diretiva que estiliza a caixa de busca.
import { MatInputModule } from '@angular/material/input';

// Importa a tabela do Angular Material.
import { MatTableModule } from '@angular/material/table';

// Importa o serviço que conversa com a API de produtos.
import { ProductService } from '../../services/product';

// Importa operadores para atrasar, normalizar e evitar buscas repetidas.
import { debounceTime, distinctUntilChanged, map } from 'rxjs';

import { MatCardModule } from '@angular/material/card';

import { MatChipsModule } from '@angular/material/chips';

import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { MatTooltipModule } from '@angular/material/tooltip';

import { MatDividerModule } from '@angular/material/divider';

// Configura esta classe como um componente Angular.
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

    //linha alterada
    MatSnackBarModule,

    MatCardModule,
    
    MatChipsModule,
    
    MatProgressSpinnerModule,

    MatTooltipModule,

    MatDividerModule,

  ],

// Aponta para o arquivo HTML deste componente.
  templateUrl: './product-list.html',
// Aponta para o arquivo CSS deste componente.
  styleUrl: './product-list.css',
// Fecha a configuração do componente.
})


// Declara a classe e avisa que ela executará uma ação ao ser iniciada.
export class ProductList implements OnInit {
// Pede ao Angular uma instância pronta do serviço de produtos.
  private readonly productService = inject(ProductService);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
// Permite encerrar a inscrição da busca quando o componente for destruído.
  private readonly destroyRef = inject(DestroyRef);
// Controla o texto digitado no campo de busca.
  protected readonly searchControl = new FormControl('', { nonNullable: true });
// Guarda o texto já preparado para enviar à API.
  private searchTerm = '';
// Define os nomes das colunas e a ordem em que aparecem.
  protected readonly displayedColumns = [
    // Identifica a coluna do código do produto.
    'id',
    // Identifica a coluna do nome do produto.
    'name',
    // Identifica a coluna da descrição do produto.
    'description',
    // Identifica a coluna da categoria do produto.
    'category',
    // Identifica a coluna do preço do produto.
    'price',
    // Identifica a coluna reservada para os botões.
    'actions',
  ];
// Define os campos do produto que podem ser usados na ordenação.
  private readonly sortableFields: (keyof Product)[] = [
    // Permite ordenar pelo identificador do produto.
    'id',
    // Permite ordenar pelo nome do produto.
    'name',
    // Permite ordenar pela descrição do produto.
    'description',
    // Permite ordenar pela categoria do produto.
    'category',
    // Permite ordenar pelo preço do produto.
    'price',
  ];

  // Pede ao Angular o serviço que abre os diálogos (modais).
  private readonly dialog = inject(MatDialog);

  //linha alterada
  private readonly snackBar = inject(MatSnackBar);

// Guarda o número da página selecionada, começando em zero no Angular.
  protected pageIndex = 0;
// Define quantos produtos serão exibidos por página inicialmente.
  protected pageSize = 5;
// Guarda o total de produtos informado pela API.
  protected totalItems = 0;
// Guarda o campo de produto atualmente usado para ordenar.
  private sortField: keyof Product | undefined;
// Guarda se a ordenação atual é crescente ou decrescente.
  private sortOrder: 'asc' | 'desc' | undefined;
// Guarda os produtos que a tabela deverá exibir.
  protected dataSource: Product[] = [];
// Indica se a aplicação está esperando a resposta da API.
  protected loading = true;
// Guarda uma mensagem para mostrar se a requisição falhar.
  protected errorMessage = '';
// Este método do Angular é chamado quando o componente é iniciado.
  ngOnInit(): void {
// Chama o método que fará a requisição inicial dos produtos.
    this.loadProducts();
// Observa alterações no campo de busca.
    this.searchControl.valueChanges
// Aguarda a pessoa parar de digitar antes de iniciar uma requisição.
      .pipe(
        // Espera 300 milissegundos após a última tecla digitada.
        debounceTime(300),
        // Remove espaços no início e no fim do texto.
        map((searchTerm) => searchTerm.trim()),
        // Evita repetir uma busca se o texto não mudou.
        distinctUntilChanged(),
        // Encerra esta inscrição se o componente sair da tela.
        takeUntilDestroyed(this.destroyRef),
      )
// Atualiza a busca, volta à primeira página e carrega os resultados.
      .subscribe((searchTerm) => {
        // Guarda o termo digitado para incluí-lo na próxima consulta.
        this.searchTerm = searchTerm;
        // Volta à primeira página porque a busca pode reduzir os resultados.
        this.pageIndex = 0;
        // Busca os produtos novamente usando o termo atual.
        this.loadProducts();
      });
// Fecha o método ngOnInit.
  }

  // Abre o formulário modal: sem argumento cadastra, com um produto edita.
  protected openForm(product?: Product): void {
// Abre o ProductForm e envia o produto (ou null) como dados do diálogo.
    this.dialog
      .open<ProductForm, Product | null, Product>(ProductForm, {
        // Define a largura do modal e evita que estoure em telas pequenas.
        width: '520px',
        maxWidth: '95vw',
        // Impede fechar clicando fora, para não perder o que foi digitado.
        disableClose: true,
        // Envia o produto a editar, ou null quando for um cadastro novo.
        data: product ?? null,
      })
      // Aguarda o fechamento do modal.
      .afterClosed()
      // Encerra a inscrição se o componente sair da tela.
      .pipe(takeUntilDestroyed(this.destroyRef))
      // Se o formulário devolveu um produto salvo, recarrega a tabela.
      .subscribe((saved) => {
        if (saved) {

          //linha alterada
          this.snackBar.open(product ? 'Suplemento atualizado com sucesso.' : 'Suplemento cadastrado com sucesso.', 'Fechar', { duration: 3000 });

          this.loadProducts();
        }
      });
// Fecha o método openForm.
  }

  // Pede confirmação antes de excluir o produto da linha.
  protected onDelete(product: Product): void {
    // Sem id não há como excluir na API.
    if (product.id === undefined) {
      return;
    }
    const id = product.id;
    // Abre o modal de confirmação com a mensagem personalizada.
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
    // Só exclui se a pessoa confirmou.
      .subscribe((confirmed) => {
        if (confirmed) {
          this.deleteProduct(id);
        }
      });
    // Fecha o método onDelete.
  }
  
  // Envia o DELETE para a API e atualiza a tabela.
  private deleteProduct(id: number): void {
    this.productService.delete(id).subscribe({
      next: () => {

        //linha alterada
        this.snackBar.open('Suplemento excluído com sucesso.', 'Fechar', { duration: 3000 });

        // Se apagou o único item de uma página que não é a primeira, volta uma página.
        if (this.dataSource.length === 1 && this.pageIndex > 0) {
          this.pageIndex -= 1;
        }
        // Recarrega a tabela com os dados atualizados.
        this.loadProducts();
      },
      error: (error: unknown) => {
        console.error('Erro ao excluir o suplemento:', error);

        //linha alterada
        this.snackBar.open('Não foi possível excluir. Verifique se a API está rodando.', 'Fechar', { duration: 3000 });

        this.errorMessage = 'Não foi possível excluir o suplemento. Verifique se a API está rodando.';
        this.changeDetectorRef.markForCheck();
      },
    });
    // Fecha o método deleteProduct.
  }

  
// Recebe o campo e a direção escolhidos no cabeçalho da tabela.
  protected onSortChange(sort: Sort): void {
// Procura o campo solicitado entre os campos permitidos.
    const sortField = this.sortableFields.find((field) => field === sort.active);
// Limpa a ordenação se a direção foi removida ou o campo não for válido.
    if (!sort.direction || !sortField) {
// Remove o campo de ordenação atual.
      this.sortField = undefined;
// Remove a direção de ordenação atual.
      this.sortOrder = undefined;
// Trata uma ordenação válida escolhida pela pessoa usuária.
    } else {
// Guarda o campo escolhido para reutilizá-lo ao trocar de página.
      this.sortField = sortField;
// Guarda a direção escolhida para reutilizá-la ao trocar de página.
      this.sortOrder = sort.direction;
    }
// Volta para a primeira página porque a nova ordenação muda a sequência.
    this.pageIndex = 0;
// Busca novamente os produtos usando o estado atualizado.
    this.loadProducts();
// Fecha o método que trata a mudança de ordenação.
  }
// Recebe o evento disparado quando a pessoa troca de página.
  protected onPageChange(event: PageEvent): void {
// Atualiza o índice da página selecionada pelo paginador.
    this.pageIndex = event.pageIndex;
// Atualiza a quantidade de produtos que devem aparecer por página.
    this.pageSize = event.pageSize;
// Busca os produtos da página selecionada.
    this.loadProducts();
// Fecha o método que trata a mudança de página.
  }
// Define o método que solicita os produtos à API.
  protected loadProducts(): void {
// Mostra o estado de carregamento antes de iniciar a requisição.
    this.loading = true;
// Limpa uma mensagem de erro antiga antes de tentar novamente.
    this.errorMessage = '';
    this.changeDetectorRef.markForCheck();
// Prepara os parâmetros de paginação para a API.
    const query: ProductQuery = {
// A API começa as páginas em 1, mas o paginador Angular começa em 0.
      page: this.pageIndex + 1,
// Informa à API quantos produtos devem ser devolvidos por página.
      limit: this.pageSize,
// Fecha os parâmetros iniciais da consulta.
    };
// Inclui o termo de busca quando o campo não estiver vazio.
    if (this.searchTerm) {
// Define o termo que o serviço enviará como busca para a API.
      query.search = this.searchTerm;
// Fecha a condição que inclui a busca na consulta.
    }
// Inclui a ordenação atual quando ela estiver definida.
    if (this.sortField && this.sortOrder) {
// Informa à API qual campo deve ser ordenado.
      query.sort = this.sortField;
// Informa à API a direção da ordenação.
      query.order = this.sortOrder;
// Fecha a condição que inclui os parâmetros de ordenação.
    }
// Envia os parâmetros ao serviço e trata a resposta assíncrona.
    this.productService.list(query).subscribe({
// Executa este trecho quando a API responde com sucesso.
      next: (result) => {
// Copia os produtos recebidos para a lista usada pela tabela.
        this.dataSource = result.items;
// Guarda o total de produtos para o paginador calcular as páginas.
        this.totalItems = result.total;
// Esconde a mensagem de carregamento depois da resposta.
        this.loading = false;
        this.changeDetectorRef.markForCheck();
// Fecha o tratamento da resposta bem-sucedida.
      },
// Executa este trecho se a API responder com erro.
      error: (error: unknown) => {
// Registra os detalhes do erro no console para ajudar a investigá-lo.
        console.error('Erro ao carregar os suplementos:', error);

        //linha alterada
        this.snackBar.open('Não foi possível carregar os suplementos. Verifique se a API está rodando.', 'Fechar', { duration: 3000 });

// Define uma mensagem visível para a pessoa usuária.
        this.errorMessage = 'Não foi possível carregar os suplementos. Verifique se a API está rodando.';
// Esconde a mensagem de carregamento depois do erro.
        this.loading = false;
        this.changeDetectorRef.markForCheck();
// Fecha o tratamento do erro.
      },
// Fecha as opções da inscrição na resposta do serviço.
    });
// Fecha o método loadProducts.
  }
// Fecha a classe ProductList.
}