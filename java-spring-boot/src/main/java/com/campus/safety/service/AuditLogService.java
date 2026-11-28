package com.campus.safety.service;

import com.campus.safety.model.AuditLog;
import com.campus.safety.repository.AuditLogRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    public void record(Long actorId, String actorName, String actorRole, String action, String entityType, String entityId, String details) {
        AuditLog log = new AuditLog();
        log.setActorUserId(actorId);
        log.setActorName(actorName);
        log.setActorRole(actorRole);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setDetails(details);
        auditLogRepository.save(log);
    }

    public List<AuditLog> getRecentLogs() {
        return auditLogRepository.findTop150ByOrderByCreatedAtDesc();
    }
}
