import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  let fixture: ComponentFixture<ConfirmDialog>;
  let close: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    close = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ConfirmDialog],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: { title: 'Excluir suplemento', message: 'Tem certeza?', confirmText: 'Excluir' },
        },
        { provide: MatDialogRef, useValue: { close } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmDialog);
    fixture.detectChanges();
  });

  it('mostra o título e a mensagem recebidos', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('Excluir suplemento');
    expect(text).toContain('Tem certeza?');
  });

  it('devolve true ao confirmar', () => {
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    (buttons[1] as HTMLButtonElement).click();
    expect(close).toHaveBeenCalledWith(true);
  });

  it('devolve false ao cancelar', () => {
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    (buttons[0] as HTMLButtonElement).click();
    expect(close).toHaveBeenCalledWith(false);
  });
});
