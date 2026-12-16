import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IconComponent } from '../../../icon.component';
import { icons } from '../../../icons';
import { ApiaryService, ApiaryViewModel, HiveViewModel } from '../../../services/apiary.service';
import { EventService, EventsViewModel } from '../../../services/event.service';
import { InspectionService, InspectionsViewModel } from '../../../services/inspections.service';

@Component({
  selector: 'app-apiary',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  templateUrl: './apiary.component.html'
})
export class ApiaryComponent implements OnInit {
  private readonly apiaryService = inject(ApiaryService);
  private readonly eventService = inject(EventService);
  private readonly inspectionsService = inject(InspectionService);
  private readonly destroyRef = inject(DestroyRef);

  readonly icons = icons;

  apiaries: ApiaryViewModel[] = [];
  loading = false;
  errorMessage: string | null = null;
  apiaryFormOpen = false;
  apiarySubmitting = false;
  apiaryError: string | null = null;
  selectedApiary: ApiaryViewModel | null = null;
  apiaryForm: { name: string; latitude: number | null; longitude: number | null } = {
    name: '',
    latitude: null,
    longitude: null
  };

  ngOnInit(): void {
    this.loadApiaries();
  }

  loadApiaries(): void {
    this.loading = true;
    this.errorMessage = null;

    this.apiaryService
      .getApiaries()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.apiaries = data;
          this.loading = false;
        },
        error: (err: unknown) => {
          this.errorMessage =
            err instanceof Error ? err.message : 'Não foi possível carregar os apiários.';
          this.loading = false;
        }
      });
  }

  trackApiary(_index: number, apiary: ApiaryViewModel): number {
    return apiary.id;
  }

  trackHive(_index: number, hive: HiveViewModel): number {
    return hive.id;
  }

  trackEvent(_index: number, event: EventsViewModel): number {
    return event.eventId;
  }

  toggleApiary(apiary: ApiaryViewModel): void {
    apiary.expanded = !apiary.expanded;
  }

  openApiaryForm(apiary: ApiaryViewModel): void {
    this.selectedApiary = apiary;
    this.apiaryForm.name = apiary.name;
    this.apiaryForm.latitude = apiary.latitude;
    this.apiaryForm.longitude = apiary.longitude;
    this.apiaryError = null;
    this.apiaryFormOpen = true;
  }

  closeApiaryForm(): void {
    if (this.apiarySubmitting) {
      return;
    }

    this.apiaryError = null;
    this.apiaryFormOpen = false;
    this.selectedApiary = null;
  }

  patchApiaries(): void {
    if (this.apiarySubmitting) {
      return;
    }

    this.apiaryError = null;

    if (!this.selectedApiary) {
      this.apiaryError = 'Não foi possível encontrar o apiário para atualizar.';
      return;
    }

    const { latitude, longitude } = this.apiaryForm;
    if (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) {
      this.apiaryError = 'A latitude deve ser um número entre -90 e 90.';
      return;
    }

    if (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) {
      this.apiaryError = 'A longitude deve ser um número entre -180 e 180.';
      return;
    }

    const apiary = this.selectedApiary;
    this.apiarySubmitting = true;
    this.apiaryService
      .patchUserApiary(
        apiary.id,
        this.apiaryForm.name,
        latitude,
        longitude
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedApiary) => {
          this.apiaries = this.apiaries.map((item) =>
            item.id === apiary.id
              ? { ...updatedApiary, hives: apiary.hives, expanded: apiary.expanded }
              : item
          );
          this.apiarySubmitting = false;
          this.closeApiaryForm();
        },
        error: (err: unknown) => {
          this.apiaryError =
            err instanceof Error ? err.message : 'Não foi possível atualizar o apiário.';
          this.apiarySubmitting = false;
        }
      });
  }

  hiveLoading = false;
  hiveError: string | null = null;
  hiveFormOpen = false;
  selectedHive: HiveViewModel | null = null;
  hiveData: HiveViewModel | null = null;
  EventData: EventsViewModel[] = [];
  eventLoading = false;
  eventError: string | null = null;
  InspectionData: InspectionsViewModel[] = [];
  inspectionLoading = false;
  inspectionError: string | null = null;
  activeHiveSection: 'telemetry' | 'events' | 'inspections' | 'observations' = 'telemetry';

  getHiveData(hive: HiveViewModel): void {
    this.selectedHive = hive;
    this.hiveData = hive;
    this.hiveFormOpen = true;
    this.hiveLoading = true;
    this.hiveError = null;
    this.activeHiveSection = 'telemetry'
    this.apiaryService
      .getHiveData(
        hive.id,
        hive.name,
        hive.batteryPercentage,
        hive.currentStatus,
        hive.temperature,
        hive.humidityPercent,
        hive.dailyBeeBalance,
        hive.audioLevelDb,
        hive.audioFreqHz,
        hive.devEui,
        hive.gatewayBatteryPct,
        hive.rssi,
        hive.snr
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (this.selectedHive?.id !== hive.id) {
            return;
          }

          this.selectedHive = data;
          this.hiveData = data;
          this.hiveLoading = false;
        },
        error: (err: unknown) => {
          if (this.selectedHive?.id !== hive.id) {
            return;
          }

          this.hiveError =
            err instanceof Error ? err.message : 'Erro ao carregar dados da colmeia.';
          this.hiveLoading = false;
        }
      })
  }

  OpenHiveform() {
    this.hiveFormOpen = true;
  }

  hiveFormClose() {
    this.hiveFormOpen = false;
    this.selectedHive = null;
    this.hiveData = null;
    this.hiveLoading = false;
    this.EventData = [];
    this.eventLoading = false;
    this.eventError = null;
    this.InspectionData = [];
    this.inspectionLoading = false;
    this.inspectionError = null;
  }

  getEventData(hive: HiveViewModel): void {
    this.selectedHive = hive;
    this.EventData = [];
    this.eventLoading = true;
    this.eventError = null;
    this.activeHiveSection = 'events';

    this.eventService
      .getEventData(hive.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (this.selectedHive?.id !== hive.id) {
            return;
          }

          this.EventData = data;
          this.eventLoading = false;
        },
        error: (err: unknown) => {
          if (this.selectedHive?.id !== hive.id) {
            return;
          }

          this.EventData = [];
          this.eventError =
            err instanceof Error ? err.message : 'Erro ao carregar eventos da colmeia.';
          this.eventLoading = false;
        }
      });
  }

  getInspectData(hive: HiveViewModel): void {
    this.selectedHive = hive;
    this.InspectionData = [];
    this.inspectionLoading = true;
    this.inspectionError = null;
    this.activeHiveSection = 'inspections';

    this.inspectionsService
      .getInspectionData(hive.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (this.selectedHive?.id !== hive.id) {
            return;
          }

          this.InspectionData = data;
          this.inspectionLoading = false;
        },
        error: (err: unknown) => {
          if (this.selectedHive?.id !== hive.id) {
            return;
          }

          this.InspectionData = [];
          this.inspectionError =
            err instanceof Error ? err.message : 'Erro ao carregar inspeções da colmeia.';
          this.inspectionLoading = false;
        }
      });
  }
}