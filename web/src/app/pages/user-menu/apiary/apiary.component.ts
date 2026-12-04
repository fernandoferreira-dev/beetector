import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

interface HiveViewModel {
  id: number;
  name: string;
  currentStatus: string | null;
  temperatureC: number | null;
  humidityPercent: number | null;
  passagesPerHour: number | null;
}

interface ApiaryViewModel {
  id: number;
  name: string;
  latitude: number | null;
  longitude: number | null;
  expanded: boolean;
  hives: HiveViewModel[];
}

@Component({
  selector: 'app-apiary',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './apiary.component.html'
})
export class ApiaryComponent {
  readonly sampleApiaries: ApiaryViewModel[] = [
    {
      id: 1,
      name: 'L9 HeadQuarters',
      latitude: null,
      longitude: null,
      expanded: true,
      hives: [
        {
          id: 1,
          name: 'Fernando -1',
          currentStatus: null,
          temperatureC: null,
          humidityPercent: null,
          passagesPerHour: null
        }
      ]
    }
  ];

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