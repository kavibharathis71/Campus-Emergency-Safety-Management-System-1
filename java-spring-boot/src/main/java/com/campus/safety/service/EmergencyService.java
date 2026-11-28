package com.campus.safety.service;

import com.campus.safety.exception.EmergencyNotFoundException;
import com.campus.safety.exception.InvalidEmergencyException;
import com.campus.safety.interfacepackage.SafetyAction;
import com.campus.safety.model.*;
import com.campus.safety.repository.*;
import com.campus.safety.thread.EmergencyNotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.Year;
import java.util.*;

/**
 * Demonstrates Core Java Concepts:
 * 1. Looping Constructs (for, while, do-while)
 * 4. Polymorphism (method overloading searchEmergencies + runtime Person & SafetyAction references)
 * 9. I/O & String Handling (StringBuilder CSV export, trim(), case-insensitive search)
 * 10. Collections (ArrayList, HashMap, HashSet)
 * 11. Logging (SLF4J)
 * 12. Spring ApplicationEventPublisher
 */
@Service
public class EmergencyService implements SafetyAction {

    private static final Logger logger = LoggerFactory.getLogger(EmergencyService.class);

    private final EmergencyRepository emergencyRepository;
    private final EmergencyAssignmentRepository assignmentRepository;
    private final SecurityOfficerRepository officerRepository;
    private final ResponseNoteRepository noteRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final EmergencyNotificationService notificationService;
    private final AuditLogService auditLogService;

    public EmergencyService(
            EmergencyRepository emergencyRepository,
            EmergencyAssignmentRepository assignmentRepository,
            SecurityOfficerRepository officerRepository,
            ResponseNoteRepository noteRepository,
            ApplicationEventPublisher eventPublisher,
            EmergencyNotificationService notificationService,
            AuditLogService auditLogService) {
        this.emergencyRepository = emergencyRepository;
        this.assignmentRepository = assignmentRepository;
        this.officerRepository = officerRepository;
        this.noteRepository = noteRepository;
        this.eventPublisher = eventPublisher;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
    }

    public List<Emergency> findAll() {
        return new ArrayList<>(emergencyRepository.findAllByOrderByCreatedAtDesc());
    }

    public List<Emergency> findByReporter(Long userId) {
        return new ArrayList<>(emergencyRepository.findByReporterIdOrderByCreatedAtDesc(userId));
    }

    public Emergency getByIdOrThrow(Long id) {
        return emergencyRepository.findById(id)
                .orElseThrow(() -> new EmergencyNotFoundException("Emergency record #" + id + " not found."));
    }

    /**
     * Concept 4 (METHOD OVERLOADING - version 1: keyword search).
     * Concept 9 (String trimming & case-insensitive matching).
     */
    public List<Emergency> searchEmergencies(String keyword) {
        return searchEmergencies(keyword, null, null, null);
    }

    /**
     * Concept 4 (METHOD OVERLOADING - version 2: keyword + multi-filters).
     * Concept 1 (for loop) & Concept 10 (ArrayList).
     */
    public List<Emergency> searchEmergencies(String keyword, String category, Severity severity, EmergencyStatus status) {
        List<Emergency> all = findAll();
        List<Emergency> matched = new ArrayList<>();
        String trimmedKeyword = keyword == null ? "" : keyword.trim().toLowerCase();

        for (int i = 0; i < all.size(); i++) {
            Emergency em = all.get(i);
            if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)
                    && !em.getCategory().equalsIgnoreCase(category.trim())) {
                continue;
            }
            if (severity != null && em.getSeverity() != severity) {
                continue;
            }
            if (status != null && em.getStatus() != status) {
                continue;
            }
            if (!trimmedKeyword.isEmpty()) {
                String haystack = (em.getEmergencyCode() + " " + em.getTitle() + " "
                        + em.getDescription() + " " + em.getBuildingName() + " "
                        + em.getCampusLocation() + " " + em.getReporterName()).toLowerCase();
                if (!haystack.contains(trimmedKeyword)) {
                    continue;
                }
            }
            matched.add(em);
        }
        return matched;
    }

    /**
     * Concept 1 (do-while loop) & Concept 10 (HashSet for unique emergency IDs/categories).
     */
    public String generateUniqueEmergencyCode() {
        List<Emergency> existing = emergencyRepository.findAll();
        Set<String> existingCodes = new HashSet<>();
        for (Emergency em : existing) {
            existingCodes.add(em.getEmergencyCode());
        }

        int seq = existing.size() + 1;
        String candidate;
        do {
            candidate = String.format("EMG-%d-%04d", Year.now().getValue(), seq);
            seq++;
        } while (existingCodes.contains(candidate));

        return candidate;
    }

    /**
     * Concept 10 (HashMap for statistics & HashSet for unique categories) & Concept 1 (for/while loops).
     */
    public Map<String, Object> computeDashboardStatistics() {
        List<Emergency> all = findAll();
        Map<String, Integer> categoryCounts = new HashMap<>();
        Map<String, Integer> statusCounts = new HashMap<>();
        Set<String> activeCategories = new HashSet<>();

        int pending = 0;
        int critical = 0;
        int resolved = 0;

        int index = 0;
        while (index < all.size()) {
            Emergency em = all.get(index);
            activeCategories.add(em.getCategory());
            categoryCounts.put(em.getCategory(), categoryCounts.getOrDefault(em.getCategory(), 0) + 1);
            statusCounts.put(em.getStatus().name(), statusCounts.getOrDefault(em.getStatus().name(), 0) + 1);

            if (em.getStatus() == EmergencyStatus.PENDING || em.getStatus() == EmergencyStatus.ACKNOWLEDGED) {
                pending++;
            }
            if (em.getSeverity() == Severity.CRITICAL && em.getStatus() != EmergencyStatus.RESOLVED) {
                critical++;
            }
            if (em.getStatus() == EmergencyStatus.RESOLVED) {
                resolved++;
            }
            index++;
        }

        Map<String, Object> stats = new HashMap<>();
        stats.put("total", all.size());
        stats.put("pending", pending);
        stats.put("critical", critical);
        stats.put("resolved", resolved);
        stats.put("categoryCounts", categoryCounts);
        stats.put("statusCounts", statusCounts);
        stats.put("uniqueCategories", activeCategories);
        return stats;
    }

    @Transactional
    public Emergency createEmergency(Emergency emergency, User reporter) {
        if (emergency.getTitle() == null || emergency.getTitle().trim().length() < 4) {
            throw new InvalidEmergencyException("Emergency title must be at least 4 characters.");
        }
        if (emergency.getDescription() == null || emergency.getDescription().trim().length() < 10) {
            throw new InvalidEmergencyException("Detailed description must be at least 10 characters.");
        }
        if (emergency.getBuildingName() == null || emergency.getBuildingName().isBlank()) {
            throw new InvalidEmergencyException("Building name is required.");
        }

        emergency.setEmergencyCode(generateUniqueEmergencyCode());
        emergency.setReporter(reporter);
        if (emergency.getReporterName() == null || emergency.getReporterName().isBlank()) {
            emergency.setReporterName(reporter.getFullName());
        }
        if (emergency.getReporterIdCode() == null || emergency.getReporterIdCode().isBlank()) {
            emergency.setReporterIdCode(reporter.getAcademicId() != null ? reporter.getAcademicId() : "N/A");
        }
        if (emergency.getReporterContact() == null || emergency.getReporterContact().isBlank()) {
            emergency.setReporterContact(reporter.getPhone() != null ? reporter.getPhone() : reporter.getEmail());
        }
        emergency.setStatus(EmergencyStatus.PENDING);

        // Concept 4 (Runtime Polymorphism using Person parent reference)
        Person reporterRef = reporter;
        logger.info("Creating emergency {} reported by {}", emergency.getEmergencyCode(), reporterRef.getRoleSummary());

        Emergency saved = emergencyRepository.save(emergency);
        eventPublisher.publishEvent(new EmergencyCreatedEvent(this, saved));
        return saved;
    }

    @Transactional
    public Emergency assignOfficer(Long emergencyId, Long officerId, User admin) {
        Emergency emergency = getByIdOrThrow(emergencyId);
        SecurityOfficer officer = officerRepository.findById(officerId)
                .orElseThrow(() -> new EmergencyNotFoundException("Security officer #" + officerId + " not found."));

        EmergencyStatus previous = emergency.getStatus();
        emergency.setStatus(EmergencyStatus.ASSIGNED);
        emergencyRepository.save(emergency);

        EmergencyAssignment assignment = new EmergencyAssignment();
        assignment.setEmergency(emergency);
        assignment.setOfficer(officer);
        assignment.setAssignedBy(admin);
        assignment.setAssignmentStatus("ASSIGNED");
        assignmentRepository.save(assignment);

        officer.setAvailabilityStatus(SecurityOfficer.AvailabilityStatus.ON_DUTY);
        officerRepository.save(officer);

        ResponseNote note = new ResponseNote();
        note.setEmergency(emergency);
        note.setAuthor(admin);
        note.setAuthorName(admin.getFullName());
        note.setNoteText("Assigned " + officer.getRoleSummary());
        note.setStatusAtTime(EmergencyStatus.ASSIGNED.name());
        noteRepository.save(note);

        notificationService.queueNotification(
                officer.getUser(),
                emergency,
                "New Assignment: " + emergency.getEmergencyCode(),
                "Assigned to " + emergency.getTitle() + " at " + emergency.getBuildingName(),
                "ASSIGNMENT");

        auditLogService.record(admin.getId(), admin.getFullName(), admin.getRole().name(),
                "OFFICER_ASSIGNED", "EMERGENCY", emergency.getEmergencyCode(),
                "Assigned " + officer.getBadgeNumber() + " (" + previous + " -> ASSIGNED)");

        return emergency;
    }

    @Transactional
    public Emergency updateStatus(Long emergencyId, EmergencyStatus newStatus, String noteText, User actor) {
        Emergency emergency = getByIdOrThrow(emergencyId);
        EmergencyStatus previous = emergency.getStatus();
        emergency.setStatus(newStatus);
        if (newStatus == EmergencyStatus.RESOLVED) {
            emergency.setResolvedAt(LocalDateTime.now());
        }
        Emergency saved = emergencyRepository.save(emergency);

        if (noteText != null && !noteText.trim().isEmpty()) {
            ResponseNote note = new ResponseNote();
            note.setEmergency(saved);
            note.setAuthor(actor);
            note.setAuthorName(actor.getFullName());
            note.setNoteText(noteText.trim());
            note.setStatusAtTime(newStatus.name());
            noteRepository.save(note);
        }

        auditLogService.record(actor.getId(), actor.getFullName(), actor.getRole().name(),
                "STATUS_UPDATED", "EMERGENCY", saved.getEmergencyCode(),
                "Changed status " + previous + " -> " + newStatus);

        eventPublisher.publishEvent(new EmergencyStatusUpdatedEvent(this, saved, previous));
        return saved;
    }

    /**
     * Concept 9 (I/O & STRING HANDLING): Exports emergency records to CSV using StringBuilder.
     */
    public String exportEmergenciesToCsv(List<Emergency> list) {
        StringBuilder sb = new StringBuilder();
        sb.append("Emergency ID,Category,Title,Location,Building,Floor,Severity,Status,Reporter,Created At\n");
        for (Emergency em : list) {
            sb.append(csvEscape(em.getEmergencyCode())).append(',')
              .append(csvEscape(em.getCategory())).append(',')
              .append(csvEscape(em.getTitle())).append(',')
              .append(csvEscape(em.getCampusLocation())).append(',')
              .append(csvEscape(em.getBuildingName())).append(',')
              .append(csvEscape(em.getFloorNumber())).append(',')
              .append(csvEscape(em.getSeverity().name())).append(',')
              .append(csvEscape(em.getStatus().name())).append(',')
              .append(csvEscape(em.getReporterName())).append(',')
              .append(csvEscape(em.getCreatedAt() != null ? em.getCreatedAt().toString() : ""))
              .append('\n');
        }
        return sb.toString();
    }

    private String csvEscape(String value) {
        String raw = value == null ? "" : value;
        return "\"" + raw.replace("\"", "\"\"") + "\"";
    }

    @Override
    public void notifySafetyTeam(Emergency emergency) {
        notificationService.notifyAdminsForEmergency(emergency);
    }

    @Override
    public String respondToEmergency(Emergency emergency, String actionNote) {
        return "Response logged for " + emergency.getEmergencyCode() + ": " + actionNote;
    }

    @Override
    public void performAction(Emergency emergency) {
        notifySafetyTeam(emergency);
    }
}
