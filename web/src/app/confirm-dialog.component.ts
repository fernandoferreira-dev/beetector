import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ModalDirective } from './Modal.directive';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [ModalDirective],
  template: `
    <div class="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-black/50 p-4"
      role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message"
      tabindex="-1" appModal (dismiss)="onCancel()" (click)="onCancel()">
      <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" (click)="$event.stopPropagation()">
        <h3 id="confirm-title" class="m-0 text-lg font-semibold text-gray-900">{{ title }}</h3>
        <p id="confirm-message" class="mt-2 break-words text-sm text-gray-600">{{ message }}</p>

        @if (error) {
        <p class="mt-3 text-sm text-red-600" role="alert">{{ error }}</p>
        }

        <div class="mt-5 flex justify-end gap-3">
          <button type="button" data-autofocus (click)="onCancel()" [disabled]="busy"
            class="rounded-lg bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300 disabled:opacity-60">
            Cancelar
          </button>
          <button type="button" (click)="confirmed.emit()" [disabled]="busy"
            class="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-60">
            {{ busy ? 'A eliminar...' : 'Eliminar' }}
          </button>
        </div>
      </div>
    </div>
  `
})
export class ConfirmDialogComponent {
  @Input({ required: true }) title = '';
  @Input({ required: true }) message = '';
  @Input() busy = false;
  @Input() error: string | null = null;
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  onCancel(): void {
    if (!this.busy) this.cancelled.emit();
  }
}