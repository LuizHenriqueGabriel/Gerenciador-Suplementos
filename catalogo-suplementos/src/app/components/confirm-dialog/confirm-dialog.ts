// Importa os recursos Angular para componente e injeção.
import { Component, inject } from '@angular/core';
// Importa os recursos do diálogo (modal) do Angular Material.
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
// Importa os botões do Angular Material.
import { MatButtonModule } from '@angular/material/button';

// Define os dados que quem abre o modal pode enviar para ele.
export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
}

// Configura esta classe como um componente Angular.
@Component({
  selector: 'app-confirm-dialog',
  imports: [MatDialogModule, MatButtonModule],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.css',
})
export class ConfirmDialog {
  // Recebe título, mensagem e textos dos botões enviados por quem abriu o modal.
  protected readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
}