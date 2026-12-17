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
}

export interface EventApiDto {
    eventId: number;
    hiveId: number;
    stateCode: number | null;
    previousState: number | null;
    startedAt: string | null;
    notifiedAt: string | null;
}

@Injectable({providedIn: 'root'})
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
            notifiedAt: event.notifiedAt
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