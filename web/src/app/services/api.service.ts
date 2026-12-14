import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from './api.constants';

@Injectable()
export abstract class ApiService {
    protected readonly http = inject(HttpClient);

    protected getApiUrl(resource: string): string {
        return `${API_BASE_URL}/${resource}`;
    }
}
