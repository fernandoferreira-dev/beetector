import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, throwError } from 'rxjs';
import { API_BASE_URL } from './api.constants';
import { AuthService } from './auth.service';

export interface OrderViewModel {
    id: number;
    amount: number;
    paidDate: string;
    orderStatus: string;
    trackingCode: string | null;
    invoiceUrl: string | null;
}

interface OrderApiDto {
    paymentId: number;
    userId: number;
    amount: number;
    paidDate: string;
    orderStatus: string;
    shippingAddressId: number | null;
    trackingCode: string | null;
    invoiceUrl: string | null;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    getOrders(): Observable<OrderViewModel[]> {
        const userId = this.authService.currentUser?.userId;
        const token = this.authService.getAccessToken();
        if (userId === undefined || !token) {
            return throwError(() => new Error('É necessário iniciar sessão para carregar as encomendas'));
        }

        return this.http
            .get<OrderApiDto[]>(`${API_BASE_URL}/users/${userId}/orders`)
            .pipe(
                map((items) =>
                    items.map((item) => ({
                        id: item.paymentId,
                        amount: item.amount,
                        paidDate: item.paidDate,
                        orderStatus: item.orderStatus,
                        trackingCode: item.trackingCode,
                        invoiceUrl: item.invoiceUrl
                    }))
                )
            );
    }
}