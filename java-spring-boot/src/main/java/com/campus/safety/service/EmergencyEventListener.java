package com.campus.safety.service;

import com.campus.safety.model.Emergency;
import com.campus.safety.thread.EmergencyNotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Concept 11 (LOGGING) & Concept 12 (EVENT HANDLING):
 * Listens for EmergencyCreatedEvent and EmergencyStatusUpdatedEvent.
 */
@Component
public class EmergencyEventListener {

    private static final Logger logger = LoggerFactory.getLogger(EmergencyEventListener.class);

    private final EmergencyNotificationService notificationService;
    private final AuditLogService auditLogService;

    public EmergencyEventListener(
            EmergencyNotificationService notificationService,
            AuditLogService auditLogService) {
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
    }

    @EventListener
    public void onEmergencyCreated(EmergencyCreatedEvent event) {
        Emergency emergency = event.getEmergency();
        logger.info("Event received: EmergencyCreatedEvent for {}", emergency.getEmergencyCode());
        notificationService.notifyAdminsForEmergency(emergency);
        auditLogService.record(
                emergency.getReporter().getId(),
                emergency.getReporterName(),
                emergency.getReporter().getRole().name(),
                "EMERGENCY_CREATED",
                "EMERGENCY",
                emergency.getEmergencyCode(),
                "Created " + emergency.getSeverity() + " incident at " + emergency.getBuildingName());
    }

    @EventListener
    public void onStatusUpdated(EmergencyStatusUpdatedEvent event) {
        Emergency emergency = event.getEmergency();
        logger.info("Event received: EmergencyStatusUpdatedEvent {} ({} -> {})",
                emergency.getEmergencyCode(), event.getPreviousStatus(), emergency.getStatus());

        notificationService.queueNotification(
                emergency.getReporter(),
                emergency,
                "Status Update: " + emergency.getEmergencyCode(),
                "Your emergency report \"" + emergency.getTitle() + "\" is now " + emergency.getStatus().name(),
                "STATUS_UPDATE");
    }
}
