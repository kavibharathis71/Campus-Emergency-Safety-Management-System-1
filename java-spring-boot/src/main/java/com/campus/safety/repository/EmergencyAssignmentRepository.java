package com.campus.safety.repository;

import com.campus.safety.model.EmergencyAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface EmergencyAssignmentRepository extends JpaRepository<EmergencyAssignment, Long> {
    List<EmergencyAssignment> findByOfficerIdOrderByCreatedAtDesc(Long officerId);
    Optional<EmergencyAssignment> findTopByEmergencyIdOrderByCreatedAtDesc(Long emergencyId);
}
