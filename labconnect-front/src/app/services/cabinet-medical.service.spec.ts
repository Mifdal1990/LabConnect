import { TestBed } from '@angular/core/testing';

import { CabinetMedicalService } from './cabinet-medical.service';

describe('CabinetMedicalService', () => {
  let service: CabinetMedicalService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CabinetMedicalService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
