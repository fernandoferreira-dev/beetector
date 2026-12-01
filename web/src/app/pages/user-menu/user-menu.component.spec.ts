import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UserMenuComponent } from './user-menu.component';

describe('UserMenuComponent', () => {
  let fixture: ComponentFixture<UserMenuComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserMenuComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(UserMenuComponent);
    fixture.detectChanges();
  });

  it('updates the main panel title when a sidebar option is selected', () => {
    const ordersButton = fixture.nativeElement.querySelector(
      'button[data-section-id="orders"]'
    ) as HTMLButtonElement;

    ordersButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('section[aria-live="polite"] h1').textContent.trim())
      .toBe('Histórico de Encomendas');
    expect(ordersButton.getAttribute('aria-current')).toBe('page');
  });
});
