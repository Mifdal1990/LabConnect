import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RapportsAnalyseComponent } from './rapports-analyse.component';

describe('RapportsAnalyseComponent', () => {
  let component: RapportsAnalyseComponent;
  let fixture: ComponentFixture<RapportsAnalyseComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RapportsAnalyseComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RapportsAnalyseComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
