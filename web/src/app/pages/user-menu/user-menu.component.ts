import { Component } from '@angular/core';
import { AccountComponent } from './account/account.component';
import { ApiaryComponent } from './apiary/apiary.component';
import { BillingComponent } from './billing/billing.component';
import { HouseholdComponent } from './household/household.component';
import { MapComponent } from './map/map.component';
import { OrderComponent } from './orderhist/orderhist.component';
import { IconComponent } from '../../icon.component';
import { icons } from '../../icons';
import { ClaimComponent } from './claim/claim.component';

const USER_MENU_SECTIONS = [
  { id: 'account', title: 'A Minha Conta', icon: icons.user },
  { id: 'orders', title: 'Histórico de Encomendas', icon: icons.packageVariant },
  { id: 'addresses', title: 'As Minhas Moradas', icon: icons.home },
  { id: 'billing', title: 'Email p/ Envio de Faturação', icon: icons.emailEdit },
  { id: 'apiaries', title: 'Apiários e Colmeias', icon: icons.bee },
  { id: 'map', title: 'Mapa de colmeias', icon: icons.map },
  { id: 'claim', title: 'Ativação de Códigos', icon: icons.shieldAccount }
] as const;

type UserMenuSection = (typeof USER_MENU_SECTIONS)[number];

@Component({
  selector: 'app-user-menu',
  standalone: true,
  imports: [
    AccountComponent,
    OrderComponent,
    HouseholdComponent,
    BillingComponent,
    ApiaryComponent,
    MapComponent,
    IconComponent,
    ClaimComponent
],
  templateUrl: './user-menu.component.html'
})

export class UserMenuComponent {
  readonly menuSections = USER_MENU_SECTIONS;
  activeSection: UserMenuSection = USER_MENU_SECTIONS[0];

  selectSection(section: UserMenuSection): void {
    this.activeSection = section;
  }
}
