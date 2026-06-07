import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { CalculatorComponent } from './calculator.component';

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

  it('should set the result on a successful evaluate', () => {
    component.operandA.set(2);
    component.operandB.set(3);
    component.operator.set('+');
    component.evaluate();

    const req = httpMock.expectOne('/api/calculator/evaluate');
    expect(req.request.method).toBe('POST');
    req.flush({ result: 5 });

    // evaluate exitoso recarga el historial.
    httpMock.expectOne('/api/calculator/history').flush([]);

    expect(component.result()).toBe(5);
    expect(component.error()).toBeNull();
  });

  it('should show the API error message on a business error', () => {
    component.operandA.set(10);
    component.operandB.set(0);
    component.operator.set('/');
    component.evaluate();

    const req = httpMock.expectOne('/api/calculator/evaluate');
    req.flush(
      { code: 'DIVISION_BY_ZERO', message: 'No se puede dividir por cero' },
      { status: 422, statusText: 'Unprocessable Entity' },
    );

    expect(component.error()).toBe('No se puede dividir por cero');
    expect(component.result()).toBeNull();
  });

  it('should evaluate modulo and show result', () => {
    component.operandA.set(10);
    component.operandB.set(3);
    component.operator.set('%');
    component.evaluate();

    const req = httpMock.expectOne('/api/calculator/evaluate');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      operandA: 10,
      operandB: 3,
      operator: '%',
    });
    req.flush({ result: 1 });

    httpMock.expectOne('/api/calculator/history').flush([]);

    expect(component.result()).toBe(1);
    expect(component.error()).toBeNull();
  });
});
