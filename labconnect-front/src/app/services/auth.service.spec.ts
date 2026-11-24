import { TestBed } from '@angular/core/testing';
import { ok } from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthService);
  });

  it('should be created', () => {
    ok(service);
  });
});
