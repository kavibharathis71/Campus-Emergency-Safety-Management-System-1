package com.campus.safety.service;

import com.campus.safety.model.Role;
import com.campus.safety.model.SecurityOfficer;
import com.campus.safety.model.User;
import com.campus.safety.repository.SecurityOfficerRepository;
import com.campus.safety.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SecurityOfficerService {

    private final SecurityOfficerRepository officerRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public SecurityOfficerService(
            SecurityOfficerRepository officerRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService) {
        this.officerRepository = officerRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    public List<SecurityOfficer> findAllOfficers() {
        return officerRepository.findAll();
    }

    @Transactional
    public SecurityOfficer createOfficer(
            String fullName,
            String email,
            String phone,
            String badgeNumber,
            String shift,
            String assignedZone,
            String rawPassword,
            User admin) {
        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPhone(phone);
        user.setDepartment("Campus Security Directorate");
        user.setRole(Role.SECURITY_OFFICER);
        user.setPersonType("Security Officer");
        user.setAcademicId(badgeNumber.trim().toUpperCase());
        user.setDesignation("Campus Security Officer");
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        User savedUser = userRepository.save(user);

        SecurityOfficer officer = new SecurityOfficer();
        officer.setUser(savedUser);
        officer.setBadgeNumber(badgeNumber.trim().toUpperCase());
        officer.setShift(shift.trim());
        officer.setAssignedZone(assignedZone.trim());
        officer.setAvailabilityStatus(SecurityOfficer.AvailabilityStatus.AVAILABLE);
        SecurityOfficer savedOfficer = officerRepository.save(officer);

        auditLogService.record(admin.getId(), admin.getFullName(), admin.getRole().name(),
                "OFFICER_CREATED", "SECURITY_OFFICER", officer.getBadgeNumber(),
                "Added officer " + fullName + " to " + assignedZone);

        return savedOfficer;
    }
}
