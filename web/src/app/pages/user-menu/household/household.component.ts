import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
  imports: [FormsModule, IconComponent],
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
  orderAddressFormOpen = false;
  orderAddressSubmitting = false;
  orderAddressSubmitError: string | null = null;
  orderAddressForm = {
    label: '',
    recipientName: '',
    addressLine1: '',
    postalCode: '',
    city: '',
    country: '',
    phone: '',
    isDefault: false
  };
  billingAddressFormOpen = false;
  billingAddressSubmitting = false;
  billingAddressSubmitError: string | null = null;
  billingAddressForm = {
    billingName: '',
    billingNif: '',
    addressLine1: '',
    postalCode: '',
    city: '',
    country: '',
    phone: ''
  };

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

  postOrderAddress(): void {
    if (this.orderAddressSubmitting) {
      return;
    }

    this.orderAddressSubmitError = null;
    if (
      !this.orderAddressForm.recipientName.trim() ||
      !this.orderAddressForm.addressLine1.trim() ||
      !this.orderAddressForm.postalCode.trim() ||
      !this.orderAddressForm.city.trim() ||
      !this.orderAddressForm.country.trim()
    ) {
      this.orderAddressSubmitError = 'Preencha todos os campos obrigatórios da morada de entrega.';
      return;
    }

    this.orderAddressSubmitting = true;

    const address: Omit<HouseholdOrderAddressViewModel, 'id'> = {
      label: this.orderAddressForm.label.trim() || null,
      recipientName: this.orderAddressForm.recipientName.trim(),
      addressLine1: this.orderAddressForm.addressLine1.trim(),
      postalCode: this.orderAddressForm.postalCode.trim(),
      city: this.orderAddressForm.city.trim(),
      country: this.orderAddressForm.country.trim(),
      phone: this.orderAddressForm.phone.trim() || null,
      isDefault: this.orderAddressForm.isDefault
    };

    this.orderAddressService
      .postHouseholdOrderAddress(address)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (newAddress) => {
          this.orderAddresses.push(newAddress);
          this.orderAddressSubmitting = false;
          this.orderAddressFormOpen = false;
          this.orderAddressForm = {
            label: '',
            recipientName: '',
            addressLine1: '',
            postalCode: '',
            city: '',
            country: '',
            phone: '',
            isDefault: false
          };
        },
        error: (err: unknown) => {
          this.orderAddressSubmitting = false;
          this.orderAddressSubmitError =
            err instanceof Error ? err.message : 'Não foi possível adicionar a morada de entrega.';
        }
      });
  }

  openOrderAddressForm(): void {
    this.orderAddressSubmitError = null;
    this.orderAddressFormOpen = true;
  }

  closeOrderAddressForm(): void {
    if (this.orderAddressSubmitting) {
      return;
    }

    this.orderAddressSubmitError = null;
    this.orderAddressFormOpen = false;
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

  postBillingAddress(): void {
    if (this.billingAddressSubmitting) {
      return;
    }

    this.billingAddressSubmitError = null;
    if (
      !this.billingAddressForm.billingName.trim() ||
      !this.billingAddressForm.billingNif.trim() ||
      !this.billingAddressForm.addressLine1.trim() ||
      !this.billingAddressForm.postalCode.trim() ||
      !this.billingAddressForm.city.trim() ||
      !this.billingAddressForm.country.trim()
    ) {
      this.billingAddressSubmitError = 'Preencha todos os campos obrigatórios do endereço de faturação.';
      return;
    }

    this.billingAddressSubmitting = true;

    const address: Omit<HouseholdBillingAddressViewModel, 'id'> = {
      billingName: this.billingAddressForm.billingName.trim(),
      billingNif: this.billingAddressForm.billingNif.trim(),
      addressLine1: this.billingAddressForm.addressLine1.trim(),
      postalCode: this.billingAddressForm.postalCode.trim(),
      city: this.billingAddressForm.city.trim(),
      country: this.billingAddressForm.country.trim(),
      phone: this.billingAddressForm.phone.trim() || null
    };

    this.billingAddressService
      .postHouseholdBillingAddress(address)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (newAddress) => {
          this.billingAddresses.push(newAddress);
          this.billingAddressSubmitting = false;
          this.billingAddressFormOpen = false;
          this.billingAddressForm = {
            billingName: '',
            billingNif: '',
            addressLine1: '',
            postalCode: '',
            city: '',
            country: '',
            phone: ''
          };
        },
        error: (err: unknown) => {
          this.billingAddressSubmitting = false;
          this.billingAddressSubmitError =
            err instanceof Error ? err.message : 'Não foi possível adicionar o endereço de faturação.';
        }
      });
  }

  openBillingAddressForm(): void {
    this.billingAddressSubmitError = null;
    this.billingAddressFormOpen = true;
  }

  closeBillingAddressForm(): void {
    if (this.billingAddressSubmitting) {
      return;
    }

    this.billingAddressSubmitError = null;
    this.billingAddressFormOpen = false;
  }

  openDeleteOrderAddressModal(address: HouseholdOrderAddressViewModel): void {
    if (!confirm(`Tem a certeza que deseja eliminar a morada de entrega "${address.label || address.recipientName}"?`)) {
      return;
    }

    this.orderAddressService
      .deleteHouseholdOrderAddress(address.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.orderAddresses = this.orderAddresses.filter((a) => a.id !== address.id);
        },
        error: (err: unknown) => {
          this.orderAddressSubmitError =
            err instanceof Error ? err.message : 'Não foi possível eliminar o endereço de entrega.';
        }
      });
  }

  openDeleteBillingAddressModal(address: HouseholdBillingAddressViewModel): void {
    if (!confirm(`Tem a certeza que deseja eliminar o endereço de faturação "${address.billingName}"?`)) {
      return;
    }

    this.billingAddressService
      .deleteHouseholdBillingAddress(address.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.billingAddresses = this.billingAddresses.filter((a) => a.id !== address.id);
        },
        error: (err: unknown) => {
          this.billingAddressSubmitError =
            err instanceof Error ? err.message : 'Não foi possível eliminar o endereço de faturação.';
        }
      });
  }
}