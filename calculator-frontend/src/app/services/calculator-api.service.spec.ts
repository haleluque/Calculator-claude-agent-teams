import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { CalculatorApiService } from './calculator-api.service';
import { EvaluateRequest } from '../models/evaluate-request.model';
import { EvaluateResponse } from '../models/evaluate-response.model';
import { HistoryEntry } from '../models/history-entry.model';

describe('CalculatorApiService', () => {
  let service: CalculatorApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CalculatorApiService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(CalculatorApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should POST an evaluate request', () => {
    const request: EvaluateRequest = { operandA: 10, operandB: 2, operator: '/' };
    const mockResponse: EvaluateResponse = { result: 5 };

    service.evaluate(request).subscribe((res) => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpMock.expectOne('/api/calculator/evaluate');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush(mockResponse);
  });

  it('should GET the history', () => {
    const mockHistory: HistoryEntry[] = [
      {
        id: 'id-1',
        operandA: 10,
        operandB: 2,
        operator: '/',
        result: 5,
        createdAt: '2026-06-05T12:00:00Z',
      },
    ];

    service.getHistory().subscribe((entries) => {
      expect(entries).toEqual(mockHistory);
    });

    const req = httpMock.expectOne('/api/calculator/history');
    expect(req.request.method).toBe('GET');
    req.flush(mockHistory);
  });

  it('should DELETE the history', () => {
    service.clearHistory().subscribe((res) => {
      expect(res).toBeNull();
    });

    const req = httpMock.expectOne('/api/calculator/history');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
  });
});
