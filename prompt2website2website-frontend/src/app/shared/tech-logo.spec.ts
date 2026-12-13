import { TestBed } from '@angular/core/testing';
import { TechLogoComponent } from './tech-logo';

describe('TechLogoComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TechLogoComponent],
    }).compileComponents();
  });

  it('renders a local vector mark for a supported technology', () => {
    const fixture = TestBed.createComponent(TechLogoComponent);
    fixture.componentInstance.technology = 'React';
    fixture.detectChanges();

    expect(fixture.nativeElement.getAttribute('data-tech')).toBe('React');
    expect(fixture.nativeElement.querySelector('svg ellipse')).not.toBeNull();
    expect(fixture.nativeElement.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders a readable monogram fallback for an unknown technology', () => {
    const fixture = TestBed.createComponent(TechLogoComponent);
    fixture.componentInstance.technology = 'Unknown System';
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('svg text')?.textContent).toBe('US');
  });
});
