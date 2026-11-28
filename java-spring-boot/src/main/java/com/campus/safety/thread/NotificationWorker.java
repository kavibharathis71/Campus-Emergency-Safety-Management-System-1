package com.campus.safety.thread;

import com.campus.safety.interfacepackage.SafetyAction;
import com.campus.safety.model.Emergency;
import com.campus.safety.model.Notification;
import com.campus.safety.repository.NotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDateTime;

/**
 * Concept 5 (INTERFACES) & Concept 7 (THREADING):
 * Runnable worker implementing SafetyAction to process queued emergency notifications asynchronously.
 */
public class NotificationWorker implements Runnable, SafetyAction {

    private static final Logger logger = LoggerFactory.getLogger(NotificationWorker.class);

    private final Notification notification;
    private final NotificationRepository notificationRepository;

    public NotificationWorker(Notification notification, NotificationRepository notificationRepository) {
        this.notification = notification;
        this.notificationRepository = notificationRepository;
    }

    @Override
    public void run() {
        try {
            notification.setProcessingStatus(Notification.ProcessingStatus.PROCESSING);
            notificationRepository.save(notification);

            logger.info("Thread [{}] processing notification #{} for recipient {}",
                    Thread.currentThread().getName(),
                    notification.getId(),
                    notification.getRecipient().getEmail());

            // Simulate non-blocking dispatch latency
            Thread.sleep(150);

            performAction(notification.getEmergency());
            notification.setProcessingStatus(Notification.ProcessingStatus.DELIVERED);
            notification.setProcessedAt(LocalDateTime.now());
            notificationRepository.save(notification);

            logger.info("Notification #{} delivered successfully.", notification.getId());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            logger.error("Notification worker interrupted while processing #{}", notification.getId(), ex);
        }
    }

    @Override
    public void notifySafetyTeam(Emergency emergency) {
        if (emergency != null) {
            logger.info("Safety team alerted for emergency {}", emergency.getEmergencyCode());
        }
    }

    @Override
    public String respondToEmergency(Emergency emergency, String actionNote) {
        return "Dispatched alert for " + (emergency != null ? emergency.getEmergencyCode() : "GENERAL")
                + " — " + actionNote;
    }

    @Override
    public void performAction(Emergency emergency) {
        notifySafetyTeam(emergency);
    }
}
