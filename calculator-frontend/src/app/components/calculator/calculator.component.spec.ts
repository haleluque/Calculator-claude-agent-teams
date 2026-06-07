import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { CalculatorComponent } from './calculator.component';
import { HistoryEntry } from '../../models/history-entry.model';

describe('CalculatorComponent', () => {
  let fixture: ComponentFixture<CalculatorComponent>;
  let component: CalculatorComponent;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CalculatorComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(CalculatorComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    // ngOnInit dispara la carga inicial del historial.
    httpMock.expectOne('/api/calculator/history').flush([]);
  });

  afterEach(() => httpMock.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start with display "0" and empty expression', () => {
    expect(component.display()).toBe('0');
    expect(component.expression()).toBe('');
  });

  it('should build the display from digit input', () => {
    component.inputDigit('1');
    component.inputDigit('2');
    expect(component.display()).toBe('12');
  });

  it('should not accumulate leading zeros', () => {
    component.inputDigit('0');
    component.inputDigit('5');
    expect(component.display()).toBe('5');
  });

  it('should block a second decimal point', () => {
    component.inputDigit('1');
    component.inputDecimal();
    component.inputDecimal();
    component.inputDigit('5');
    expect(component.display()).toBe('1.5');
  });

  it('should evaluate "12 + 3 =" and show the result', () => {
    component.inputDigit('1');
    component.inputDigit('2');
    component.applyBinaryOperator('+');
    expect(component.expression()).toBe('12 +');

    component.inputDigit('3');
    component.equals();

    const req = httpMock.expectOne('/api/calculator/evaluate');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      operandA: 12,
      operandB: 3,
      operator: '+',
    });
    req.flush({ result: 15 });

    // evaluate exitoso recarga el historial.
    httpMock.expectOne('/api/calculator/history').flush([]);

    expect(component.display()).toBe('15');
    expect(component.expression()).toBe('');
    expect(component.error()).toBeNull();
  });

  it('should keep the result as the operand for chaining', () => {
    component.inputDigit('2');
    component.applyBinaryOperator('+');
    component.inputDigit('3');
    component.equals();

    httpMock.expectOne('/api/calculator/evaluate').flush({ result: 5 });
    httpMock.expectOne('/api/calculator/history').flush([]);
    expect(component.display()).toBe('5');

    // 5 (carried) + 1 = 6
    component.applyBinaryOperator('+');
    component.inputDigit('1');
    component.equals();

    const req = httpMock.expectOne('/api/calculator/evaluate');
    expect(req.request.body).toEqual({ operandA: 5, operandB: 1, operator: '+' });
    req.flush({ result: 6 });
    httpMock.expectOne('/api/calculator/history').flush([]);

    expect(component.display()).toBe('6');
  });

  it('should chain when a second operator is pressed mid-expression', () => {
    // 2 + 3 (no equals) then × should evaluate 2 + 3 first.
    component.inputDigit('2');
    component.applyBinaryOperator('+');
    component.inputDigit('3');
    component.applyBinaryOperator('*');

    const req = httpMock.expectOne('/api/calculator/evaluate');
    expect(req.request.body).toEqual({ operandA: 2, operandB: 3, operator: '+' });
    req.flush({ result: 5 });
    httpMock.expectOne('/api/calculator/history').flush([]);

    expect(component.display()).toBe('5');
    expect(component.expression()).toBe('5 ×');
  });

  it('should send a unary operator with no operandB key', () => {
    component.inputDigit('9');
    component.applyUnaryOperator('sqrt');

    const req = httpMock.expectOne('/api/calculator/evaluate');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ operandA: 9, operator: 'sqrt' });
    req.flush({ result: 3 });

    httpMock.expectOne('/api/calculator/history').flush([]);

    expect(component.display()).toBe('3');
    expect(component.error()).toBeNull();
  });

  it('should negate the display locally without a backend call', () => {
    component.inputDigit('5');
    component.negate();
    expect(component.display()).toBe('-5');
    component.negate();
    expect(component.display()).toBe('5');
    httpMock.expectNone('/api/calculator/evaluate');
  });

  it('should show the API error message and reset pending state on a business error', () => {
    component.inputDigit('1');
    component.inputDigit('0');
    component.applyBinaryOperator('/');
    component.inputDigit('0');
    component.equals();

    const req = httpMock.expectOne('/api/calculator/evaluate');
    req.flush(
      { code: 'DIVISION_BY_ZERO', message: 'No se puede dividir por cero' },
      { status: 422, statusText: 'Unprocessable Entity' },
    );

    expect(component.error()).toBe('No se puede dividir por cero');
    expect(component.display()).toBe('No se puede dividir por cero');
    expect(component.loading()).toBeFalse();

    // Pending state was reset: a fresh digit starts a new display.
    component.inputDigit('7');
    expect(component.display()).toBe('7');
    expect(component.error()).toBeNull();
  });

  it('should reset everything on clearAll but keep stored operand on clearEntry', () => {
    component.inputDigit('8');
    component.applyBinaryOperator('+');
    component.inputDigit('2');

    component.clearEntry();
    expect(component.display()).toBe('0');

    // El operador pendiente sigue vivo: 8 + 5 = 13.
    component.inputDigit('5');
    component.equals();
    const ce = httpMock.expectOne('/api/calculator/evaluate');
    expect(ce.request.body).toEqual({ operandA: 8, operandB: 5, operator: '+' });
    ce.flush({ result: 13 });
    httpMock.expectOne('/api/calculator/history').flush([]);
    expect(component.display()).toBe('13');

    component.clearAll();
    expect(component.display()).toBe('0');
    expect(component.expression()).toBe('');
    // equals tras clearAll no debe disparar petición (sin operador pendiente).
    component.equals();
    httpMock.expectNone('/api/calculator/evaluate');
  });

  it('should drop the last digit on backspace', () => {
    component.inputDigit('1');
    component.inputDigit('2');
    component.inputDigit('3');
    component.backspace();
    expect(component.display()).toBe('12');
  });

  it('should reload history via DELETE when clearHistory is called', () => {
    component.clearHistory();

    const del = httpMock.expectOne('/api/calculator/history');
    expect(del.request.method).toBe('DELETE');
    del.flush(null);

    const reload = httpMock.expectOne('/api/calculator/history');
    expect(reload.request.method).toBe('GET');
    reload.flush([]);

    expect(component.history()).toEqual([]);
  });

  it('should format binary and unary history entries', () => {
    const binary: HistoryEntry = {
      id: '1',
      operandA: 10,
      operandB: 3,
      operator: '%',
      result: 1,
      createdAt: '2026-06-07T00:00:00Z',
    };
    const power: HistoryEntry = {
      id: '2',
      operandA: 2,
      operandB: 3,
      operator: '^',
      result: 8,
      createdAt: '2026-06-07T00:00:00Z',
    };
    const sqrt: HistoryEntry = {
      id: '3',
      operandA: 9,
      operandB: 0,
      operator: 'sqrt',
      result: 3,
      createdAt: '2026-06-07T00:00:00Z',
    };
    const sqr: HistoryEntry = {
      id: '4',
      operandA: 4,
      operandB: 0,
      operator: 'sqr',
      result: 16,
      createdAt: '2026-06-07T00:00:00Z',
    };
    const reciprocal: HistoryEntry = {
      id: '5',
      operandA: 4,
      operandB: 0,
      operator: 'reciprocal',
      result: 0.25,
      createdAt: '2026-06-07T00:00:00Z',
    };

    expect(component.formatHistory(binary)).toBe('10 % 3 = 1');
    expect(component.formatHistory(power)).toBe('2 ^ 3 = 8');
    // Las filas unarias nunca muestran operandB (centinela 0).
    expect(component.formatHistory(sqrt)).toBe('√(9) = 3');
    expect(component.formatHistory(sqr)).toBe('(4)² = 16');
    expect(component.formatHistory(reciprocal)).toBe('1/(4) = 0.25');
  });

  it('should map operator symbols', () => {
    expect(component.operatorSymbol('+')).toBe('+');
    expect(component.operatorSymbol('-')).toBe('−');
    expect(component.operatorSymbol('*')).toBe('×');
    expect(component.operatorSymbol('/')).toBe('÷');
    expect(component.operatorSymbol('%')).toBe('%');
    expect(component.operatorSymbol('^')).toBe('^');
  });
});
