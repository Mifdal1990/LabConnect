import { TestBed } from '@angular/core/testing';

import { AgentLivraisonService } from './agent-livraison.service';

describe('AgentLivraisonService', () => {
  let service: AgentLivraisonService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AgentLivraisonService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
