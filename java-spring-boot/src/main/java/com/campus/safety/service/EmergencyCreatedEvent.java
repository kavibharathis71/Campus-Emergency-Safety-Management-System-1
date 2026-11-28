package com.campus.safety.service;

import com.campus.safety.model.Emergency;
import org.springframework.context.ApplicationEvent;

/**
 * Concept 12 (EVENT HANDLING): Spring application event published when a new emergency is created.
 */
public class EmergencyCreatedEvent extends ApplicationEvent {
    private final Emergency emergency;

    public EmergencyCreatedEvent(Object source, Emergency emergency) {
        super(source);
        this.emergency = emergency;
    }

    public Emergency getEmergency() {
        return emergency;
    }
}
