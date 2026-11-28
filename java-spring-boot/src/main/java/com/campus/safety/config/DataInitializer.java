package com.campus.safety.config;

import com.campus.safety.model.*;
import com.campus.safety.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Seeds 10 students, 5 staff, 5 security officers, 15 emergencies, and campus announcements.
 * Reads initial admin password from environment variable `CAMPUS_ADMIN_PASSWORD`.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    @Value("${campus.admin.initial-password:}")
    private String initialAdminPassword;

    private final UserRepository userRepository;
    private final SecurityOfficerRepository officerRepository;
    private final EmergencyRepository emergencyRepository;
    private final AnnouncementRepository announcementRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserRepository userRepository,
            SecurityOfficerRepository officerRepository,
            EmergencyRepository emergencyRepository,
            AnnouncementRepository announcementRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.officerRepository = officerRepository;
        this.emergencyRepository = emergencyRepository;
        this.announcementRepository = announcementRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }
        if (initialAdminPassword == null || initialAdminPassword.trim().length() < 6) {
            logger.warn("CAMPUS_ADMIN_PASSWORD is not set; skipping automatic password seeding. Set CAMPUS_ADMIN_PASSWORD in environment before starting.");
            return;
        }

        String encoded = passwordEncoder.encode(initialAdminPassword.trim());

        User admin = saveUser("Dr. Rajeshwari Menon", "admin@campus.edu", encoded, Role.ADMIN,
                "Administrator", "9842000100", "Campus Safety", "ADM-001", "", "Chief Safety Officer");

        List<User> students = new ArrayList<>();
        String[][] studentRows = {
            {"Aarav Sharma", "aarav.sharma@campus.edu", "9842100001", "Information Technology", "BTIT2401", "2nd Year"},
            {"Diya Nair", "diya.nair@campus.edu", "9842100002", "Computer Science", "BTCS2402", "2nd Year"},
            {"Rohan Verma", "rohan.verma@campus.edu", "9842100003", "Mechanical Engineering", "BTME2305", "3rd Year"},
            {"Ananya Iyer", "ananya.iyer@campus.edu", "9842100004", "Electronics & Comm", "BTEC2408", "2nd Year"},
            {"Karthik Subramanian", "karthik.s@campus.edu", "9842100005", "Information Technology", "BTIT2411", "2nd Year"},
            {"Sneha Kulkarni", "sneha.k@campus.edu", "9842100006", "Civil Engineering", "BTCE2204", "4th Year"},
            {"Vikash Patel", "vikash.patel@campus.edu", "9842100007", "Electrical Engineering", "BTEE2312", "3rd Year"},
            {"Meenakshi Sundaram", "meenakshi.s@campus.edu", "9842100008", "Biotechnology", "BTBT2415", "2nd Year"},
            {"Aditya Deshmukh", "aditya.d@campus.edu", "9842100009", "Computer Science", "BTCS2319", "3rd Year"},
            {"Pooja Reddy", "pooja.reddy@campus.edu", "9842100010", "Information Technology", "BTIT2503", "1st Year"}
        };
        for (String[] s : studentRows) {
            students.add(saveUser(s[0], s[1], encoded, Role.STUDENT, "Student", s[2], s[3], s[4], s[5], "Student"));
        }

        String[][] staffRows = {
            {"Prof. Arvind Krishnan", "arvind.krishnan@campus.edu", "9842200001", "Chemistry Labs", "STF-101", "Senior Lab Instructor"},
            {"Lakshmi Narayanan", "lakshmi.n@campus.edu", "9842200002", "Central Library", "STF-102", "Head Librarian"},
            {"Suresh Babu", "suresh.babu@campus.edu", "9842200003", "Estate & Maintenance", "STF-103", "Electrical Supervisor"},
            {"Dr. Priya Venkatesh", "priya.v@campus.edu", "9842200004", "Health Center", "STF-104", "Medical Officer"},
            {"Harishankar Rao", "harishankar.r@campus.edu", "9842200005", "Hostel Admin", "STF-105", "Senior Warden"}
        };
        for (String[] st : staffRows) {
            saveUser(st[0], st[1], encoded, Role.STUDENT, "Staff", st[2], st[3], st[4], "", st[5]);
        }

        String[][] officerRows = {
            {"Vikram Rathore", "officer.vikram@campus.edu", "9842300001", "SEC-101", "Day Shift", "North Academic Wing"},
            {"Meera Krishnan", "officer.meera@campus.edu", "9842300002", "SEC-102", "Day Shift", "Central Quad"},
            {"Senthil Kumar", "officer.senthil@campus.edu", "9842300003", "SEC-103", "Evening Shift", "Hostel Zone"},
            {"Rameshwar Singh", "officer.rameshwar@campus.edu", "9842300004", "SEC-104", "Night Shift", "Main Gate"},
            {"Kavitha Rajendran", "officer.kavitha@campus.edu", "9842300005", "SEC-105", "Evening Shift", "Engineering Labs"}
        };
        for (String[] off : officerRows) {
            User u = saveUser(off[0], off[1], encoded, Role.SECURITY_OFFICER, "Security Officer",
                    off[2], "Campus Security Directorate", off[3], "", "Security Officer");
            SecurityOfficer so = new SecurityOfficer();
            so.setUser(u);
            so.setBadgeNumber(off[3]);
            so.setShift(off[4]);
            so.setAssignedZone(off[5]);
            so.setAvailabilityStatus(SecurityOfficer.AvailabilityStatus.AVAILABLE);
            officerRepository.save(so);
        }

        String[] categories = {
            "Fire Accident", "Medical Emergency", "Electrical Problem", "Security Threat", "Laboratory Accident",
            "Theft", "Infrastructure Damage", "Harassment", "Medical Emergency", "Electrical Problem",
            "Fire Accident", "Infrastructure Damage", "Other", "Theft", "Medical Emergency"
        };
        Severity[] severities = {
            Severity.CRITICAL, Severity.HIGH, Severity.HIGH, Severity.CRITICAL, Severity.HIGH,
            Severity.MEDIUM, Severity.CRITICAL, Severity.HIGH, Severity.MEDIUM, Severity.MEDIUM,
            Severity.CRITICAL, Severity.HIGH, Severity.MEDIUM, Severity.LOW, Severity.CRITICAL
        };
        EmergencyStatus[] statuses = {
            EmergencyStatus.IN_PROGRESS, EmergencyStatus.ASSIGNED, EmergencyStatus.PENDING, EmergencyStatus.ACKNOWLEDGED, EmergencyStatus.RESOLVED,
            EmergencyStatus.IN_PROGRESS, EmergencyStatus.RESOLVED, EmergencyStatus.ASSIGNED, EmergencyStatus.RESOLVED, EmergencyStatus.RESOLVED,
            EmergencyStatus.RESOLVED, EmergencyStatus.RESOLVED, EmergencyStatus.RESOLVED, EmergencyStatus.PENDING, EmergencyStatus.RESOLVED
        };

        for (int i = 0; i < 15; i++) {
            User reporter = students.get(i % students.size());
            Emergency em = new Emergency();
            em.setEmergencyCode(String.format("EMG-2026-%04d", i + 1));
            em.setCategory(categories[i]);
            em.setTitle(categories[i] + " Incident #" + (i + 1));
            em.setDescription("Detailed safety report logged for " + categories[i] + " on campus.");
            em.setCampusLocation("Central Academic Zone");
            em.setBuildingName("Block " + (char) ('A' + (i % 5)));
            em.setFloorNumber((i % 3 + 1) + " Floor");
            em.setReporter(reporter);
            em.setReporterName(reporter.getFullName());
            em.setReporterIdCode(reporter.getAcademicId());
            em.setReporterContact(reporter.getPhone());
            em.setSeverity(severities[i]);
            em.setStatus(statuses[i]);
            if (statuses[i] == EmergencyStatus.RESOLVED) {
                em.setResolvedAt(LocalDateTime.now());
            }
            emergencyRepository.save(em);
        }

        Announcement ann = new Announcement();
        ann.setTitle("Mandatory Chemical Lab Fire Drill");
        ann.setContent("All lab classes in Science Block A and B will conduct an evacuation drill this Friday at 11:00 AM.");
        ann.setAnnouncementType("Safety Instruction");
        ann.setPriority("Important");
        ann.setAuthor(admin);
        ann.setAuthorName(admin.getFullName());
        announcementRepository.save(ann);

        logger.info("Seeded sample data: 10 students, 5 staff, 5 officers, 15 emergencies.");
    }

    private User saveUser(String name, String email, String hash, Role role, String type,
                          String phone, String dept, String academicId, String year, String desig) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setPasswordHash(hash);
        u.setRole(role);
        u.setPersonType(type);
        u.setPhone(phone);
        u.setDepartment(dept);
        u.setAcademicId(academicId);
        u.setYearOfStudy(year);
        u.setDesignation(desig);
        return userRepository.save(u);
    }
}
