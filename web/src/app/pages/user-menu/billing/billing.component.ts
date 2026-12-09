import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { IconComponent } from '../../../icon.component';
import { icons } from '../../../icons';
import { BillingService, BillingViewModel } from '../../../services/billing.service';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [IconComponent],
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
  billingEmailForm = {
    billingEmail: '',
  };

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
            err instanceof Error ? err.message : 'Não foi possível carregar os Emails de faturação.';
          this.billingEmailloading = false;
        }
      });
  }

  postBillingEmails(): void {
    if (this.billingEmailSubmitting) {
      return;
    }

    this.billingEmailSubmitError = null;

    if (
      !this.billingEmailForm.billingEmail.trim()
    ) {
      this.billingEmailSubmitError = 'Preencha todos os campos obrigatórios.';
      return;
    }

    this.billingEmailSubmitting = true;

    const billingEmail: Omit<BillingViewModel, 'id'> = {
      billingEmail: this.billingEmailForm.billingEmail.trim() || null
    };

    this.billingEmailService
      .postBillingEmail(billingEmail)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (newBillingEmail) => {
          this.billings.push(newBillingEmail);
          this.billingEmailSubmitting = false;
          this.billingEmailFormOpen = false;
          this.billingEmailForm = {
            billingEmail: ''
          };
        },
        error: (err: unknown) => {
          this.billingEmailSubmitting = false;
          this.billingEmailSubmitError =
            err instanceof Error ? err.message : 'Não foi possível adicionar o email de faturação.';
        }
      });
  }

  openBillingEmailform(): void {
    this.billingEmailSubmitError = null;
    this.billingEmailFormOpen = true;
  }

  closeBillingEmailform(): void {
    if (this.billingEmailSubmitting) {
      return;
    }

    this.billingEmailSubmitError = null;
    this.billingEmailFormOpen = false;
  }

  trackOrder(index: number, billing: BillingViewModel): string | number {
    return billing.billingEmail ?? index;
  }
}