package com.calculator.exception;

public class NegativeSquareRootException extends BusinessException {

    public NegativeSquareRootException() {
        super("NEGATIVE_SQUARE_ROOT", "No se puede calcular la raíz cuadrada de un número negativo");
    }
}
