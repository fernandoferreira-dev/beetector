import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { UserApiService } from './user-api.service';

export interface EventsViewModel {
    eventId: number;
    hiveId: number;
    stateCode: number | null;
    previousState: number | null;
    startedAt: string | null;
    notifiedAt: string | null;
    observedValue: number | null;
    referenceValue: number | null;
    thresholdValue: number | null;
    changePercent: number | null;
    eventType: EventType
}

export interface EventApiDto {
    eventId: number;
    hiveId: number;
    stateCode: number | null;
    previousState: number | null;
    startedAt: string | null;
    notifiedAt: string | null;
    observedValue: number | null;
    referenceValue: number | null;
    thresholdValue: number | null;
    changePercent: number | null;
    eventType: EventType;
}

type EventType =
    | 'STATE_CHANGED'
    | 'TEMPERATURE_HIGH'
    | 'TEMPERATURE_LOW'
    | 'HUMIDITY_HIGH'
    | 'HUMIDITY_LOW'
    | 'BEE_BALANCE_UP_75'
    | 'BEE_BALANCE_DOWN_75';

@Injectable({ providedIn: 'root' })
export class EventService extends UserApiService {
    private getUrl(): string | null {
        return this.getUserUrl('events');
    }

    private toViewModel(event: EventApiDto): EventsViewModel {
        return {
            eventId: event.eventId,
            hiveId: event.hiveId,
            stateCode: event.stateCode,
            previousState: event.previousState,
            startedAt: event.startedAt,
            notifiedAt: event.notifiedAt,
            observedValue: event.observedValue,
            referenceValue: event.referenceValue,
            thresholdValue: event.thresholdValue,
            changePercent: event.changePercent,
            eventType: event.eventType
        };
    }

    getEventData(hiveId: number): Observable<EventsViewModel[]> {
        const url = this.getUserUrl(`hives/${hiveId}/events`);

        if (!url) {
            return this.notAuthenticated(
                'É necessário iniciar sessão para carregar os eventos da colmeia.'
            );
        }

        return this.http
            .get<EventApiDto[]>(url)
            .pipe(map((events) => events.map((event) => this.toViewModel(event))));
    }
}