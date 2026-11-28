package com.campus.safety.service;

import com.campus.safety.model.Role;
import com.campus.safety.model.SecurityOfficer;
import com.campus.safety.model.User;
import com.campus.safety.repository.SecurityOfficerRepository;
import com.campus.safety.repository.UserRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;

@Service
public class UserService implements UserDetailsService {

    private final UserRepository userRepository;
    private final SecurityOfficerRepository officerRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            SecurityOfficerRepository officerRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.officerRepository = officerRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));

        return new org.springframework.security.core.userdetails.User(
                user.getEmail(),
                user.getPasswordHash(),
                user.isActive(),
                true, true, true,
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
    }

    public User getByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));
    }

    @Transactional
    public User registerUser(
            String fullName,
            String email,
            String rawPassword,
            Role role,
            String personType,
            String phone,
            String department,
            String academicId,
            String yearOfStudy,
            String designation) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("Email is already registered.");
        }

        // Prevent self-registration as ADMIN
        Role safeRole = role == Role.SECURITY_OFFICER ? Role.SECURITY_OFFICER : Role.STUDENT;

        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(safeRole);
        user.setPersonType(safeRole == Role.SECURITY_OFFICER ? "Security Officer" : personType);
        user.setPhone(phone);
        user.setDepartment(department);
        user.setAcademicId(academicId);
        user.setYearOfStudy(yearOfStudy);
        user.setDesignation(designation);

        User saved = userRepository.save(user);

        if (safeRole == Role.SECURITY_OFFICER) {
            SecurityOfficer officer = new SecurityOfficer();
            officer.setUser(saved);
            officer.setBadgeNumber("SEC-" + (100 + saved.getId()));
            officer.setShift("Day Shift (06:00 - 14:00)");
            officer.setAssignedZone("Central Campus");
            officerRepository.save(officer);
        }

        return saved;
    }
}
