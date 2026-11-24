import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MedecinRapportsComponent } from './medecin-rapports.component';

describe('MedecinRapportsComponent', () => {
  let component: MedecinRapportsComponent;
  let fixture: ComponentFixture<MedecinRapportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MedecinRapportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MedecinRapportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
