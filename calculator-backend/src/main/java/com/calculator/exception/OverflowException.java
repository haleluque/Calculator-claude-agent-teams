package com.calculator.exception;

public class OverflowException extends BusinessException {

    public OverflowException() {
        super("OVERFLOW", "El resultado está fuera del rango representable");
    }
}
