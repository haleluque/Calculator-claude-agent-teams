package com.calculator.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record EvaluateRequest(
        @NotNull(message = "operandA must not be null") Double operandA,
        Double operandB,
        @NotBlank(message = "operator must not be blank") String operator
) {
}
