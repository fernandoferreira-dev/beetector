import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IconComponent } from '../../../icon.component';
import { ClaimService } from '../../../services/claim.service';
import { finalize, Observable } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { icons } from '../../../icons';


export interface CLaimedHive {
  hiveId: number;
  hiveName: string | null;
  hiveClaimCode: string;
  apiaryId: number | null;
}

export interface CLaimedApiary {
  apiaryId: number;
  apiaryName?: string;
}

export interface ClaimResponse {
  message?: string;
  hives?: CLaimedHive[];
  apiaries?: CLaimedApiary[];
}

@Component({
  selector: 'app-claim',
  standalone: true,
  imports: [IconComponent, FormsModule, CommonModule],
  templateUrl: './claim.component.html'
})

export class ClaimComponent {
  readonly icons = icons;
  private readonly claimService = inject(ClaimService);
  private readonly destroyRef = inject(DestroyRef);

  claimCode = '';

  isSubmitting = false;
  errorMessage: string | null = null;
  successResult: ClaimResponse | null = null;

  onSubmit(): void {
    if (this.isSubmitting) {
      return;
    }

    const trimmedCode = this.claimCode.trim();
    if (!trimmedCode) {
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = null;
    this.successResult = null;

    const redeemClaimService = this.claimService as ClaimService & {
      redeemCode(code: string): Observable<ClaimResponse>;
    };

    redeemClaimService
      .redeemCode(trimmedCode)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isSubmitting = false;
        })
      )
      .subscribe({
        next: (response: ClaimResponse) => {
          this.successResult = response;
          this.claimCode = '';
        },
        error: (err: HttpErrorResponse) => {
          this.handleError(err);
        }
      });
  }

  private handleError(err: HttpErrorResponse): void {
    if (err.status === 400) {
      this.errorMessage = 'O código introduzido é inválido.';
      return;
    }

    if (err.status === 404) {
      this.errorMessage = 'Nenhum colmeia ou apiário corresponde a este código.';
      return;
    }

    if (err.status === 409) {
      this.errorMessage = 'Este código já foi utilizado.';
      return;
    }

    if (err.status === 401 || err.status === 403) {
      this.errorMessage = 'A sessão expirou. Inicie sessão novamente.';
      return;
    }

    this.errorMessage = 'Não foi possível ativar o código. Tente novamente.';
  }
}