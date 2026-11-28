package com.campus.safety.repository;

import com.campus.safety.model.SecurityOfficer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface SecurityOfficerRepository extends JpaRepository<SecurityOfficer, Long> {
    Optional<SecurityOfficer> findByUserId(Long userId);
    boolean existsByBadgeNumber(String badgeNumber);
}
