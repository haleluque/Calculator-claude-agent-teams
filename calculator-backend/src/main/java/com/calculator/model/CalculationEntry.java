package com.calculator.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "calculation_entry")
public class CalculationEntry {

    @Id
    @Column(nullable = false, updatable = false)
    private String id;

    @Column(nullable = false)
    private double operandA;

    @Column(nullable = false)
    private double operandB;

    @Column(nullable = false)
    private String operator;

    @Column(nullable = false)
    private double result;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected CalculationEntry() {
        // Requerido por JPA
    }

    public CalculationEntry(double operandA, double operandB, String operator, double result) {
        this.id = UUID.randomUUID().toString();
        this.operandA = operandA;
        this.operandB = operandB;
        this.operator = operator;
        this.result = result;
        this.createdAt = Instant.now();
    }

    public String getId() {
        return id;
    }

    public double getOperandA() {
        return operandA;
    }

    public double getOperandB() {
        return operandB;
    }

    public String getOperator() {
        return operator;
    }

    public double getResult() {
        return result;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
