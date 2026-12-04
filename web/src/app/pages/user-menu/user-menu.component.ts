import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { AccountComponent } from './account/account.component';
import { ApiaryComponent } from './apiary/apiary.component';
import { BillingComponent } from './billing/billing.component';
import { HouseholdComponent } from './household/household.component';
import { MapComponent } from './map/map.component';
import { OrderComponent } from './order/order.component';

const USER_MENU_SECTIONS = [
  { id: 'account', title: 'A Minha Conta', icon: '/assets/images/account.svg' },
  { id: 'orders', title: 'Histórico de Encomendas', icon: '/assets/images/package.svg' },
  { id: 'addresses', title: 'As Minhas Moradas', icon: '/assets/images/home.svg' },
  { id: 'billing', title: 'Email p/ Envio de Faturação', icon: '/assets/images/pencil.svg' },
  { id: 'apiaries', title: 'Apiários e Colmeias', icon: '/assets/images/apiary.svg' },
  { id: 'map', title: 'Mapa de colmeias', icon: '/assets/images/map.svg' }
] as const;

type UserMenuSection = (typeof USER_MENU_SECTIONS)[number];

@Component({
  selector: 'app-user-menu',
  standalone: true,
  imports: [
    RouterLink,
    AccountComponent,
    OrderComponent,
    HouseholdComponent,
    BillingComponent,
    ApiaryComponent,
    MapComponent
  ],
  templateUrl: './user-menu.component.html'
})

export class UserMenuComponent {
  readonly menuSections = USER_MENU_SECTIONS;
  activeSection: UserMenuSection = USER_MENU_SECTIONS[0];

  constructor(
    public readonly authService: AuthService,
    private readonly router: Router
  ) {}

  selectSection(section: UserMenuSection): void {
    this.activeSection = section;
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigateByUrl('/landing-page');
  }
}
