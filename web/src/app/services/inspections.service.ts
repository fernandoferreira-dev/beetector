import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { UserApiService } from './user-api.service';

export interface InspectionsViewModel {
    inspectionId: number;
    hiveId: number;
    userId: number;
    inspectedAt: string | null;
    hasQueen: boolean | null;
    invasionObserved: boolean | null;
    note: string | null;
}

export interface InspectionsApiDto {
    inspectionId: number;
    hiveId: number;
    userId: number;
    inspectedAt: string | null;
    hasQueen: boolean | null;
    invasionObserved: boolean | null;
    note: string | null;
}

export type NewInspection = Omit<InspectionsViewModel, 'inspectionId' | 'hiveId' | 'userId'>;
@Injectable({ providedIn: 'root' })
export class InspectionService extends UserApiService {
    private getUrl(): string | null {
        return this.getUserUrl('inspections');
    }

    private toViewModel(inspection: InspectionsApiDto): InspectionsViewModel {
        return {
            inspectionId: inspection.inspectionId,
            hiveId: inspection.hiveId,
            userId: inspection.userId,
            inspectedAt: inspection.inspectedAt,
            hasQueen: inspection.hasQueen,
            invasionObserved: inspection.invasionObserved,
            note: inspection.note
        };
    }

    getInspectionData(hiveId: number): Observable<InspectionsViewModel[]> {
        const url = this.getUserUrl(`hives/${hiveId}/inspections`);

        if(!url) {
            return this.notAuthenticated(
                'É necessário iniciar sessão para carregar as inspeções.'
            );
        }

        return this.http
            .get<InspectionsApiDto[]>(url)
            .pipe(map((inspections) => inspections.map((inspection) => this.toViewModel(inspection))));
    }

    postInspection(inspection: NewInspection, hiveId: number): Observable<InspectionsViewModel> {
        const url = this.getUserUrl(`hives/${hiveId}/inspections`);

        if(!url) {
            return this.notAuthenticated(
                'É necessário iniciar sessão para inserir uma inspeção.'
            );
        }

        return this.http
            .post<InspectionsApiDto>(url, inspection)
            .pipe(map((item) => this.toViewModel(item)));
    }
}