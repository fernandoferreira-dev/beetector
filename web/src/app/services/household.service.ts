import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, throwError } from 'rxjs';
import { API_BASE_URL } from './api.constants';
import { AuthService } from './auth.service';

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
export class HouseholdOrderAddressService {
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    private getUrl(): string | null {
        const userId = this.authService.currentUser?.userId;
        const token = this.authService.getAccessToken();
        if (userId === undefined || !token) return null;

        return `${API_BASE_URL}/users/${userId}/householdorderaddresses`;
    }

    getHouseholdOrderAddress(): Observable<HouseholdOrderAddressViewModel[]> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated();

        return this.http
            .get<HouseholdOrderAddressApiDto[]>(url)
            .pipe(map((items) => items.map((item) => this.toViewModel(item))));
    }

    postHouseholdOrderAddress(address: NewHouseholdOrderAddress): Observable<HouseholdOrderAddressViewModel> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated();

        // converter do formato do ecrã para o formato da API
        const { label, ...rest } = address;
        const body = { ...rest, addressLabel: label };

        return this.http
            .post<HouseholdOrderAddressApiDto>(url, body)
            .pipe(map((item) => this.toViewModel(item)));
    }

    deleteHouseholdOrderAddress(addressId: number): Observable<void> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated();

        return this.http.delete<void>(`${url}/${addressId}`);
    }

    private notAuthenticated(): Observable<never> {
        return throwError(() => new Error('É necessário iniciar sessão para gerir as moradas de entrega.'));
    }

    private toViewModel({ addressId, addressLabel, ...rest }: HouseholdOrderAddressApiDto): HouseholdOrderAddressViewModel {
        return { ...rest, id: addressId, label: addressLabel };
    }
}

//Billing
export type NewHouseholdBillingAddress = Omit<HouseholdBillingAddressViewModel, 'id'>;
@Injectable({ providedIn: 'root' })
export class HouseholdBillingAddressService {
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    private getUrl(): string | null {
        const userId = this.authService.currentUser?.userId;
        const token = this.authService.getAccessToken();
        if (userId === undefined || !token) return null;

        return `${API_BASE_URL}/users/${userId}/householdbillingaddresses`;
    }

    getHouseholdBillingAddress(): Observable<HouseholdBillingAddressViewModel[]> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated();

        return this.http
            .get<HouseholdBillingAddressApiDto[]>(url)
            .pipe(map((items) => items.map((item) => this.toViewModel(item))));
    }

    postHouseholdBillingAddress(address: NewHouseholdBillingAddress): Observable<HouseholdBillingAddressViewModel> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated();

        return this.http
            .post<HouseholdBillingAddressApiDto>(url, address)
            .pipe(map((item) => this.toViewModel(item)));
    }

    deleteHouseholdBillingAddress(addressId: number): Observable<void> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated();

        return this.http.delete<void>(`${url}/${addressId}`);
    }

    private notAuthenticated(): Observable<never> {
        return throwError(() => new Error('É necessário iniciar sessão para gerir as moradas de Faturação.'));
    }

    private toViewModel({ addressId, ...rest }: HouseholdBillingAddressApiDto): HouseholdBillingAddressViewModel {
        return { ...rest, id: addressId };
    }
}