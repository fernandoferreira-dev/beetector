import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, throwError } from 'rxjs';
import { API_BASE_URL } from './api.constants';
import { AuthService } from './auth.service';

export interface BillingViewModel {
    id: number;
    billingEmail: string | null;
}

interface BillingApiDto {
    id: number;
    billingEmail: string | null;
}

export type NewBillingEmail = Pick<BillingApiDto, 'billingEmail'>;
@Injectable({ providedIn: 'root' })
export class BillingService {
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    private getUrl(): string | null {
        const userId = this.authService.currentUser?.userId;
        const token = this.authService.getAccessToken();
        if (userId === undefined || !token) return null;

        return `${API_BASE_URL}/users/${userId}/billings`;
    }

    private notAuthenticated(): Observable<never> {
        return throwError(() => new Error('É necessário iniciar sessão para gerir os emails de faturação.'));
    }

    private toViewModel({ id, billingEmail }: BillingApiDto): BillingViewModel {
        return { id, billingEmail };
    }

    getBillings(): Observable<BillingViewModel[]> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated();

        return this.http
            .get<BillingApiDto[]>(url)
            .pipe(
                map((items) =>
                    items.map((item) => this.toViewModel(item))
                )
            );
    }

    postBillingEmail(email: NewBillingEmail): Observable<BillingViewModel> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated();

        return this.http
            .post<BillingApiDto>(url, email)
            .pipe(map((item) => this.toViewModel(item)));
    }

    deleteBillingEmail(emailId: number): Observable<void> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated();

        return this.http.delete<void>(`${url}/${emailId}`);
    }
}