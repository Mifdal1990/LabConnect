import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PersonnelLaboratoireComponent } from './personnel-laboratoire.component';

describe('PersonnelLaboratoireComponent', () => {
  let component: PersonnelLaboratoireComponent;
  let fixture: ComponentFixture<PersonnelLaboratoireComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PersonnelLaboratoireComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PersonnelLaboratoireComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
