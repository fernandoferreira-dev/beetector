import { Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, switchMap, throwError } from 'rxjs';
import { UserApiService } from './user-api.service';
import { HttpParams } from '@angular/common/http';

export interface HiveViewModel {
    id: number;
    name: string;
    batteryPercentage: number | null;
    currentStatus: string | null;
    temperature: number | null;
    humidityPercent: number | null;
    dailyBeeBalance: number | null;
    audioLevelDb: number | null;
    audioFreqHz: number | null;
    devEui: string | null;
    gatewayBatteryPct: number | null;
    rssi: number | null;
    snr: number | null;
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
    devEui?: string | null;
    gatewayBatteryPct?: number | null;
    rssi?: number | null;
    snr?: number | null;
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
        dailyBeeBalance: number | null,
        audioLevelDb: number | null,
        audioFreqHz: number | null,
        devEui: string | null,
        gatewayBatteryPct: number | null,
        rssi: number | null,
        snr: number | null
    ): Observable<HiveViewModel> {
        const url = this.getUserUrl(`hives/${hiveId}/readings/latest`);

        if (!url) {
            return this.notAuthenticated(
                'É necessário iniciar sessão para carregar os dados da colmeia.'
            );
        }

        return this.http.get<ReadingApiDto | null>(url).pipe(
            map((reading) => {
                return {
                    id: hiveId,
                    name,
                    batteryPercentage: reading?.batteryPct ?? batteryPercentage,
                    currentStatus: reading?.stateCode?.toString() ?? currentStatus,
                    temperature: reading?.temperature ?? temperature,
                    humidityPercent: reading?.humidityPct ?? humidityPercent,
                    dailyBeeBalance: reading?.beeBalance ?? dailyBeeBalance,
                    audioLevelDb: reading?.audioLevelDb ?? audioLevelDb,
                    audioFreqHz: reading?.audioFreqHz ?? audioFreqHz,
                    devEui: reading?.devEui ?? devEui,
                    gatewayBatteryPct: reading?.gatewayBatteryPct ?? gatewayBatteryPct,
                    rssi: reading?.rssi ?? rssi,
                    snr: reading?.snr ?? snr,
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
                            const readingsUrl = this.getUserUrl(`hives/${hive.hiveId}/readings/latest`);
                            if (!readingsUrl) {
                                return this.notAuthenticated('É necessário iniciar sessão para carregar as colmeias.');
                            }

                            return this.http
                                .get<ReadingApiDto | null>(readingsUrl)
                                .pipe(map((reading) => {
                                    return {
                                        id: hive.hiveId,
                                        name: hive.hiveName,
                                        batteryPercentage: reading?.batteryPct ?? hive.batteryPercentage,
                                        currentStatus: reading?.stateCode?.toString() ?? null,
                                        temperature: reading?.temperature ?? null,
                                        humidityPercent: reading?.humidityPct ?? null,
                                        dailyBeeBalance: reading?.beeBalance ?? null,
                                        audioLevelDb: reading?.audioLevelDb ?? null,
                                        audioFreqHz: reading?.audioFreqHz ?? null,
                                        devEui: reading?.devEui ?? null,
                                        gatewayBatteryPct: reading?.gatewayBatteryPct ?? null,
                                        rssi: reading?.rssi ?? null,
                                        snr: reading?.snr ?? null,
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

    getHiveReadings(hiveId: number, from?: Date, to?: Date): Observable<ReadingApiDto[]> {
        const url = this.getUserUrl(`hives/${hiveId}/readings`);
        if (!url) return this.notAuthenticated('É necessário iniciar sessão para visualizar os gráficos.');

        let params = new HttpParams();    
        if(from) params = params.set('from', from.toISOString());
        if(to) params = params.set('to', to.toISOString());

        return this.http.get<ReadingApiDto[]>(url, {params});
    }
}
