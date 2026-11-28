package com.campus.safety.model;

import jakarta.persistence.*;

/**
 * Concept 3 (INHERITANCE): User extends Person for authentication and RBAC.
 */
@Entity
@Table(name = "users")
public class User extends Person {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Role role;

    @Column(name = "person_type", nullable = false, length = 40)
    private String personType;

    @Column(name = "academic_id", nullable = false, length = 40)
    private String academicId;

    @Column(name = "year_of_study", length = 40)
    private String yearOfStudy;

    @Column(length = 80)
    private String designation;

    @Column(nullable = false)
    private boolean active = true;

    @Override
    public String getRoleSummary() {
        return getFullName() + " [" + role.name() + " - " + academicId + "]";
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public String getPersonType() { return personType; }
    public void setPersonType(String personType) { this.personType = personType; }
    public String getAcademicId() { return academicId; }
    public void setAcademicId(String academicId) { this.academicId = academicId; }
    public String getYearOfStudy() { return yearOfStudy; }
    public void setYearOfStudy(String yearOfStudy) { this.yearOfStudy = yearOfStudy; }
    public String getDesignation() { return designation; }
    public void setDesignation(String designation) { this.designation = designation; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
