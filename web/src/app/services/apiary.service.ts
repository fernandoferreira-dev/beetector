import { Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, switchMap, throwError } from 'rxjs';
import { UserApiService } from './user-api.service';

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
export class ApiaryService extends UserApiService {

    private getUrl(): string | null {
        return this.getUserUrl('apiaries');
    }

    private toViewModel(apiary: ApiaryApiDto, hives: HiveViewModel[], expanded = false): ApiaryViewModel {
        return {
            id: apiary.apiaryId,
            name: apiary.apiaryName,
            latitude: apiary.apiaryLat,
            longitude: apiary.apiaryLon,
            expanded,
            hives
        };
    }

    getHiveData(
        hiveId: number,
        name: string,
        batteryPercentage: number | null,
        currentStatus: string | null, 
        temperature: number | null, 
        humidityPercent: number | null, 
        dailyBeeBalance: number | null
    ): Observable<HiveViewModel> {
        const url = this.getUserUrl(`hives/${hiveId}/readings`);

        if (!url) {
            return this.notAuthenticated(
                'É necessário iniciar sessão para carregar os dados da colmeia.'
            );
        }

        return this.http.get<ReadingApiDto[]>(url).pipe(
            map((readings) => {
                const reading = readings.length > 0
                    ? readings[readings.length - 1]
                    : null;

                return {
                    id: hiveId,
                    name,
                    batteryPercentage: reading?.batteryPct ?? batteryPercentage,
                    currentStatus: reading?.stateCode?.toString() ?? currentStatus,
                    temperature: reading?.temperature ?? temperature,
                    humidityPercent: reading?.humidityPct ?? humidityPercent,
                    dailyBeeBalance: reading?.beeBalance ?? dailyBeeBalance,
                    receivedAt: reading?.receivedAt ?? null
                };
            })
        );
    }

    getApiaries(): Observable<ApiaryViewModel[]> {
        const url = this.getUrl();
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para carregar os Apiários.');

        return this.http
            .get<ApiaryApiDto[]>(url)
            .pipe(
                switchMap((items) => {
                    if (items.length === 0) {
                        return of([]);
                    }

                    const apiaryRequests = items.map((item, index) => {
                        if (item.hives.length === 0) {
                            return of(this.toViewModel(item, [], index === 0));
                        }

                        const hiveRequests = item.hives.map((hive) => {
                            const readingsUrl = this.getUserUrl(`hives/${hive.hiveId}/readings`);
                            if (!readingsUrl) {
                                return this.notAuthenticated('É necessário iniciar sessão para carregar as colmeias.');
                            }

                            return this.http
                                .get<ReadingApiDto[]>(readingsUrl)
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
                                }));
                        });

                        return forkJoin(hiveRequests).pipe(
                            map((hives) => this.toViewModel(item, hives, index === 0))
                        );
                    });

                    return forkJoin(apiaryRequests);
                })
            );
    }

    patchUserApiary(apiaryId: number, name: string, latitude: number | null, longitude: number | null): Observable<ApiaryViewModel> {
        const url = this.getUserUrl(`apiaries/${apiaryId}`);
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para atualizar o apiário.');

        const body = { name, latitude, longitude };

        return this.http
            .patch<ApiaryApiDto>(url, body)
            .pipe(
                map((item) => this.toViewModel(item, [], true))
            );
    }
}
