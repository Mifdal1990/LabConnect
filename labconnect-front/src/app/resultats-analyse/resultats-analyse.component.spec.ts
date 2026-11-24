import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResultatsAnalyseComponent } from './resultats-analyse.component';

describe('ResultatsAnalyseComponent', () => {
  let component: ResultatsAnalyseComponent;
  let fixture: ComponentFixture<ResultatsAnalyseComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResultatsAnalyseComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ResultatsAnalyseComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
