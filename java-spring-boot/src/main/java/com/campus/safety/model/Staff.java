package com.campus.safety.model;

/**
 * Concept 3 (INHERITANCE) & Concept 4 (POLYMORPHISM):
 * Staff child class extending Person.
 */
public class Staff extends Person {

    private String staffCode;
    private String designation;

    public Staff() {}

    public Staff(String fullName, String email, String phone, String department, String staffCode, String designation) {
        setFullName(fullName);
        setEmail(email);
        setPhone(phone);
        setDepartment(department);
        this.staffCode = staffCode;
        this.designation = designation;
    }

    @Override
    public String getRoleSummary() {
        return "Staff: " + getFullName() + " (" + designation + ", " + getDepartment() + ")";
    }

    public String getStaffCode() { return staffCode; }
    public void setStaffCode(String staffCode) { this.staffCode = staffCode; }
    public String getDesignation() { return designation; }
    public void setDesignation(String designation) { this.designation = designation; }
}
