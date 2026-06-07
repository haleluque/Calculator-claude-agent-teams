package com.calculator.controller;

import com.calculator.dto.EvaluateRequest;
import com.calculator.dto.EvaluateResponse;
import com.calculator.dto.HistoryEntryResponse;
import com.calculator.service.CalculatorService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/calculator")
public class CalculatorController {
    private final CalculatorService service;

    public CalculatorController(CalculatorService service) {
        this.service = service;
    }

    /** Evalúa la operación (+, -, *, /, %) y persiste en historial si tiene éxito. */
    @PostMapping("/evaluate")
    public EvaluateResponse evaluate(@Valid @RequestBody EvaluateRequest request) {
        return service.evaluate(request);
    }

    /** Devuelve el historial de cálculos, más reciente primero. */
    @GetMapping("/history")
    public List<HistoryEntryResponse> history() {
        return service.getHistory();
    }

    /** Borra todo el historial de cálculos. */
    @DeleteMapping("/history")
    public ResponseEntity<Void> clearHistory() {
        service.clearHistory();
        return ResponseEntity.noContent().build();
    }
}
