import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, throwError } from 'rxjs';
import { API_BASE_URL } from './api.constants';
import { AuthService } from './auth.service';

export interface HiveViewModel {
  id: number;
  name: string;
  currentStatus: string | null;
  temperature: number | null;
  humidityPercent: number | null;
  passagesPerHour: number | null;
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

export interface HiveApiDto {
  hiveId: number;
  hiveName: string;
  hiveLat: number | null;
  hiveLon: number | null;
  batteryPercentage: number | null;
  favorite: boolean;
  latestReading: ReadingApiDto | null;
}

export interface ReadingApiDto {
  receivedAt: string;
  temperature: number | null;
  humidityPct: number | null;
  beeCount: number | null;
  beeBalance: number | null;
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

  private getUrl(): string | null {
    const userId = this.authService.currentUser?.userId;
    const token = this.authService.getAccessToken();
    if (userId === undefined || !token) return null;

    return `${API_BASE_URL}/users/${userId}/apiaries`;
  }

  private notAuthenticated(): Observable<never> {
    return throwError(() => new Error('É necessário iniciar sessão para gerir os apiários e colmeias.'));
  }

  getApiaries(): Observable<ApiaryViewModel[]> {
    const url = this.getUrl();
    if (!url) return this.notAuthenticated();

    return this.http
      .get<ApiaryApiDto[]>(url)
      .pipe(
        map((items) =>
          items.map((item, index) => ({
            id: item.apiaryId,
            name: item.apiaryName,
            latitude: item.apiaryLat ?? item.hives[0]?.hiveLat ?? null,
            longitude: item.apiaryLon ?? item.hives[0]?.hiveLon ?? null,
            expanded: index === 0,
            hives: item.hives.map((hive) => ({
              id: hive.hiveId,
              name: hive.hiveName,
              currentStatus: hive.latestReading?.stateCode?.toString() ?? null,
              temperature: hive.latestReading?.temperature ?? null,
              humidityPercent: hive.latestReading?.humidityPct ?? null,
              passagesPerHour: hive.latestReading?.beeCount ?? null
            }))
          }))
        )
      );
  }
}