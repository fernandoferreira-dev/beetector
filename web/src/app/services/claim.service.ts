import { Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, switchMap, throwError } from 'rxjs';
import { UserApiService } from './user-api.service';
import { HttpParams } from '@angular/common/http';

export type ClaimedResouceType = 'hive' | 'apiary';

export interface ClaimRequestDto {
    code: string;
}

export interface ClaimRequestDto {
    code: string;
}

export interface ClaimedResourceDto {
    type: ClaimedResouceType;
    id: number;
    name: string;
}

export interface ClaimResponseDto {
  message?: string;
  resources: ClaimedResourceDto[];
}

export interface ClaimResultViewModel {
  message?: string;
  resources: ClaimedResourceDto[];
}

@Injectable({ providedIn: 'root' })
export class ClaimService extends UserApiService {
    private getUrl(): string | null {
        return this.getUserUrl('claims');
    }

    private toViewModel(dto: ClaimResponseDto): ClaimResultViewModel {
        return {
            message: dto.message,
            resources: dto.resources ?? []
        };
    }

    redeemCode(code: string): Observable<ClaimResultViewModel> {
        const url = this.getUrl();
        if(!url)
        {
            return this.notAuthenticated(
                'É necessário iniciar sessão para resgatar um código'
            );
        }

        const body: ClaimRequestDto = { code }
        return this.http
            .post<ClaimResponseDto>(url, body)
            .pipe(map((response) => this.toViewModel(response)));
    }
}