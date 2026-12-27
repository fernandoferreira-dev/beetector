import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { UserApiService } from './user-api.service';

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
export class BillingService extends UserApiService {

    private getUrl(): string | null {
        return this.getUserUrl('billings');
    }

    private toViewModel({ id, billingEmail }: BillingApiDto): BillingViewModel {
        return { id, billingEmail };
    }

    getBillings(): Observable<BillingViewModel[]> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para gerir os emails de faturação.');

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
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para gerir os emails de faturação.');

        return this.http
            .post<BillingApiDto>(url, email)
            .pipe(map((item) => this.toViewModel(item)));
    }

    deleteBillingEmail(emailId: number): Observable<void> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para gerir os emails de faturação.');

        return this.http.delete<void>(`${url}/${emailId}`);
    }

    patchBillingEmail(emailId: number, email: NewBillingEmail): Observable<BillingViewModel> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para gerir os emails de faturação.');

        return this.http
            .patch<BillingApiDto>(`${url}/${emailId}`, email)
            .pipe(map((item) => this.toViewModel(item)));
    }
}