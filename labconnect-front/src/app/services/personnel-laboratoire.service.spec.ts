import { TestBed } from '@angular/core/testing';

import { PersonnelLaboratoireService } from './personnel-laboratoire.service';

describe('PersonnelLaboratoireService', () => {
  let service: PersonnelLaboratoireService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PersonnelLaboratoireService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
