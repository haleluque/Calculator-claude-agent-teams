import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

import { CalculatorApiService } from '../../services/calculator-api.service';
import { EvaluateRequest } from '../../models/evaluate-request.model';
import { HistoryEntry } from '../../models/history-entry.model';
import { isApiError } from '../../models/api-error.model';

@Component({
  selector: 'app-calculator',
  standalone: true,
  templateUrl: './calculator.component.html',
})
export class CalculatorComponent implements OnInit {
  private readonly api = inject(CalculatorApiService);

  readonly operators: readonly string[] = ['+', '-', '*', '/', '%'];

  readonly operandA = signal<number>(0);
  readonly operandB = signal<number>(0);
  readonly operator = signal<string>('+');

  readonly result = signal<number | null>(null);
  readonly error = signal<string | null>(null);
  readonly loading = signal<boolean>(false);
  readonly history = signal<HistoryEntry[]>([]);

  ngOnInit(): void {
    this.loadHistory();
  }

  toNumber(value: string): number {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  evaluate(): void {
    this.loading.set(true);
    this.error.set(null);

    const request: EvaluateRequest = {
      operandA: this.operandA(),
      operandB: this.operandB(),
      operator: this.operator(),
    };

    this.api.evaluate(request).subscribe({
      next: (response) => {
        this.result.set(response.result);
        this.loading.set(false);
        this.loadHistory();
      },
      error: (err: HttpErrorResponse) => {
        this.result.set(null);
        this.error.set(this.extractMessage(err));
        this.loading.set(false);
      },
    });
  }

  loadHistory(): void {
    this.api.getHistory().subscribe({
      next: (entries) => this.history.set(entries),
      error: (err: HttpErrorResponse) => this.error.set(this.extractMessage(err)),
    });
  }

  private extractMessage(err: HttpErrorResponse): string {
    if (isApiError(err.error)) {
      return err.error.message;
    }
    return 'Error inesperado. Inténtalo de nuevo.';
  }
}
