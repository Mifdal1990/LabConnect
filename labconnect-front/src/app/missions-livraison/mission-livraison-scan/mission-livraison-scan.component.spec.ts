import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MissionLivraisonScanComponent } from './mission-livraison-scan.component';

describe('MissionLivraisonScanComponent', () => {
  let component: MissionLivraisonScanComponent;
  let fixture: ComponentFixture<MissionLivraisonScanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MissionLivraisonScanComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MissionLivraisonScanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
