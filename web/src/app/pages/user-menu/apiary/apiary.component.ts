import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IconComponent } from '../../../icon.component';
import { icons } from '../../../icons';
import { ApiaryService, ApiaryViewModel, HiveViewModel } from '../../../services/apiary.service';

@Component({
  selector: 'app-apiary',
  standalone: true,
  imports: [CommonModule, IconComponent],
  templateUrl: './apiary.component.html'
})
export class ApiaryComponent implements OnInit {
  private readonly apiaryService = inject(ApiaryService);
  private readonly destroyRef = inject(DestroyRef);

  readonly icons = icons;

  apiaries: ApiaryViewModel[] = [];
  loading = false;
  errorMessage: string | null = null;
  apiaryFormOpen = false;
  apiarySubmitting = false;
  apiarySubmitError: string | null = null;
  apiaryError: string | null = null;
  apiaryForm = {
    name: '',
    latitude: '',
    longitude: ''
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

  toggleApiary(apiary: ApiaryViewModel): void {
    apiary.expanded = !apiary.expanded;
  }

  openApiaryForm(): void {
    this.apiarySubmitError = null;
    this.apiaryFormOpen = true;
  }

  closeApiaryForm(): void {
    if (this.apiarySubmitting) {
      return;
    }

    this.apiarySubmitError = null;
    this.apiaryFormOpen = false;
  }

  patchApiaries(apiaryId: number, changes: { name?: string; latitude?: number; longitude?: number }): void {
    this.apiaryError = null;
    const apiary = this.apiaries.find((item) => item.id === apiaryId);

    if (!apiary) {
      this.apiaryError = 'Não foi possível encontrar o apiário para atualizar.';
      return;
    }

    this.apiarySubmitting = true;
    this.apiaryService
      .patchUserApiary(
        apiaryId,
        changes.name ?? apiary.name,
        changes.latitude ?? apiary.latitude,
        changes.longitude ?? apiary.longitude
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedApiary) => {
          this.apiaries = this.apiaries.map((item) =>
            item.id === apiaryId
              ? { ...updatedApiary, hives: apiary.hives, expanded: apiary.expanded }
              : item
          );
          this.apiarySubmitting = false;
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

  getHiveData(hive: HiveViewModel): void {
    this.selectedHive = hive;
    this.hiveData = hive;
    this.hiveFormOpen = true;
    this.hiveLoading = true;
    this.hiveError = null;

    this.apiaryService
      .getHiveData(
        hive.id,
        hive.name,
        hive.batteryPercentage,
        hive.currentStatus,
        hive.temperature,
        hive.humidityPercent,
        hive.dailyBeeBalance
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
  }
}