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
  private readonly billingService = inject(BillingService);
  private readonly destroyRef = inject(DestroyRef);

  readonly icons = icons;

  billings: BillingViewModel[] = [];
  loading = false;
  errorMessage: string | null = null;

  ngOnInit(): void {
    this.loadBillings();
  }

  loadBillings(): void {
    this.loading = true;
    this.errorMessage = null;

    this.billingService
      .getBillings()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.billings = data;
          this.loading = false;
        },
        error: (err: unknown) => {
          this.errorMessage =
            err instanceof Error ? err.message : 'Não foi possível carregar os Emails de faturação.';
          this.loading = false;
        }
      });
  }

  trackOrder(index: number, billing: BillingViewModel): string | number {
    return billing.billingEmail ?? index;
  }
}