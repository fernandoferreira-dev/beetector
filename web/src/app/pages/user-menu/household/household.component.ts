import { Component } from '@angular/core';
import { IconComponent } from '../../../icon.component';
import { icons } from '../../../icons';

@Component({
  selector: 'app-household',
  standalone: true,
  imports: [IconComponent],
  templateUrl: './household.component.html'
})
export class HouseholdComponent {
  readonly icons = icons;
}