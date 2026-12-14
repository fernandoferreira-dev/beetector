import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ApiService } from './api.service';

@Injectable()
export abstract class UserApiService extends ApiService {
    protected readonly authService = inject(AuthService);

    protected getUserUrl(resource: string): string | null {
        const userId = this.authService.currentUser?.userId;
        if (userId === undefined || !this.authService.getAccessToken()) {
            return null;
        }

        return this.getApiUrl(`users/${userId}/${resource}`);
    }

    protected notAuthenticated(message: string): Observable<never> {
        return throwError(() => new Error(message));
    }
}
