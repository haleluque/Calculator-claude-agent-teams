package com.calculator.service;

import com.calculator.dto.EvaluateRequest;
import com.calculator.dto.EvaluateResponse;
import com.calculator.exception.DivisionByZeroException;
import com.calculator.model.CalculationEntry;
import com.calculator.repository.CalculationHistoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CalculatorServiceTest {

    @Mock
    private CalculationHistoryRepository repository;

    private CalculatorService service;

    @BeforeEach
    void setUp() {
        service = new CalculatorService(repository);
    }

    @Test
    void evaluate_modulo_returnsRemainder() {
        when(repository.save(any(CalculationEntry.class))).thenAnswer(invocation -> invocation.getArgument(0));

        EvaluateRequest request = new EvaluateRequest(10.0, 3.0, "%");

        EvaluateResponse response = service.evaluate(request);

        assertEquals(1.0, response.result());

        ArgumentCaptor<CalculationEntry> captor = ArgumentCaptor.forClass(CalculationEntry.class);
        verify(repository).save(captor.capture());
        CalculationEntry saved = captor.getValue();
        assertEquals(10.0, saved.getOperandA());
        assertEquals(3.0, saved.getOperandB());
        assertEquals("%", saved.getOperator());
        assertEquals(1.0, saved.getResult());
    }

    @Test
    void evaluate_moduloByZero_throwsDivisionByZeroException() {
        EvaluateRequest request = new EvaluateRequest(10.0, 0.0, "%");

        assertThrows(DivisionByZeroException.class, () -> service.evaluate(request));

        verify(repository, never()).save(any(CalculationEntry.class));
    }
}
