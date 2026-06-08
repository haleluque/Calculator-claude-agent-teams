import {
  Component,
  HostListener,
  OnInit,
  inject,
  signal,
} from '@angular/core';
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

  /** Big number shown to the user; what digits build up. Starts at "0". */
  readonly display = signal<string>('0');
  /** Small line above the display, e.g. "12 +". */
  readonly expression = signal<string>('');
  readonly error = signal<string | null>(null);
  readonly loading = signal<boolean>(false);
  readonly history = signal<HistoryEntry[]>([]);

  /** Left-hand operand captured when a binary operator is pressed. */
  private storedOperand: number | null = null;
  /** Binary operator awaiting its second operand. */
  private pendingOperator: string | null = null;
  /** When true, the next digit replaces the display instead of appending. */
  private overwrite = true;

  ngOnInit(): void {
    this.loadHistory();
  }

  // --- Entry -----------------------------------------------------------------

  inputDigit(d: string): void {
    if (this.loading()) {
      return;
    }
    this.clearTransientError();

    if (this.overwrite) {
      this.display.set(d);
      this.overwrite = false;
      return;
    }

    const current = this.display();
    // Avoid leading-zero build-up like "007".
    this.display.set(current === '0' ? d : current + d);
  }

  inputDecimal(): void {
    if (this.loading()) {
      return;
    }
    this.clearTransientError();

    if (this.overwrite) {
      this.display.set('0.');
      this.overwrite = false;
      return;
    }

    if (!this.display().includes('.')) {
      this.display.set(this.display() + '.');
    }
  }

  // --- Operators -------------------------------------------------------------

  applyBinaryOperator(op: string): void {
    if (this.loading()) {
      return;
    }
    this.clearTransientError();

    const displayValue = this.displayValue();

    // Chaining: a complete binary op is already pending and the user typed a
    // second operand (not in overwrite state). Evaluate it first, then use the
    // result as the new stored operand.
    if (
      !this.overwrite &&
      this.storedOperand !== null &&
      this.pendingOperator !== null
    ) {
      this.chainThenStore(op, displayValue);
      return;
    }

    this.storedOperand = displayValue;
    this.pendingOperator = op;
    this.overwrite = true;
    this.expression.set(`${this.trimNumber(displayValue)} ${this.operatorSymbol(op)}`);
  }

  applyUnaryOperator(op: string): void {
    if (this.loading()) {
      return;
    }
    this.clearTransientError();

    const request: EvaluateRequest = {
      operandA: this.displayValue(),
      operator: op,
    };

    this.runEvaluate(request, (result) => {
      this.display.set(this.formatResult(result));
      this.overwrite = true;
    });
  }

  negate(): void {
    if (this.loading()) {
      return;
    }
    this.clearTransientError();

    const current = this.display();
    if (current === '0' || current === '0.') {
      return;
    }
    this.display.set(current.startsWith('-') ? current.slice(1) : `-${current}`);
  }

  equals(): void {
    if (this.loading()) {
      return;
    }
    if (this.storedOperand === null || this.pendingOperator === null) {
      return;
    }
    this.clearTransientError();

    const request: EvaluateRequest = {
      operandA: this.storedOperand,
      operandB: this.displayValue(),
      operator: this.pendingOperator,
    };

    this.runEvaluate(request, (result) => {
      this.display.set(this.formatResult(result));
      this.storedOperand = result;
      this.pendingOperator = null;
      this.expression.set('');
      this.overwrite = true;
    });
  }

  // --- Edit actions ----------------------------------------------------------

  clearEntry(): void {
    if (this.loading()) {
      return;
    }
    this.clearTransientError();
    this.display.set('0');
    this.overwrite = true;
  }

  clearAll(): void {
    if (this.loading()) {
      return;
    }
    this.display.set('0');
    this.expression.set('');
    this.error.set(null);
    this.storedOperand = null;
    this.pendingOperator = null;
    this.overwrite = true;
  }

  backspace(): void {
    if (this.loading() || this.overwrite) {
      return;
    }
    this.clearTransientError();

    const current = this.display();
    const trimmed = current.length > 1 ? current.slice(0, -1) : '0';
    // A lone "-" left after deleting digits is not a valid number.
    this.display.set(trimmed === '-' ? '0' : trimmed);
    if (this.display() === '0') {
      this.overwrite = true;
    }
  }

  // --- History ---------------------------------------------------------------

  clearHistory(): void {
    if (this.loading()) {
      return;
    }
    this.api.clearHistory().subscribe({
      next: () => this.loadHistory(),
      error: (err: HttpErrorResponse) => this.error.set(this.extractMessage(err)),
    });
  }

  loadHistory(): void {
    this.api.getHistory().subscribe({
      next: (entries) => this.history.set(entries),
      error: (err: HttpErrorResponse) => this.error.set(this.extractMessage(err)),
    });
  }

  // --- Display helpers (template + spec) -------------------------------------

  operatorSymbol(op: string): string {
    switch (op) {
      case '+':
        return '+';
      case '-':
        return '−';
      case '*':
        return '×';
      case '/':
        return '÷';
      case '%':
        return '%';
      case '^':
        return '^';
      default:
        return op;
    }
  }

  formatHistory(entry: HistoryEntry): string {
    const a = this.trimNumber(entry.operandA);
    const b = this.trimNumber(entry.operandB);
    const r = this.trimNumber(entry.result);

    switch (entry.operator) {
      case 'sqrt':
        return `√(${a}) = ${r}`;
      case 'sqr':
        return `(${a})² = ${r}`;
      case 'reciprocal':
        return `1/(${a}) = ${r}`;
      case '^':
        return `${a} ^ ${b} = ${r}`;
      default:
        return `${a} ${this.operatorSymbol(entry.operator)} ${b} = ${r}`;
    }
  }

  // --- Internals -------------------------------------------------------------

  /** Evaluate first the already-pending op, then store its result for `op`. */
  private chainThenStore(op: string, displayValue: number): void {
    const request: EvaluateRequest = {
      operandA: this.storedOperand as number,
      operandB: displayValue,
      operator: this.pendingOperator as string,
    };

    this.runEvaluate(request, (result) => {
      this.display.set(this.formatResult(result));
      this.storedOperand = result;
      this.pendingOperator = op;
      this.overwrite = true;
      this.expression.set(`${this.trimNumber(result)} ${this.operatorSymbol(op)}`);
    });
  }

  /**
   * Shared evaluate pipeline: toggles loading, runs the request, applies the
   * caller's success effect and reloads history; on error sets both `error`
   * and `display` to the API message and resets the pending state.
   */
  private runEvaluate(
    request: EvaluateRequest,
    onSuccess: (result: number) => void,
  ): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.evaluate(request).subscribe({
      next: (response) => {
        onSuccess(response.result);
        this.loading.set(false);
        this.loadHistory();
      },
      error: (err: HttpErrorResponse) => {
        const message = this.extractMessage(err);
        this.error.set(message);
        this.display.set(message);
        this.storedOperand = null;
        this.pendingOperator = null;
        this.expression.set('');
        this.overwrite = true;
        this.loading.set(false);
      },
    });
  }

  /** Numeric value of the current display, guarding against partial input. */
  private displayValue(): number {
    const parsed = Number(this.display());
    return Number.isFinite(parsed) ? parsed : 0;
  }

  /** Clear a stale error message once the user starts interacting again. */
  private clearTransientError(): void {
    if (this.error() !== null) {
      this.error.set(null);
      // An error left the display holding a message; reset it.
      if (Number.isNaN(Number(this.display()))) {
        this.display.set('0');
        this.overwrite = true;
      }
    }
  }

  private formatResult(result: number): string {
    return this.trimNumber(result);
  }

  /**
   * Render a number for display. `String(1.0)` is already "1", so this keeps
   * integers clean while preserving genuine decimals like "1.5".
   */
  private trimNumber(value: number): string {
    return String(value);
  }

  private extractMessage(err: HttpErrorResponse): string {
    if (isApiError(err.error)) {
      return err.error.message;
    }
    return 'Error inesperado. Inténtalo de nuevo.';
  }

  // --- Physical keyboard (nice-to-have) --------------------------------------

  @HostListener('window:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent): void {
    if (this.loading()) {
      return;
    }
    const key = event.key;

    if (key >= '0' && key <= '9') {
      this.inputDigit(key);
      return;
    }

    switch (key) {
      case '.':
      case ',':
        this.inputDecimal();
        break;
      case '+':
      case '-':
      case '*':
      case '/':
      case '%':
        this.applyBinaryOperator(key);
        break;
      case '=':
      case 'Enter':
        event.preventDefault();
        this.equals();
        break;
      case 'Backspace':
        this.backspace();
        break;
      case 'Escape':
        this.clearAll();
        break;
      default:
        break;
    }
  }
}
