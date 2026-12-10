import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { IconComponent } from '../../../icon.component';
import { icons } from '../../../icons';
import { OrderService, OrderViewModel } from '../../../services/order.service';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-order',
  standalone: true,
  imports: [CommonModule, IconComponent],
  templateUrl: './orderhist.component.html'
})
export class OrderComponent implements OnInit{
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);

  readonly icons = icons;

  orders: OrderViewModel[] = [];
  loading = false;
  errorMessage: string | null = null;

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading = true;
    this.errorMessage = null;

    this.orderService
      .getOrders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.orders = data;
          this.loading = false;
        },
        error: (err: unknown) => {
          this.errorMessage =
            err instanceof Error ? err.message : 'Não foi possível carregar as encomendas.';
          this.loading = false;
        }
      });
  }

  trackOrder(_index: number, order: OrderViewModel): number {
      return order.id;
    }
}