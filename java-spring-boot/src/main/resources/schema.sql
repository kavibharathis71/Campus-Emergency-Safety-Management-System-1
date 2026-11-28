CREATE DATABASE IF NOT EXISTS campus_safety_db;
USE campus_safety_db;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'STUDENT', 'SECURITY_OFFICER') NOT NULL,
    person_type VARCHAR(40) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    department VARCHAR(120) NOT NULL,
    academic_id VARCHAR(40) NOT NULL,
    year_of_study VARCHAR(40),
    designation VARCHAR(80),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_role (role)
);

CREATE TABLE IF NOT EXISTS security_officers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    badge_number VARCHAR(30) NOT NULL UNIQUE,
    shift VARCHAR(80) NOT NULL,
    assigned_zone VARCHAR(120) NOT NULL,
    availability_status ENUM('AVAILABLE', 'ON_DUTY', 'OFF_SHIFT') NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_officer_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS emergencies (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    emergency_code VARCHAR(30) NOT NULL UNIQUE,
    category VARCHAR(60) NOT NULL,
    title VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    campus_location VARCHAR(120) NOT NULL,
    building_name VARCHAR(120) NOT NULL,
    floor_number VARCHAR(60) NOT NULL,
    reporter_user_id BIGINT NOT NULL,
    reporter_name VARCHAR(120) NOT NULL,
    reporter_id_code VARCHAR(40) NOT NULL,
    reporter_contact VARCHAR(80) NOT NULL,
    severity ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL,
    status ENUM('PENDING', 'ACKNOWLEDGED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED') NOT NULL DEFAULT 'PENDING',
    attachment_path VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,
    CONSTRAINT fk_emergency_reporter FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_emergencies_status (status),
    INDEX idx_emergencies_severity (severity),
    INDEX idx_emergencies_category (category),
    INDEX idx_emergencies_created (created_at)
);

CREATE TABLE IF NOT EXISTS emergency_assignments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    emergency_id BIGINT NOT NULL,
    officer_id BIGINT NOT NULL,
    assigned_by_user_id BIGINT NOT NULL,
    accepted_at TIMESTAMP NULL,
    started_at TIMESTAMP NULL,
    completed_at TIMESTAMP NULL,
    assignment_status VARCHAR(30) NOT NULL DEFAULT 'ASSIGNED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_assign_emergency FOREIGN KEY (emergency_id) REFERENCES emergencies(id) ON DELETE CASCADE,
    CONSTRAINT fk_assign_officer FOREIGN KEY (officer_id) REFERENCES security_officers(id) ON DELETE CASCADE,
    CONSTRAINT fk_assign_admin FOREIGN KEY (assigned_by_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    recipient_user_id BIGINT NOT NULL,
    emergency_id BIGINT NULL,
    title VARCHAR(160) NOT NULL,
    message TEXT NOT NULL,
    notification_type VARCHAR(40) NOT NULL,
    processing_status ENUM('QUEUED', 'PROCESSING', 'DELIVERED') NOT NULL DEFAULT 'QUEUED',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    processed_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_user FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_notif_emergency FOREIGN KEY (emergency_id) REFERENCES emergencies(id) ON DELETE CASCADE,
    INDEX idx_notifications_user_read (recipient_user_id, is_read)
);

CREATE TABLE IF NOT EXISTS response_notes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    emergency_id BIGINT NOT NULL,
    author_user_id BIGINT NOT NULL,
    author_name VARCHAR(120) NOT NULL,
    note_text TEXT NOT NULL,
    status_at_time VARCHAR(30) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_note_emergency FOREIGN KEY (emergency_id) REFERENCES emergencies(id) ON DELETE CASCADE,
    CONSTRAINT fk_note_author FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS announcements (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    content TEXT NOT NULL,
    announcement_type VARCHAR(60) NOT NULL,
    priority VARCHAR(30) NOT NULL,
    author_user_id BIGINT NOT NULL,
    author_name VARCHAR(120) NOT NULL,
    published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_announcement_author FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_user_id BIGINT NULL,
    actor_name VARCHAR(120) NOT NULL,
    actor_role VARCHAR(40) NOT NULL,
    action VARCHAR(60) NOT NULL,
    entity_type VARCHAR(40) NOT NULL,
    entity_id VARCHAR(60) NOT NULL,
    details TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_created (created_at)
);
