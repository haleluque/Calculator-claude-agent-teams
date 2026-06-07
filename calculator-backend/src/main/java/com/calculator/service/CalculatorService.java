package com.calculator.service;

import com.calculator.dto.EvaluateRequest;
import com.calculator.dto.EvaluateResponse;
import com.calculator.dto.HistoryEntryResponse;
import com.calculator.exception.DivisionByZeroException;
import com.calculator.exception.InvalidOperatorException;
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

        // Opción A: persistir en historial solo tras un cálculo exitoso.
        repository.save(new CalculationEntry(
                request.operandA(),
                request.operandB(),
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

    private double compute(double operandA, double operandB, String operator) {
        double result = switch (operator) {
            case "+" -> operandA + operandB;
            case "-" -> operandA - operandB;
            case "*" -> operandA * operandB;
            case "/" -> {
                if (operandB == 0.0) {
                    throw new DivisionByZeroException();
                }
                yield operandA / operandB;
            }
            case "%" -> {
                if (operandB == 0.0) {
                    throw new DivisionByZeroException();
                }
                yield operandA % operandB;
            }
            default -> throw new InvalidOperatorException(operator);
        };

        if (!Double.isFinite(result)) {
            throw new OverflowException();
        }
        return result;
    }
}
