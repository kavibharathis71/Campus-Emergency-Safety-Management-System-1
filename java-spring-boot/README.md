# Campus Emergency & Safety Management System (Java 17 + Spring Boot + MySQL)

This directory contains the complete Maven + Spring Boot + MySQL implementation of the **Campus Emergency & Safety Management System** for a 2nd-year B.Tech Information Technology Java mini-project.

## 1. Project Folder Structure

```text
java-spring-boot/
├── pom.xml
├── README.md
└── src/main/
    ├── java/com/campus/safety/
    │   ├── CampusSafetyApplication.java
    │   ├── config/
    │   │   ├── AsyncConfig.java
    │   │   ├── DataInitializer.java
    │   │   └── SecurityConfig.java
    │   ├── controller/
    │   │   ├── AdminModuleController.java
    │   │   ├── AuthController.java
    │   │   ├── DashboardController.java
    │   │   └── EmergencyController.java
    │   ├── exception/
    │   │   ├── EmergencyNotFoundException.java
    │   │   ├── GlobalExceptionHandler.java
    │   │   └── InvalidEmergencyException.java
    │   ├── interfacepackage/
    │   │   └── SafetyAction.java
    │   ├── model/
    │   │   ├── Announcement.java
    │   │   ├── AuditLog.java
    │   │   ├── Emergency.java
    │   │   ├── EmergencyAssignment.java
    │   │   ├── EmergencyStatus.java
    │   │   ├── Notification.java
    │   │   ├── Person.java
    │   │   ├── ResponseNote.java
    │   │   ├── Role.java
    │   │   ├── SecurityOfficer.java
    │   │   ├── Severity.java
    │   │   ├── Staff.java
    │   │   ├── Student.java
    │   │   └── User.java
    │   ├── repository/
    │   │   ├── AnnouncementRepository.java
    │   │   ├── AuditLogRepository.java
    │   │   ├── EmergencyAssignmentRepository.java
    │   │   ├── EmergencyRepository.java
    │   │   ├── NotificationRepository.java
    │   │   ├── ResponseNoteRepository.java
    │   │   ├── SecurityOfficerRepository.java
    │   │   └── UserRepository.java
    │   ├── service/
    │   │   ├── AnnouncementService.java
    │   │   ├── AuditLogService.java
    │   │   ├── EmergencyCreatedEvent.java
    │   │   ├── EmergencyEventListener.java
    │   │   ├── EmergencyService.java
    │   │   ├── EmergencyStatusUpdatedEvent.java
    │   │   ├── SecurityOfficerService.java
    │   │   └── UserService.java
    │   └── thread/
    │       ├── EmergencyNotificationService.java
    │       └── NotificationWorker.java
    └── resources/
        ├── application.properties
        ├── schema.sql
        ├── static/css/campus-safety.css
        ├── static/js/campus-safety.js
        └── templates/
            ├── admin-dashboard.html
            └── login.html
```

## 2. MySQL Database Setup

1. Start MySQL Server locally (`port 3306`).
2. Run `src/main/resources/schema.sql` in MySQL Workbench or CLI:
   ```sql
   SOURCE src/main/resources/schema.sql;
   ```
3. Set environment variables (never commit real passwords):
   ```powershell
   $env:DB_USERNAME="root"
   $env:DB_PASSWORD="your_mysql_password"
   $env:CAMPUS_ADMIN_PASSWORD="YourLocalDemoPassword123"
   ```

## 3. Running on Windows (Maven CLI / IntelliJ IDEA / Eclipse)

### Maven CLI (Windows PowerShell)
```powershell
cd java-spring-boot
mvn clean spring-boot:run
```
Open `http://localhost:8080`.

### IntelliJ IDEA
1. **File -> Open** and select `java-spring-boot/pom.xml` as a Maven project.
2. Verify Project SDK is **Java 17** (`File -> Project Structure -> SDK`).
3. Add environment variables `DB_USERNAME`, `DB_PASSWORD`, and `CAMPUS_ADMIN_PASSWORD` in Run Configuration.
4. Run `CampusSafetyApplication.java`.

### Eclipse
1. **File -> Import -> Existing Maven Projects** and select `java-spring-boot/`.
2. Right-click project -> **Run As -> Java Application** -> `CampusSafetyApplication` (with env vars set in Run Configurations).

## 4. Testing All Three User Roles

Once `CAMPUS_ADMIN_PASSWORD` is configured, `DataInitializer` seeds:
- **Admin**: `admin@campus.edu`
- **Student**: `aarav.sharma@campus.edu` (10 students + 5 staff seeded)
- **Security Officer**: `officer.vikram@campus.edu` (5 officers seeded)

## 5. Where All 13 Core Java Concepts Are Implemented

1. **Looping Constructs (`for`, `while`, `do-while`)**: `EmergencyService.java` (`searchEmergencies` uses `for`, `computeDashboardStatistics` uses `while`, `generateUniqueEmergencyCode` uses `do-while`) and `EmergencyNotificationService.drainQueueAsync()`.
2. **Encapsulation**: `Person.java`, `Emergency.java`, `User.java` (private fields, public getters/setters with input validation).
3. **Inheritance**: `Person.java` parent class inherited by `User`, `Student`, `Staff`, and `SecurityOfficer`.
4. **Polymorphism**: Method overriding (`getRoleSummary()` in `Person`, `User`, `Student`, `Staff`, `SecurityOfficer`), method overloading (`EmergencyService.searchEmergencies(...)`), and runtime polymorphism (`Person reporterRef = reporter;` in `EmergencyService.createEmergency()`).
5. **Interfaces**: `SafetyAction.java` implemented by `EmergencyService` and `NotificationWorker`.
6. **Built-in & Custom Exceptions**: `EmergencyNotFoundException`, `InvalidEmergencyException`, and `GlobalExceptionHandler` handling `NumberFormatException`, `IOException`, and `DataAccessException`.
7. **Threading**: `AsyncConfig.java` (`ExecutorService`), `EmergencyNotificationService.java`, and `NotificationWorker.java` (`Runnable`, `Thread.sleep`, `InterruptedException` handling).
8. **User-Defined Packages**: All 8 packages (`model`, `controller`, `service`, `repository`, `exception`, `interfacepackage`, `thread`, `config`).
9. **I/O & String Handling**: `EmergencyService.exportEmergenciesToCsv()` (`StringBuilder`), `trim()`, case-insensitive search, and `File` / SLF4J log output (`logs/campus-safety.log`).
10. **Collections Framework**: `ArrayList` (`EmergencyService.findAll()`), `HashMap` (`computeDashboardStatistics()`), `HashSet` (`generateUniqueEmergencyCode()`), and `Queue` (`ConcurrentLinkedQueue<Notification>` in `EmergencyNotificationService`).
11. **Logging**: SLF4J `Logger` in `EmergencyService`, `EmergencyEventListener`, `NotificationWorker`, and `GlobalExceptionHandler` writing to `logs/campus-safety.log`.
12. **Event Handling**: Spring `ApplicationEventPublisher` + `@EventListener` (`EmergencyCreatedEvent`, `EmergencyStatusUpdatedEvent`) + frontend JS DOM events in `campus-safety.js`.
13. **Application Development**: Full MVC Spring Boot application with Spring Security BCrypt, JPA, and MySQL.
