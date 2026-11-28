package com.campus.safety.interfacepackage;

import com.campus.safety.model.Emergency;

/**
 * Concept 5 (INTERFACES): Defines standard contract for campus emergency response actions.
 */
public interface SafetyAction {

    void notifySafetyTeam(Emergency emergency);

    String respondToEmergency(Emergency emergency, String actionNote);

    void performAction(Emergency emergency);
}
