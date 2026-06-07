package com.calculator.service;

import com.calculator.dto.EvaluateRequest;
import com.calculator.dto.EvaluateResponse;
import com.calculator.dto.HistoryEntryResponse;
import com.calculator.exception.DivisionByZeroException;
import com.calculator.exception.InvalidOperatorException;
import com.calculator.exception.NegativeSquareRootException;
import com.calculator.exception.OverflowException;
import com.calculator.model.CalculationEntry;
import com.calculator.repository.CalculationHistoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CalculatorService {

    private final CalculationHistoryRepository repository;

    public CalculatorService(CalculationHistoryRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public EvaluateResponse evaluate(EvaluateRequest request) {
        double result = compute(request.operandA(), request.operandB(), request.operator());

        // Operaciones unarias no tienen operandB; se persiste 0.0 como centinela
        // (la columna es un double primitivo no nulo; el frontend no lo muestra).
        double persistedB = request.operandB() != null ? request.operandB() : 0.0;

        // Opción A: persistir en historial solo tras un cálculo exitoso.
        repository.save(new CalculationEntry(
                request.operandA(),
                persistedB,
                request.operator(),
                result
        ));

        return new EvaluateResponse(result);
    }

    @Transactional(readOnly = true)
    public List<HistoryEntryResponse> getHistory() {
        return repository.findAllByOrderByCreatedAtDesc().stream()
                .map(entry -> new HistoryEntryResponse(
                        entry.getId(),
                        entry.getOperandA(),
                        entry.getOperandB(),
                        entry.getOperator(),
                        entry.getResult(),
                        entry.getCreatedAt()
                ))
                .toList();
    }

    private double compute(double operandA, Double operandB, String operator) {
        double result = switch (operator) {
            case "sqrt" -> {
                if (operandA < 0) {
                    throw new NegativeSquareRootException();
                }
                yield Math.sqrt(operandA);
            }
            case "sqr" -> operandA * operandA;
            case "reciprocal" -> {
                if (operandA == 0.0) {
                    throw new DivisionByZeroException();
                }
                yield 1.0 / operandA;
            }
            case "+", "-", "*", "/", "%", "^" -> {
                if (operandB == null) {
                    throw new InvalidOperatorException(operator);
                }
                double b = operandB;
                yield switch (operator) {
                    case "+" -> operandA + b;
                    case "-" -> operandA - b;
                    case "*" -> operandA * b;
                    case "/" -> {
                        if (b == 0.0) {
                            throw new DivisionByZeroException();
                        }
                        yield operandA / b;
                    }
                    case "%" -> {
                        if (b == 0.0) {
                            throw new DivisionByZeroException();
                        }
                        yield operandA % b;
                    }
                    case "^" -> Math.pow(operandA, b);
                    default -> throw new InvalidOperatorException(operator);
                };
            }
            default -> throw new InvalidOperatorException(operator);
        };

        if (!Double.isFinite(result)) {
            throw new OverflowException();
        }
        return result;
    }

    @Transactional
    public void clearHistory() {
        repository.deleteAll();
    }
}
