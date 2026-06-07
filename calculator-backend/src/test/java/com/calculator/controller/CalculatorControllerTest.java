package com.calculator.controller;

import com.calculator.dto.EvaluateResponse;
import com.calculator.dto.HistoryEntryResponse;
import com.calculator.exception.DivisionByZeroException;
import com.calculator.service.CalculatorService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CalculatorController.class)
class CalculatorControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CalculatorService service;

    @Test
    void evaluate_returnsResult() throws Exception {
        when(service.evaluate(any())).thenReturn(new EvaluateResponse(5.0));

        mockMvc.perform(post("/api/calculator/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operandA":10,"operandB":2,"operator":"/"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result").value(5.0));
    }

    @Test
    void evaluate_invalidPayload_returns400() throws Exception {
        mockMvc.perform(post("/api/calculator/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operandA":10,"operandB":2}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    void evaluate_divisionByZero_returns422() throws Exception {
        when(service.evaluate(any())).thenThrow(new DivisionByZeroException());

        mockMvc.perform(post("/api/calculator/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operandA":10,"operandB":0,"operator":"/"}
                                """))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("DIVISION_BY_ZERO"))
                .andExpect(jsonPath("$.message").value("No se puede dividir por cero"));
    }

    @Test
    void evaluate_modulo_returns200() throws Exception {
        when(service.evaluate(any())).thenReturn(new EvaluateResponse(1.0));

        mockMvc.perform(post("/api/calculator/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operandA":10,"operandB":3,"operator":"%"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result").value(1.0));
    }

    @Test
    void history_returnsList() throws Exception {
        when(service.getHistory()).thenReturn(List.of(
                new HistoryEntryResponse("id-1", 10.0, 2.0, "/", 5.0, Instant.parse("2026-06-05T12:00:00Z"))
        ));

        mockMvc.perform(get("/api/calculator/history"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("id-1"))
                .andExpect(jsonPath("$[0].result").value(5.0));
    }

    @Test
    void history_empty_returnsEmptyList() throws Exception {
        when(service.getHistory()).thenReturn(List.of());

        mockMvc.perform(get("/api/calculator/history"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void evaluate_power_returns200() throws Exception {
        when(service.evaluate(any())).thenReturn(new EvaluateResponse(1024.0));

        mockMvc.perform(post("/api/calculator/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operandA":2,"operandB":10,"operator":"^"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result").value(1024.0));
    }

    @Test
    void evaluate_unaryWithoutOperandB_returns200() throws Exception {
        when(service.evaluate(any())).thenReturn(new EvaluateResponse(3.0));

        mockMvc.perform(post("/api/calculator/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"operandA":9,"operator":"sqrt"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result").value(3.0));
    }

    @Test
    void clearHistory_returns204() throws Exception {
        mockMvc.perform(delete("/api/calculator/history"))
                .andExpect(status().isNoContent());

        verify(service).clearHistory();
    }
}
