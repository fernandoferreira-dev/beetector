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
    addressLine2: string | null;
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
    addressLine2: string | null;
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
    addressLine2: string | null;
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
    addressLine2: string | null;
    postalCode: string;
    city: string;
    country: string;
    phone: string | null;
}


@Injectable({ providedIn: 'root' })
export class HouseholdOrderAddressService {
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    getHouseholdOrderAddress(): Observable<HouseholdOrderAddressViewModel[]> {
        const userId = this.authService.currentUser?.userId;
        const token = this.authService.getAccessToken();
        if (userId === undefined || !token) {
            return throwError(() => new Error('É necessário iniciar sessão para carregar as moradas de entrega.'));
        }

        return this.http
            .get<HouseholdOrderAddressApiDto[]>(`${API_BASE_URL}/users/${userId}/householdorderaddresses`)
            .pipe(
                map((items) =>
                    items.map((item) => ({
                        id: item.addressId,
                        label: item.addressLabel,
                        recipientName: item.recipientName,
                        addressLine1: item.addressLine1,
                        addressLine2: item.addressLine2,
                        postalCode: item.postalCode,
                        city: item.city,
                        country: item.country,
                        phone: item.phone,
                        isDefault: item.isDefault
                    }))
                )
            );
    }
}

@Injectable({ providedIn: 'root' })
export class HouseholdBillingAddressService {
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    getHouseholdBillingAddress(): Observable<HouseholdBillingAddressViewModel[]> {
        const userId = this.authService.currentUser?.userId;
        const token = this.authService.getAccessToken();
        if (userId === undefined || !token) {
            return throwError(() => new Error('É necessário iniciar sessão para carregar os endereços de faturação.'));
        }

        return this.http
            .get<HouseholdBillingAddressApiDto[]>(`${API_BASE_URL}/users/${userId}/householdbillingaddresses`)
            .pipe(
                map((items) =>
                    items.map((item) => ({
                        id: item.addressId,
                        billingName: item.billingName,
                        billingNif: item.billingNif,
                        addressLine1: item.addressLine1,
                        addressLine2: item.addressLine2,
                        postalCode: item.postalCode,
                        city: item.city,
                        country: item.country,
                        phone: item.phone
                    }))
                )
            );
    }
}