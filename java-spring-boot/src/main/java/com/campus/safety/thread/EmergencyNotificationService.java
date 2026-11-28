package com.campus.safety.thread;

import com.campus.safety.model.Emergency;
import com.campus.safety.model.Notification;
import com.campus.safety.model.Role;
import com.campus.safety.model.User;
import com.campus.safety.repository.NotificationRepository;
import com.campus.safety.repository.UserRepository;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Queue;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.ExecutorService;

/**
 * Concept 7 (THREADING), Concept 10 (Queue), & Concept 11 (LOGGING):
 * Manages a Queue of pending notifications and executes them on an ExecutorService thread pool.
 */
@Service
public class EmergencyNotificationService {

    private static final Logger logger = LoggerFactory.getLogger(EmergencyNotificationService.class);

    private final Queue<Notification> notificationQueue = new ConcurrentLinkedQueue<>();
    private final ExecutorService executorService;
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public EmergencyNotificationService(
            ExecutorService safetyNotificationExecutor,
            NotificationRepository notificationRepository,
            UserRepository userRepository) {
        this.executorService = safetyNotificationExecutor;
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    public void queueNotification(User recipient, Emergency emergency, String title, String message, String type) {
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setEmergency(emergency);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setNotificationType(type);
        notification.setProcessingStatus(Notification.ProcessingStatus.QUEUED);

        Notification saved = notificationRepository.save(notification);
        notificationQueue.offer(saved);
        logger.info("Queued notification #{} ({})", saved.getId(), title);
        drainQueueAsync();
    }

    public void notifyAdminsForEmergency(Emergency emergency) {
        List<User> admins = userRepository.findByRoleAndActiveTrue(Role.ADMIN);
        for (int i = 0; i < admins.size(); i++) {
            User admin = admins.get(i);
            queueNotification(
                    admin,
                    emergency,
                    emergency.getSeverity().name() + " Alert: " + emergency.getEmergencyCode(),
                    emergency.getTitle() + " reported at " + emergency.getBuildingName(),
                    "EMERGENCY_CREATED");
        }
    }

    /**
     * Concept 1 (while loop): Drains queued notifications and submits workers to ExecutorService.
     */
    public void drainQueueAsync() {
        while (!notificationQueue.isEmpty()) {
            Notification next = notificationQueue.poll();
            if (next != null) {
                executorService.submit(new NotificationWorker(next, notificationRepository));
            }
        }
    }

    public int getPendingQueueSize() {
        return notificationQueue.size();
    }

    @PreDestroy
    public void shutdown() {
        executorService.shutdown();
    }
}
