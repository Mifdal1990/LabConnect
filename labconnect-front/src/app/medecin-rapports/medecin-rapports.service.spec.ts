import { TestBed } from '@angular/core/testing';

import { MedecinRapportsService } from './medecin-rapports.service';

describe('MedecinRapportsService', () => {
  let service: MedecinRapportsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MedecinRapportsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
