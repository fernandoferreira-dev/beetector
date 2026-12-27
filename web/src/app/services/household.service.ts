import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { UserApiService } from './user-api.service';

export interface HouseholdOrderAddressViewModel {
    id: number;
    label: string | null;
    recipientName: string;
    addressLine1: string;
    postalCode: string;
    city: string;
    country: string;
    phone: string | null;
    isDefault: boolean;
}

export interface HouseholdBillingAddressViewModel {
    id: number;
    billingName: string | null;
    billingNif: string | null;
    addressLine1: string;
    postalCode: string;
    city: string;
    country: string;
    phone: string | null;
}

interface HouseholdOrderAddressApiDto {
    addressId: number;
    addressLabel: string | null;
    recipientName: string;
    addressLine1: string;
    postalCode: string;
    city: string;
    country: string;
    phone: string | null;
    isDefault: boolean;
}

interface HouseholdBillingAddressApiDto {
    addressId: number;
    billingName: string | null;
    billingNif: string | null;
    addressLine1: string;
    postalCode: string;
    city: string;
    country: string;
    phone: string | null;
}

//Order
export type NewHouseholdOrderAddress = Omit<HouseholdOrderAddressViewModel, 'id'>;
@Injectable({ providedIn: 'root' })
export class HouseholdOrderAddressService extends UserApiService {

    private getUrl(): string | null {
        return this.getUserUrl('householdorderaddresses');
    }

    getHouseholdOrderAddress(): Observable<HouseholdOrderAddressViewModel[]> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para gerir as moradas de entrega.');

        return this.http
            .get<HouseholdOrderAddressApiDto[]>(url)
            .pipe(map((items) => items.map((item) => this.toViewModel(item))));
    }

    postHouseholdOrderAddress(address: NewHouseholdOrderAddress): Observable<HouseholdOrderAddressViewModel> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para gerir as moradas de entrega.');

        const { label, ...rest } = address;
        const body = { ...rest, addressLabel: label };

        return this.http
            .post<HouseholdOrderAddressApiDto>(url, body)
            .pipe(map((item) => this.toViewModel(item)));
    }

    deleteHouseholdOrderAddress(addressId: number): Observable<void> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para gerir as moradas de entrega.');

        return this.http.delete<void>(`${url}/${addressId}`);
    }

    private toViewModel({ addressId, addressLabel, ...rest }: HouseholdOrderAddressApiDto): HouseholdOrderAddressViewModel {
        return { ...rest, id: addressId, label: addressLabel };
    }

    patchHouseholdOrderAddress(id: number, label: string | null, recipientName: string, addressLine1: string, postalCode: string, city: string, country: string, phone: string | null, isDefault: boolean): Observable<HouseholdOrderAddressViewModel> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para editar as moradas de entrega.');

        const body = { addressLabel: label, recipientName, addressLine1, postalCode, city, country, phone, isDefault };

        return this.http
            .patch<HouseholdOrderAddressApiDto>(`${url}/${id}`, body)
            .pipe(map((item) => this.toViewModel(item)));
    }
}

//Billing
export type NewHouseholdBillingAddress = Omit<HouseholdBillingAddressViewModel, 'id'>;
@Injectable({ providedIn: 'root' })
export class HouseholdBillingAddressService extends UserApiService {

    private getUrl(): string | null {
        return this.getUserUrl('householdbillingaddresses');
    }

    getHouseholdBillingAddress(): Observable<HouseholdBillingAddressViewModel[]> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para gerir as moradas de faturação.');

        return this.http
            .get<HouseholdBillingAddressApiDto[]>(url)
            .pipe(map((items) => items.map((item) => this.toViewModel(item))));
    }

    postHouseholdBillingAddress(address: NewHouseholdBillingAddress): Observable<HouseholdBillingAddressViewModel> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para gerir as moradas de faturação.');

        return this.http
            .post<HouseholdBillingAddressApiDto>(url, address)
            .pipe(map((item) => this.toViewModel(item)));
    }

    deleteHouseholdBillingAddress(addressId: number): Observable<void> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para gerir as moradas de faturação.');

        return this.http.delete<void>(`${url}/${addressId}`);
    }

    private toViewModel({ addressId, ...rest }: HouseholdBillingAddressApiDto): HouseholdBillingAddressViewModel {
        return { ...rest, id: addressId };
    }

    patchHouseholdBillingAddress(id: number, billingName: string | null, billingNif: string | null, addressLine1: string, postalCode: string, city: string, country: string, phone: string | null): Observable<HouseholdBillingAddressViewModel> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para editar as moradas de faturação.');

        const body = { billingName, billingNif, addressLine1, postalCode, city, country, phone };

        return this.http
            .patch<HouseholdBillingAddressApiDto>(`${url}/${id}`, body)
            .pipe(map((item) => this.toViewModel(item)));
    }
}
