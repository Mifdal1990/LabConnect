import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AgentLivraisonListeComponent } from './agent-livraison-liste.component';

describe('AgentLivraisonListeComponent', () => {
  let component: AgentLivraisonListeComponent;
  let fixture: ComponentFixture<AgentLivraisonListeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgentLivraisonListeComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AgentLivraisonListeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
