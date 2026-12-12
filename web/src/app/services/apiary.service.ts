import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, switchMap, throwError } from 'rxjs';
import { API_BASE_URL } from './api.constants';
import { AuthService } from './auth.service';

export interface HiveViewModel {
    id: number;
    name: string;
    batteryPercentage: number | null;
    currentStatus: string | null;
    temperature: number | null;
    humidityPercent: number | null;
    dailyBeeBalance: number | null;
    receivedAt: string | null;
}

export interface ApiaryViewModel {
    id: number;
    name: string;
    latitude: number | null;
    longitude: number | null;
    expanded: boolean;
    hives: HiveViewModel[];
}

interface ApiaryApiDto {
    apiaryId: number;
    apiaryName: string;
    apiaryLat: number | null;
    apiaryLon: number | null;
    hives: HiveApiDto[];
}

interface HiveApiDto {
    hiveId: number;
    hiveName: string;
    hiveLat: number | null;
    hiveLon: number | null;
    batteryPercentage: number | null;
    favorite: boolean;
}

export interface ReadingApiDto {
    receivedAt: string;
    temperature: number | null;
    humidityPct: number | null;
    beeBalance: number;
    audioLevelDb: number | null;
    audioFreqHz: number | null;
    stateCode: number | null;
    batteryMv: number | null;
    batteryPct: number | null;
}

@Injectable({ providedIn: 'root' })
export class ApiaryService {
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);

    getApiaries(): Observable<ApiaryViewModel[]> {
        const userId = this.authService.currentUser?.userId;
        const token = this.authService.getAccessToken();
        if (userId === undefined || !token) {
            return throwError(() => new Error('É necessário iniciar sessão para carregar os apiários.'));
        }

        return this.http
            .get<ApiaryApiDto[]>(`${API_BASE_URL}/users/${userId}/apiaries`)
            .pipe(
                switchMap((items) => {
                    if (items.length === 0) {
                        return of([]);
                    }

                    const apiaryRequests = items.map((item, index) => {
                        if (item.hives.length === 0) {
                            return of({
                                id: item.apiaryId,
                                name: item.apiaryName,
                                latitude: item.apiaryLat,
                                longitude: item.apiaryLon,
                                expanded: index === 0,
                                hives: []
                            });
                        }

                        const hiveRequests = item.hives.map((hive) =>
                            this.http
                                .get<ReadingApiDto[]>(`${API_BASE_URL}/users/${userId}/hives/${hive.hiveId}/readings`)
                                .pipe(catchError(() => of([])))
                                .pipe(map((readings) => {
                                    const reading = readings.length > 0
                                        ? readings[readings.length - 1]
                                        : null;
                                    return {
                                        id: hive.hiveId,
                                        name: hive.hiveName,
                                        batteryPercentage: reading?.batteryPct ?? hive.batteryPercentage,
                                        currentStatus: reading?.stateCode?.toString() ?? null,
                                        temperature: reading?.temperature ?? null,
                                        humidityPercent: reading?.humidityPct ?? null,
                                        dailyBeeBalance: reading?.beeBalance ?? null,
                                        receivedAt: reading?.receivedAt ?? null
                                    };
                                }))
                        );

                        return forkJoin(hiveRequests).pipe(
                            map((hives) => ({
                                id: item.apiaryId,
                                name: item.apiaryName,
                                latitude: item.apiaryLat,
                                longitude: item.apiaryLon,
                                expanded: index === 0,
                                hives
                            }))
                        );
                    });

                    return forkJoin(apiaryRequests);
                })
            );
    }
}
