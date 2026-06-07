package com.calculator.exception;

public class InvalidOperatorException extends BusinessException {

    public InvalidOperatorException(String operator) {
        super("INVALID_OPERATOR", "Operador no soportado: " + operator);
    }
}
