import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MedecinListeComponent } from './medecin-liste.component';

describe('MedecinListeComponent', () => {
  let component: MedecinListeComponent;
  let fixture: ComponentFixture<MedecinListeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MedecinListeComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MedecinListeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
