import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { IconifyIcon } from '@iconify/types';
import { Subscription, catchError, EMPTY, exhaustMap, filter, timer, take } from 'rxjs';
import { IconComponent } from '../../../icon.component';
import { icons } from '../../../icons';
import { HiveHistoryChartComponent } from './hive-history-chart.component';
import { ModalDirective } from '../../../Modal.directive';
import { ApiaryService, ApiaryViewModel, HiveViewModel, ReadingApiDto } from '../../../services/apiary.service';
import { EventService, EventsViewModel } from '../../../services/event.service';
import { InspectionService, InspectionsViewModel } from '../../../services/inspections.service';

@Component({
  selector: 'app-apiary',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, HiveHistoryChartComponent, ModalDirective],
  templateUrl: './apiary.component.html'
})
export class ApiaryComponent implements OnInit {
  private readonly apiaryService = inject(ApiaryService);
  private readonly eventService = inject(EventService);
  private readonly inspectionsService = inject(InspectionService);
  private readonly destroyRef = inject(DestroyRef);
  private historySub?: Subscription;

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

  hiveLoading = false;
  hiveError: string | null = null;
  hiveFormOpen = false;
  selectedHive: HiveViewModel | null = null;
  hiveData: HiveViewModel | null = null;
  activeHiveSection: 'telemetry' | 'events' | 'inspections' | 'observations' = 'telemetry';

  eventLoading = false;
  eventError: string | null = null;
  eventActionError: string | null = null;
  eventCountError: string | null = null;
  eventUpdatingId: number | null = null;
  eventUnreadOnly = false;
  unreadEventCount: number | null = null;
  EventsData: EventsViewModel[] = [];

  InspectionData: InspectionsViewModel[] = [];
  inspectionLoading = false;
  inspectionError: string | null = null;
  inspectionSubmitting = false;
  inspectionFormOpen = false;
  inspectionFormError: string | null = null;
  inspectionForm: {
    inspectedAt: string;
    hasQueen: boolean | null;
    invasionObserved: boolean | null;
    note: string;
  } = { inspectedAt: '', hasQueen: null, invasionObserved: null, note: '' };

  historyRange: '24h' | '7d' | '30d' = '24h';
  historyRanges = [
    { key: '24h', label: '24 h', hours: 24 },
    { key: '7d', label: '7 dias', hours: 24 * 7 },
    { key: '30d', label: '30 dias', hours: 24 * 30 }
  ] as const;
  historyLoading = false;
  historyError: string | null = null;
  historyData: ReadingApiDto[] = [];

  get observations(): InspectionsViewModel[] {
    return this.InspectionData.filter((item) => item.note?.trim());
  }

  ngOnInit(): void {
    this.loadApiaries();
    this.startAutoRefresh();
  }

  private startAutoRefresh(): void {
    timer(60_000, 60_000)
      .pipe(
        // Não atualiza com o separador escondido, a carregar ou a editar
        filter(() => !document.hidden && !this.loading && !this.apiaryFormOpen),
        // Não inicia um pedido enquanto o anterior não terminar
        exhaustMap(() =>
          this.apiaryService.getApiaries().pipe(catchError(() => EMPTY))
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((data) => {
        // ignora a resposta se entretanto começou a editar
        if (this.apiaryFormOpen) return;

        // mantém abertos os apiários que já estavam abertos
        this.apiaries = data.map((apiary) => ({
          ...apiary,
          expanded: this.apiaries.find((a) => a.id === apiary.id)?.expanded ?? apiary.expanded
        }));

        // atualiza também o modal da colmeia, se estiver aberto
        const hive = this.apiaries
          .flatMap((a) => a.hives)
          .find((h) => h.id === this.selectedHive?.id);
        if (hive) {
          this.selectedHive = hive;
          this.hiveData = hive;
          this.loadUnreadEventCount(hive.id);
        }
      });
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

  getBatteryIcon(percentage: number | null): IconifyIcon {
    if (percentage === null || percentage < 0 || percentage > 100) return icons.chargeBattery;
    if (percentage >= 80) return icons.fullBattery;
    if (percentage >= 45) return icons.highBattery;
    if (percentage >= 15) return icons.middleBattery;
    if (percentage > 0) return icons.lowBattery;
    return icons.emptyBattery;
  }

  toggleApiary(apiary: ApiaryViewModel): void {
    apiary.expanded = !apiary.expanded;
  }

  openApiaryForm(apiary: ApiaryViewModel): void {
    this.selectedApiary = apiary;
    this.apiaryForm = {
      name: apiary.name,
      latitude: apiary.latitude,
      longitude: apiary.longitude
    };
    this.apiaryError = null;
    this.apiaryFormOpen = true;
  }

  closeApiaryForm(): void {
    if (this.apiarySubmitting) return;

    this.apiaryError = null;
    this.apiaryFormOpen = false;
    this.selectedApiary = null;
  }

  patchApiaries(): void {
    if (this.apiarySubmitting) return;

    this.apiaryError = null;

    const apiary = this.selectedApiary;
    if (!apiary) {
      this.apiaryError = 'Não foi possível encontrar o apiário para atualizar.';
      return;
    }

    const name = this.apiaryForm.name.trim();
    if (!name) {
      this.apiaryError = 'O nome do apiário é obrigatório.';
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

    this.apiarySubmitting = true;
    this.apiaryService
      .patchUserApiary(apiary.id, name, latitude, longitude)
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

  getHiveData(hive: HiveViewModel): void {
    this.selectedHive = hive;
    this.hiveData = hive;
    this.unreadEventCount = null;
    this.loadUnreadEventCount(hive.id);
    this.hiveFormOpen = true;
    this.hiveLoading = true;
    this.hiveError = null;
    this.activeHiveSection = 'telemetry';
    this.loadHistory(hive);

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
          if (this.selectedHive?.id !== hive.id) return;
          this.selectedHive = data;
          this.hiveData = data;
          this.hiveLoading = false;
        },
        error: (err: unknown) => {
          if (this.selectedHive?.id !== hive.id) return;
          this.hiveError =
            err instanceof Error ? err.message : 'Erro ao carregar dados da colmeia.';
          this.hiveLoading = false;
        }
      });
  }

  OpenHiveform(): void {
    this.hiveFormOpen = true;
  }

  /** Escape: fecha primeiro o formulário de inspeção, depois o modal. */
  onHiveDismiss(): void {
    if (this.inspectionSubmitting) return;

    if (this.activeHiveSection === 'inspections' && this.inspectionFormOpen) {
      this.closeInspectionForm();
      return;
    }

    this.hiveFormClose();
  }

  hiveFormClose(): void {
    this.historySub?.unsubscribe();
    this.historyData = [];
    this.historyLoading = false;
    this.historyError = null;
    this.hiveFormOpen = false;
    this.selectedHive = null;
    this.hiveData = null;
    this.hiveLoading = false;
    this.hiveError = null;
    this.EventsData = [];
    this.eventLoading = false;
    this.eventError = null;
    this.eventActionError = null;
    this.eventUpdatingId = null;
    this.eventUnreadOnly = false;
    this.InspectionData = [];
    this.inspectionLoading = false;
    this.inspectionError = null;
    this.inspectionFormOpen = false;
    this.inspectionSubmitting = false;
    this.inspectionFormError = null;
  }

  getEventData(hive: HiveViewModel, unreadOnly = this.eventUnreadOnly): void {
    this.selectedHive = hive;
    this.eventUnreadOnly = unreadOnly;
    this.EventsData = [];
    this.eventLoading = true;
    this.eventError = null;
    this.eventActionError = null;
    this.eventUpdatingId = null;
    this.activeHiveSection = 'events';

    this.eventService
      .getEventData(hive.id, unreadOnly)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (this.selectedHive?.id !== hive.id) return;
          this.EventsData = data;
          this.eventLoading = false;
        },
        error: (err: unknown) => {
          if (this.selectedHive?.id !== hive.id) return;
          this.EventsData = [];
          this.eventError =
            err instanceof Error ? err.message : 'Erro ao carregar eventos da colmeia.';
          this.eventLoading = false;
        }
      });
  }

  loadUnreadEventCount(hiveId: number): void {
    this.eventCountError = null;

    this.eventService
      .getEventCount(hiveId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ unread }) => {
          if (this.selectedHive?.id === hiveId) {
            this.unreadEventCount = unread;
          }
        },
        error: (err: unknown) => {
          if (this.selectedHive?.id === hiveId) {
            this.eventCountError =
              err instanceof Error ? err.message : 'Não foi possível carregar a contagem de eventos não lidos.';
          }
        }
      });
  }

  markEventRead(event: EventsViewModel): void {
    const hiveId = this.selectedHive?.id;
    if (hiveId === undefined || event.read || this.eventUpdatingId !== null) return;

    this.eventActionError = null;
    this.eventUpdatingId = event.eventId;

    this.eventService
      .patchEventState(hiveId, event.eventId, true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedEvent) => {
          this.loadUnreadEventCount(hiveId);
          if (this.selectedHive?.id !== hiveId) return;

          this.EventsData = this.eventUnreadOnly
            ? this.EventsData.filter((item) => item.eventId !== updatedEvent.eventId)
            : this.EventsData.map((item) =>
              item.eventId === updatedEvent.eventId ? updatedEvent : item
            );
          this.eventUpdatingId = null;
        },
        error: (err: unknown) => {
          if (this.selectedHive?.id !== hiveId) return;
          this.eventActionError =
            err instanceof Error ? err.message : 'Não foi possível marcar o evento como lido.';
          this.eventUpdatingId = null;
        }
      });
  }

  getInspectData(hive: HiveViewModel, section: 'inspections' | 'observations' = 'inspections'): void {
    this.selectedHive = hive;
    this.InspectionData = [];
    this.inspectionLoading = true;
    this.inspectionError = null;
    this.activeHiveSection = section;

    this.inspectionsService
      .getInspectionData(hive.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (this.selectedHive?.id !== hive.id) return;
          this.InspectionData = data;
          this.inspectionLoading = false;
        },
        error: (err: unknown) => {
          if (this.selectedHive?.id !== hive.id) return;
          this.InspectionData = [];
          this.inspectionError =
            err instanceof Error ? err.message : 'Erro ao carregar inspeções da colmeia.';
          this.inspectionLoading = false;
        }
      });
  }

  getStatusLabel(status: string | null): string {
    return this.getEventStateLabel(status === null ? null : Number(status));
  }

  getEventStateLabel(stateCode: number | null): string {
    switch (stateCode) {
      case 0: return 'Sem sinal';
      case 1: return 'Calma';
      case 2: return 'Ativa';
      case 3: return 'Sem rainha';
      case 4: return 'Alarme';
      default: return 'Sem informação';
    }
  }

  getEventTitle(event: EventsViewModel): string {
    switch (event.eventType) {
      case 'TEMPERATURE_HIGH': return 'Temperatura alta!';
      case 'TEMPERATURE_LOW': return 'Temperatura baixa!';
      case 'HUMIDITY_HIGH': return 'Humidade alta!';
      case 'HUMIDITY_LOW': return 'Humidade baixa!';
      case 'BEE_BALANCE_UP_75': return 'O saldo de abelhas aumentou significativamente!';
      case 'BEE_BALANCE_DOWN_75': return 'O saldo de abelhas diminuiu significativamente!';
      case 'BEEHIVE_FALL': return 'Foi detetada uma queda!';
      case 'STATE_CHANGED': return this.getEventStateLabel(event.stateCode);
      default: return 'Evento';
    }
  }

  openInspectionForm(): void {
    this.inspectionForm = {
      inspectedAt: this.getCurrentLocalDateTime(),
      hasQueen: null,
      invasionObserved: null,
      note: ''
    };
    this.inspectionFormError = null;
    this.inspectionFormOpen = true;
  }

  closeInspectionForm(): void {
    if (this.inspectionSubmitting) return;

    this.inspectionFormOpen = false;
    this.inspectionFormError = null;
  }

  addInspection(): void {
    const hive = this.selectedHive;
    if (this.inspectionSubmitting || !hive) return;

    this.inspectionFormError = null;
    const { inspectedAt, hasQueen, invasionObserved, note } = this.inspectionForm;

    if (!inspectedAt) {
      this.inspectionFormError = 'Indique a data e hora da inspeção.';
      return;
    }

    if (hasQueen === null || invasionObserved === null) {
      this.inspectionFormError = 'Responda às duas perguntas da inspeção.';
      return;
    }

    this.inspectionSubmitting = true;
    this.inspectionsService
      .postInspection({ inspectedAt, hasQueen, invasionObserved, note: note.trim() || null }, hive.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (inspection) => {
          if (this.selectedHive?.id === hive.id) {
            this.InspectionData = [inspection, ...this.InspectionData];
            this.inspectionFormOpen = false;
          }
          this.inspectionSubmitting = false;
        },
        error: (err: unknown) => {
          this.inspectionFormError =
            err instanceof Error ? err.message : 'Não foi possível registar a inspeção.';
          this.inspectionSubmitting = false;
        }
      });
  }

  private getCurrentLocalDateTime(): string {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  }

  loadHistory(hive: HiveViewModel): void {
    const range = this.historyRanges.find(r => r.key === this.historyRange)!;
    const to = new Date();
    const from = new Date(to.getTime() - range.hours * 3_600_000);

    this.historySub?.unsubscribe();
    this.historyData = [];
    this.historyLoading = true;
    this.historyError = null;

    this.historySub = this.apiaryService
      .getHiveReadings(hive.id, from, to)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (this.selectedHive?.id !== hive.id) return;
          this.historyData = data;
          this.historyLoading = false;
        },
        error: (err: unknown) => {
          if (this.selectedHive?.id !== hive.id) return;
          this.historyError =
            err instanceof Error ? err.message : 'Erro ao carregar o histórico dos sensores.';
          this.historyLoading = false;
        }
      });
  }

  setHistoryRange(range: '24h' | '7d' | '30d', hive: HiveViewModel): void {
    this.historyRange = range;
    this.loadHistory(hive);
  }
}