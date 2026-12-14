import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { UserApiService } from './user-api.service';

export interface OrderViewModel {
    id: number;
    amount: number;
    paidDate: string;
    orderStatus: string;
    trackingCode: string | null;
    invoiceUrl: string | null;
}

interface OrderApiDto {
    orderId: number;
    userId: number;
    amount: number;
    paidAt: string;
    orderStatus: string;
    shippingAddressId: number | null;
    trackingCode: string | null;
    invoiceUrl: string | null;
}

@Injectable({ providedIn: 'root' })
export class OrderService extends UserApiService {

    private getUrl(): string | null {
        return this.getUserUrl('orders');
    }

    getOrders(): Observable<OrderViewModel[]> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para carregar as encomendas.');

        return this.http
            .get<OrderApiDto[]>(url)
            .pipe(
                map((items) =>
                    items.map((item) => ({
                        id: item.orderId,
                        amount: item.amount,
                        paidDate: item.paidAt,
                        orderStatus: item.orderStatus,
                        trackingCode: item.trackingCode,
                        invoiceUrl: item.invoiceUrl
                    }))
                )
            );
    }
}