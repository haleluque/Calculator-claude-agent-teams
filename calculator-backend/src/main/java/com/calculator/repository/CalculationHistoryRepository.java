package com.calculator.repository;

import com.calculator.model.CalculationEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CalculationHistoryRepository extends JpaRepository<CalculationEntry, String> {

    List<CalculationEntry> findAllByOrderByCreatedAtDesc();
}
