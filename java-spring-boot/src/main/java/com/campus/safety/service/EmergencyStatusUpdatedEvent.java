package com.campus.safety.service;

import com.campus.safety.model.Emergency;
import com.campus.safety.model.EmergencyStatus;
import org.springframework.context.ApplicationEvent;

/**
 * Concept 12 (EVENT HANDLING): Spring application event published when emergency status changes.
 */
public class EmergencyStatusUpdatedEvent extends ApplicationEvent {
    private final Emergency emergency;
    private final EmergencyStatus previousStatus;

    public EmergencyStatusUpdatedEvent(Object source, Emergency emergency, EmergencyStatus previousStatus) {
        super(source);
        this.emergency = emergency;
        this.previousStatus = previousStatus;
    }

    public Emergency getEmergency() {
        return emergency;
    }

    public EmergencyStatus getPreviousStatus() {
        return previousStatus;
    }
}
