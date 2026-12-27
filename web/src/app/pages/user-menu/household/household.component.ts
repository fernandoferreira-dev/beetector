import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IconComponent } from '../../../icon.component';
import { ModalDirective } from '../../../Modal.directive';
import { ConfirmDialogComponent } from '../../../confirm-dialog.component';
import { isValidNif, isValidPhone, normalizePostalCode } from './address.validators';
import { icons } from '../../../icons';
import {
  HouseholdBillingAddressService,
  HouseholdBillingAddressViewModel,
  HouseholdOrderAddressService,
  HouseholdOrderAddressViewModel
} from '../../../services/household.service';

const emptyOrderForm = () => ({
  label: '',
  recipientName: '',
  addressLine1: '',
  postalCode: '',
  city: '',
  country: '',
  phone: '',
  isDefault: false
});

const emptyBillingForm = () => ({
  billingName: '',
  billingNif: '',
  addressLine1: '',
  postalCode: '',
  city: '',
  country: '',
  phone: ''
});

@Component({
  selector: 'app-household',
  standalone: true,
  imports: [FormsModule, IconComponent, ModalDirective, ConfirmDialogComponent],
  templateUrl: './household.component.html'
})
export class HouseholdComponent implements OnInit {
  private readonly orderAddressService = inject(HouseholdOrderAddressService);
  private readonly billingAddressService = inject(HouseholdBillingAddressService);
  private readonly destroyRef = inject(DestroyRef);

  readonly icons = icons;

  orderToDelete: HouseholdOrderAddressViewModel | null = null;
  billingToDelete: HouseholdBillingAddressViewModel | null = null;
  deleting = false;
  deleteError: string | null = null;

  orderAddresses: HouseholdOrderAddressViewModel[] = [];
  orderAddressesLoading = false;
  orderAddressesError: string | null = null;
  orderAddressFormOpen = false;
  orderAddressSubmitting = false;
  orderAddressSubmitError: string | null = null;
  orderAddressForm = emptyOrderForm();
  selectedOrderAddress: HouseholdOrderAddressViewModel | null = null;

  billingAddresses: HouseholdBillingAddressViewModel[] = [];
  billingAddressesLoading = false;
  billingAddressesError: string | null = null;
  billingAddressFormOpen = false;
  billingAddressSubmitting = false;
  billingAddressSubmitError: string | null = null;
  billingAddressForm = emptyBillingForm();
  selectedBillingAddress: HouseholdBillingAddressViewModel | null = null;

  ngOnInit(): void {
    this.loadOrderAddresses();
    this.loadBillingAddresses();
  }

  // ---------- Moradas de entrega ----------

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
          this.orderAddressesError = this.message(err, 'Não foi possível carregar as moradas de entrega.');
          this.orderAddressesLoading = false;
        }
      });
  }

  openOrderAddressForm(): void {
    this.selectedOrderAddress = null;
    this.orderAddressForm = emptyOrderForm();
    this.orderAddressSubmitError = null;
    this.orderAddressFormOpen = true;
  }

  openEditOrderAddress(address: HouseholdOrderAddressViewModel): void {
    this.selectedOrderAddress = address;
    this.orderAddressForm = {
      label: address.label ?? '',
      recipientName: address.recipientName,
      addressLine1: address.addressLine1,
      postalCode: address.postalCode,
      city: address.city,
      country: address.country,
      phone: address.phone ?? '',
      isDefault: address.isDefault
    };
    this.orderAddressSubmitError = null;
    this.orderAddressFormOpen = true;
  }

  closeOrderAddressForm(): void {
    if (this.orderAddressSubmitting) return;

    this.orderAddressFormOpen = false;
    this.selectedOrderAddress = null;
    this.orderAddressSubmitError = null;
  }

  postOrderAddress(): void {
    if (this.selectedOrderAddress) {
      this.patchOrderAddress();
      return;
    }

    const address = this.buildOrderAddress();
    if (this.orderAddressSubmitting || !address) return;

    this.orderAddressSubmitting = true;
    this.orderAddressService
      .postHouseholdOrderAddress(address)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => this.onOrderSaved(created, [...this.orderAddresses, created]),
        error: (err: unknown) => {
          this.orderAddressSubmitting = false;
          this.orderAddressSubmitError = this.message(err, 'Não foi possível adicionar a morada de entrega.');
        }
      });
  }

  patchOrderAddress(): void {
    const selected = this.selectedOrderAddress;
    const address = this.buildOrderAddress();
    if (this.orderAddressSubmitting || !selected || !address) return;

    this.orderAddressSubmitting = true;
    this.orderAddressService
      .patchHouseholdOrderAddress(
        selected.id,
        address.label,
        address.recipientName,
        address.addressLine1,
        address.postalCode,
        address.city,
        address.country,
        address.phone,
        address.isDefault
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) =>
          this.onOrderSaved(
            updated,
            this.orderAddresses.map((a) => (a.id === selected.id ? updated : a))
          ),
        error: (err: unknown) => {
          this.orderAddressSubmitting = false;
          this.orderAddressSubmitError = this.message(err, 'Não foi possível atualizar a morada de entrega.');
        }
      });
  }

  openDeleteOrderAddressModal(address: HouseholdOrderAddressViewModel): void {
    this.deleteError = null;
    this.orderToDelete = address;
  }

  deleteOrderAddress(): void {
    const address = this.orderToDelete;
    if (!address || this.deleting) return;

    this.deleting = true;
    this.deleteError = null;
    this.orderAddressService
      .deleteHouseholdOrderAddress(address.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.orderAddresses = this.orderAddresses.filter((a) => a.id !== address.id);
          this.deleting = false;
          this.cancelDelete();
        },
        error: (err: unknown) => {
          this.deleteError = this.message(err, 'Não foi possível eliminar a morada de entrega.');
          this.deleting = false;
        }
      });
  }

  cancelDelete(): void {
    if (this.deleting) return;

    this.orderToDelete = null;
    this.billingToDelete = null;
    this.deleteError = null;
  }

  // ---------- Endereços de faturação ----------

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
          this.billingAddressesError = this.message(err, 'Não foi possível carregar os endereços de faturação.');
          this.billingAddressesLoading = false;
        }
      });
  }

  openBillingAddressForm(): void {
    this.selectedBillingAddress = null;
    this.billingAddressForm = emptyBillingForm();
    this.billingAddressSubmitError = null;
    this.billingAddressFormOpen = true;
  }

  openEditBillingAddress(address: HouseholdBillingAddressViewModel): void {
    this.selectedBillingAddress = address;
    this.billingAddressForm = {
      billingName: address.billingName ?? '',
      billingNif: address.billingNif ?? '',
      addressLine1: address.addressLine1,
      postalCode: address.postalCode,
      city: address.city,
      country: address.country,
      phone: address.phone ?? ''
    };
    this.billingAddressSubmitError = null;
    this.billingAddressFormOpen = true;
  }

  closeBillingAddressForm(): void {
    if (this.billingAddressSubmitting) return;

    this.billingAddressFormOpen = false;
    this.selectedBillingAddress = null;
    this.billingAddressSubmitError = null;
  }

  postBillingAddress(): void {
    if (this.selectedBillingAddress) {
      this.patchBillingAddress();
      return;
    }

    const address = this.buildBillingAddress();
    if (this.billingAddressSubmitting || !address) return;

    this.billingAddressSubmitting = true;
    this.billingAddressService
      .postHouseholdBillingAddress(address)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => this.onBillingSaved([...this.billingAddresses, created]),
        error: (err: unknown) => {
          this.billingAddressSubmitting = false;
          this.billingAddressSubmitError = this.message(err, 'Não foi possível adicionar o endereço de faturação.');
        }
      });
  }

  patchBillingAddress(): void {
    const selected = this.selectedBillingAddress;
    const address = this.buildBillingAddress();
    if (this.billingAddressSubmitting || !selected || !address) return;

    this.billingAddressSubmitting = true;
    this.billingAddressService
      .patchHouseholdBillingAddress(
        selected.id,
        address.billingName,
        address.billingNif,
        address.addressLine1,
        address.postalCode,
        address.city,
        address.country,
        address.phone
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) =>
          this.onBillingSaved(this.billingAddresses.map((a) => (a.id === selected.id ? updated : a))),
        error: (err: unknown) => {
          this.billingAddressSubmitting = false;
          this.billingAddressSubmitError = this.message(err, 'Não foi possível atualizar o endereço de faturação.');
        }
      });
  }

  openDeleteBillingAddressModal(address: HouseholdBillingAddressViewModel): void {
    this.deleteError = null;
    this.billingToDelete = address;
  }

  deleteBillingAddress(): void {
    const address = this.billingToDelete;
    if (!address || this.deleting) return;

    this.deleting = true;
    this.deleteError = null;
    this.billingAddressService
      .deleteHouseholdBillingAddress(address.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.billingAddresses = this.billingAddresses.filter((a) => a.id !== address.id);
          this.deleting = false;
          this.cancelDelete();
        },
        error: (err: unknown) => {
          this.deleteError = this.message(err, 'Não foi possível eliminar o endereço de faturação.');
          this.deleting = false;
        }
      });
  }

  // ---------- Auxiliares ----------

  private buildOrderAddress(): Omit<HouseholdOrderAddressViewModel, 'id'> | null {
    const f = this.orderAddressForm;
    const required = [f.recipientName, f.addressLine1, f.postalCode, f.city, f.country];
    if (required.some((value) => !value.trim())) {
      this.orderAddressSubmitError = 'Preencha todos os campos obrigatórios da morada de entrega.';
      return null;
    }

    const postalCode = normalizePostalCode(f.postalCode, f.country);
    if (!postalCode) {
      this.orderAddressSubmitError = 'Indique o código postal no formato 1000-001.';
      return null;
    }
    if (f.phone.trim() && !isValidPhone(f.phone, f.country)) {
      this.orderAddressSubmitError = 'Indique um número de telefone válido.';
      return null;
    }

    this.orderAddressSubmitError = null;
    return {
      label: f.label.trim() || null,
      recipientName: f.recipientName.trim(),
      addressLine1: f.addressLine1.trim(),
      postalCode,
      city: f.city.trim(),
      country: f.country.trim(),
      phone: f.phone.trim() || null,
      isDefault: f.isDefault
    };
  }

  private buildBillingAddress(): Omit<HouseholdBillingAddressViewModel, 'id'> | null {
    const f = this.billingAddressForm;
    const required = [f.billingName, f.billingNif, f.addressLine1, f.postalCode, f.city, f.country];
    if (required.some((value) => !value.trim())) {
      this.billingAddressSubmitError = 'Preencha todos os campos obrigatórios do endereço de faturação.';
      return null;
    }

    if (!isValidNif(f.billingNif, f.country)) {
      this.billingAddressSubmitError = 'Indique um NIF válido, com 9 dígitos.';
      return null;
    }
    const postalCode = normalizePostalCode(f.postalCode, f.country);
    if (!postalCode) {
      this.billingAddressSubmitError = 'Indique o código postal no formato 1000-001.';
      return null;
    }
    if (f.phone.trim() && !isValidPhone(f.phone, f.country)) {
      this.billingAddressSubmitError = 'Indique um número de telefone válido.';
      return null;
    }

    this.billingAddressSubmitError = null;
    return {
      billingName: f.billingName.trim(),
      billingNif: f.billingNif.replace(/\s/g, ''),
      addressLine1: f.addressLine1.trim(),
      postalCode,
      city: f.city.trim(),
      country: f.country.trim(),
      phone: f.phone.trim() || null
    };
  }

  private onOrderSaved(saved: HouseholdOrderAddressViewModel, list: HouseholdOrderAddressViewModel[]): void {
    this.orderAddresses = list;
    this.orderAddressSubmitting = false;
    this.closeOrderAddressForm();

    // Só pode haver uma predefinida: recarrega para atualizar as outras.
    if (saved.isDefault) {
      this.loadOrderAddresses();
    }
  }

  private onBillingSaved(list: HouseholdBillingAddressViewModel[]): void {
    this.billingAddresses = list;
    this.billingAddressSubmitting = false;
    this.closeBillingAddressForm();
  }

  private message(err: unknown, fallback: string): string {
    return err instanceof Error ? err.message : fallback;
  }
}