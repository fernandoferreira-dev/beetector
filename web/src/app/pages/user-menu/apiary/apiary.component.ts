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

  toggleApiary(apiary: ApiaryViewModel): void {
    apiary.expanded = !apiary.expanded;
  }

  trackApiary(_index: number, apiary: ApiaryViewModel): number {
    return apiary.id;
  }

  trackHive(_index: number, hive: HiveViewModel): number {
    return hive.id;
  }
}