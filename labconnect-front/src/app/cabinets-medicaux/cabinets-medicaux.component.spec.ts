import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CabinetsMedicauxComponent } from './cabinets-medicaux.component';

describe('CabinetsMedicauxComponent', () => {
  let component: CabinetsMedicauxComponent;
  let fixture: ComponentFixture<CabinetsMedicauxComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CabinetsMedicauxComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CabinetsMedicauxComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
