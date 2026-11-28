package com.campus.safety.repository;

import com.campus.safety.model.Emergency;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EmergencyRepository extends JpaRepository<Emergency, Long> {
    List<Emergency> findAllByOrderByCreatedAtDesc();
    List<Emergency> findByReporterIdOrderByCreatedAtDesc(Long reporterId);
}
