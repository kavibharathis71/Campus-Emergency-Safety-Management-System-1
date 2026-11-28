package com.campus.safety.model;

/**
 * Concept 3 (INHERITANCE) & Concept 4 (POLYMORPHISM):
 * Student child class reusing Person fields and overriding getRoleSummary().
 */
public class Student extends Person {

    private String rollNumber;
    private String yearOfStudy;

    public Student() {}

    public Student(String fullName, String email, String phone, String department, String rollNumber, String yearOfStudy) {
        setFullName(fullName);
        setEmail(email);
        setPhone(phone);
        setDepartment(department);
        this.rollNumber = rollNumber;
        this.yearOfStudy = yearOfStudy;
    }

    @Override
    public String getRoleSummary() {
        return "Student: " + getFullName() + " (" + rollNumber + ", " + yearOfStudy + " - " + getDepartment() + ")";
    }

    public String getRollNumber() { return rollNumber; }
    public void setRollNumber(String rollNumber) { this.rollNumber = rollNumber; }
    public String getYearOfStudy() { return yearOfStudy; }
    public void setYearOfStudy(String yearOfStudy) { this.yearOfStudy = yearOfStudy; }
}
