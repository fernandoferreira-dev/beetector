import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IconComponent } from '../../../icon.component';
import { icons } from '../../../icons';
import {
  HouseholdBillingAddressService,
  HouseholdBillingAddressViewModel,
  HouseholdOrderAddressService,
  HouseholdOrderAddressViewModel
} from '../../../services/household.service';

@Component({
  selector: 'app-household',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './household.component.html'
})
export class HouseholdComponent implements OnInit {
  private readonly orderAddressService = inject(HouseholdOrderAddressService);
  private readonly billingAddressService = inject(HouseholdBillingAddressService);
  private readonly destroyRef = inject(DestroyRef);

  readonly icons = icons;

  orderAddresses: HouseholdOrderAddressViewModel[] = [];
  billingAddresses: HouseholdBillingAddressViewModel[] = [];
  orderAddressesLoading = false;
  billingAddressesLoading = false;
  orderAddressesError: string | null = null;
  billingAddressesError: string | null = null;

  ngOnInit(): void {
    this.loadOrderAddresses();
    this.loadBillingAddresses();
  }

  loadOrderAddresses(): void {
    this.orderAddressesLoading = true;
    this.orderAddressesError = null;

    this.orderAddressService
      .getHouseholdOrderAddress()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (addresses) => {
          this.orderAddresses = addresses;
          this.orderAddressesLoading = false;
        },
        error: (err: unknown) => {
          this.orderAddressesError =
            err instanceof Error ? err.message : 'Não foi possível carregar as moradas de entrega.';
          this.orderAddressesLoading = false;
        }
      });
  }

  loadBillingAddresses(): void {
    this.billingAddressesLoading = true;
    this.billingAddressesError = null;

    this.billingAddressService
      .getHouseholdBillingAddress()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (addresses) => {
          this.billingAddresses = addresses;
          this.billingAddressesLoading = false;
        },
        error: (err: unknown) => {
          this.billingAddressesError =
            err instanceof Error ? err.message : 'Não foi possível carregar os endereços de faturação.';
          this.billingAddressesLoading = false;
        }
      });
  }
}