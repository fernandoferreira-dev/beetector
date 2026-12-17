import { TestBed } from '@angular/core/testing';
import { ApiaryComponent } from './apiary.component';
import { icons } from '../../../icons';
import { ApiaryService } from '../../../services/apiary.service';
import { EventService } from '../../../services/event.service';
import { InspectionService } from '../../../services/inspections.service';

describe('ApiaryComponent', () => {
  it('selects the battery icon for each percentage range', async () => {
    await TestBed.configureTestingModule({
      imports: [ApiaryComponent],
      providers: [
        { provide: ApiaryService, useValue: {} },
        { provide: EventService, useValue: {} },
        { provide: InspectionService, useValue: {} }
      ]
    }).compileComponents();

    const component = TestBed.createComponent(ApiaryComponent).componentInstance;

    expect(component.getBatteryIcon(null)).toBe(icons.chargeBattery);
    expect(component.getBatteryIcon(80)).toBe(icons.fullBattery);
    expect(component.getBatteryIcon(79)).toBe(icons.highBattery);
    expect(component.getBatteryIcon(45)).toBe(icons.highBattery);
    expect(component.getBatteryIcon(44)).toBe(icons.middleBattery);
    expect(component.getBatteryIcon(15)).toBe(icons.middleBattery);
    expect(component.getBatteryIcon(14)).toBe(icons.lowBattery);
    expect(component.getBatteryIcon(1)).toBe(icons.lowBattery);
    expect(component.getBatteryIcon(0)).toBe(icons.emptyBattery);
  });
});
