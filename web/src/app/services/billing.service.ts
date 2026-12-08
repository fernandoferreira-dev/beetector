import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, throwError } from 'rxjs';
import { API_BASE_URL } from './api.constants';
import { AuthService } from './auth.service';

export interface BillingViewModel {
    billingEmail: string | null;
}

interface BillingApiDto {
    billingEmail: string | null;
}

@Injectable({ providedIn: 'root' })
export class BillingService {
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    getBillings(): Observable<BillingViewModel[]> {
        const userId = this.authService.currentUser?.userId;
        const token = this.authService.getAccessToken();
        if (userId === undefined || !token) {
            return throwError(() => new Error('É necessário iniciar sessão para carregar os emails de faturação'));
        }

        return this.http
            .get<BillingApiDto[]>(`${API_BASE_URL}/users/${userId}/billings`)
            .pipe(
                map((items) =>
                    items.map((item) => ({
                        billingEmail: item.billingEmail
                    }))
                )
            );
    }
}