package com.campus.safety.model;

import jakarta.persistence.*;

/**
 * Concept 3 (INHERITANCE) & Concept 4 (POLYMORPHISM):
 * SecurityOfficer JPA entity extending Person with badge, shift, zone, and availability.
 */
@Entity
@Table(name = "security_officers")
public class SecurityOfficer extends Person {

    public enum AvailabilityStatus {
        AVAILABLE, ON_DUTY, OFF_SHIFT
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "badge_number", nullable = false, unique = true, length = 30)
    private String badgeNumber;

    @Column(nullable = false, length = 80)
    private String shift;

    @Column(name = "assigned_zone", nullable = false, length = 120)
    private String assignedZone;

    @Enumerated(EnumType.STRING)
    @Column(name = "availability_status", nullable = false, length = 20)
    private AvailabilityStatus availabilityStatus = AvailabilityStatus.AVAILABLE;

    @Override
    public String getRoleSummary() {
        String name = user != null ? user.getFullName() : getFullName();
        return "Security Officer: " + name + " [Badge " + badgeNumber + " | Zone: " + assignedZone + "]";
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) {
        this.user = user;
        if (user != null) {
            setFullName(user.getFullName());
            setEmail(user.getEmail());
            setPhone(user.getPhone());
            setDepartment(user.getDepartment());
        }
    }
    public String getBadgeNumber() { return badgeNumber; }
    public void setBadgeNumber(String badgeNumber) { this.badgeNumber = badgeNumber; }
    public String getShift() { return shift; }
    public void setShift(String shift) { this.shift = shift; }
    public String getAssignedZone() { return assignedZone; }
    public void setAssignedZone(String assignedZone) { this.assignedZone = assignedZone; }
    public AvailabilityStatus getAvailabilityStatus() { return availabilityStatus; }
    public void setAvailabilityStatus(AvailabilityStatus availabilityStatus) { this.availabilityStatus = availabilityStatus; }
}
