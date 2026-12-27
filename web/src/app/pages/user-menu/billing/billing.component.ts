import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IconComponent } from '../../../icon.component';
import { ConfirmDialogComponent } from '../../../confirm-dialog.component';
import { ModalDirective } from '../../../Modal.directive';
import { icons } from '../../../icons';
import { BillingService, BillingViewModel } from '../../../services/billing.service';

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [FormsModule, IconComponent, ConfirmDialogComponent, ModalDirective],
  templateUrl: './billing.component.html'
})
export class BillingComponent implements OnInit {
  private readonly billingEmailService = inject(BillingService);
  private readonly destroyRef = inject(DestroyRef);

  readonly icons = icons;

  billings: BillingViewModel[] = [];
  billingEmailloading = false;
  billingEmailerrorMessage: string | null = null;
  billingEmailFormOpen = false;
  billingEmailSubmitting = false;
  billingEmailSubmitError: string | null = null;
  billingEmailForm = { billingEmail: '' };
  selectedBilling: BillingViewModel | null = null;

  billingToDelete: BillingViewModel | null = null;
  deleting = false;
  deleteError: string | null = null;

  ngOnInit(): void {
    this.loadBillingEmails();
  }

  loadBillingEmails(): void {
    this.billingEmailloading = true;
    this.billingEmailerrorMessage = null;

    this.billingEmailService
      .getBillings()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.billings = data;
          this.billingEmailloading = false;
        },
        error: (err: unknown) => {
          this.billingEmailerrorMessage =
            err instanceof Error ? err.message : 'Não foi possível carregar os emails de faturação.';
          this.billingEmailloading = false;
        }
      });
  }

  postBillingEmails(): void {
    if (this.billingEmailSubmitting) return;

    this.billingEmailSubmitError = null;
    const email = this.billingEmailForm.billingEmail.trim();
    if (!email) {
      this.billingEmailSubmitError = 'Preencha todos os campos obrigatórios.';
      return;
    }

    const selected = this.selectedBilling;
    // Sem alterações: fecha sem fazer o pedido.
    if (selected && selected.billingEmail === email) {
      this.closeBillingEmailform();
      return;
    }

    this.billingEmailSubmitting = true;
    const request = selected
      ? this.billingEmailService.patchBillingEmail(selected.id, { billingEmail: email })
      : this.billingEmailService.postBillingEmail({ billingEmail: email });

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (saved) => {
        this.billings = selected
          ? this.billings.map((item) => (item.id === selected.id ? saved : item))
          : [...this.billings, saved];
        this.billingEmailSubmitting = false;
        this.closeBillingEmailform();
      },
      error: (err: unknown) => {
        this.billingEmailSubmitting = false;
        this.billingEmailSubmitError =
          err instanceof Error
            ? err.message
            : selected
              ? 'Não foi possível atualizar o email de faturação.'
              : 'Não foi possível adicionar o email de faturação.';
      }
    });
  }

  openBillingEmailform(): void {
    this.selectedBilling = null;
    this.billingEmailForm = { billingEmail: '' };
    this.billingEmailSubmitError = null;
    this.billingEmailFormOpen = true;
  }

  closeBillingEmailform(): void {
    if (this.billingEmailSubmitting) return;

    this.billingEmailSubmitError = null;
    this.billingEmailFormOpen = false;
    this.selectedBilling = null;
  }

  openEditBillingEmail(billing: BillingViewModel): void {
    this.selectedBilling = billing;
    this.billingEmailForm = { billingEmail: billing.billingEmail ?? '' };
    this.billingEmailSubmitError = null;
    this.billingEmailFormOpen = true;
  }

  openDeleteBillingEmail(billing: BillingViewModel): void {
    this.deleteError = null;
    this.billingToDelete = billing;
  }

  cancelDelete(): void {
    if (this.deleting) return;

    this.billingToDelete = null;
    this.deleteError = null;
  }

  deleteBillingEmail(): void {
    const billing = this.billingToDelete;
    if (!billing || this.deleting) return;

    this.deleting = true;
    this.deleteError = null;
    this.billingEmailService
      .deleteBillingEmail(billing.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.billings = this.billings.filter((item) => item.id !== billing.id);
          this.deleting = false;
          this.cancelDelete();
        },
        error: (err: unknown) => {
          this.deleteError =
            err instanceof Error ? err.message : 'Não foi possível eliminar o email de faturação.';
          this.deleting = false;
        }
      });
  }

  trackOrder(_index: number, billing: BillingViewModel): number {
    return billing.id;
  }
}