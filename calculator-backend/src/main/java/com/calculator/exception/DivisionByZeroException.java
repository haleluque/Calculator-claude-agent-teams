package com.calculator.exception;

public class DivisionByZeroException extends BusinessException {

    public DivisionByZeroException() {
        super("DIVISION_BY_ZERO", "No se puede dividir por cero");
    }
}
