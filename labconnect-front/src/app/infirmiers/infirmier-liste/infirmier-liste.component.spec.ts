import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InfirmierListeComponent } from './infirmier-liste.component';

describe('InfirmierListeComponent', () => {
  let component: InfirmierListeComponent;
  let fixture: ComponentFixture<InfirmierListeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InfirmierListeComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InfirmierListeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
