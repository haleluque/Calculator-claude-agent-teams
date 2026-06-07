package com.calculator.dto;

import java.time.Instant;

public record HistoryEntryResponse(
        String id,
        double operandA,
        double operandB,
        String operator,
        double result,
        Instant createdAt
) {
}
