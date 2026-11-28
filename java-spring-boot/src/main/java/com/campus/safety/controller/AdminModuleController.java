package com.campus.safety.controller;

import com.campus.safety.model.User;
import com.campus.safety.repository.NotificationRepository;
import com.campus.safety.service.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

@Controller
public class AdminModuleController {

    private final SecurityOfficerService officerService;
    private final AnnouncementService announcementService;
    private final AuditLogService auditLogService;
    private final EmergencyService emergencyService;
    private final NotificationRepository notificationRepository;
    private final UserService userService;

    public AdminModuleController(
            SecurityOfficerService officerService,
            AnnouncementService announcementService,
            AuditLogService auditLogService,
            EmergencyService emergencyService,
            NotificationRepository notificationRepository,
            UserService userService) {
        this.officerService = officerService;
        this.announcementService = announcementService;
        this.auditLogService = auditLogService;
        this.emergencyService = emergencyService;
        this.notificationRepository = notificationRepository;
        this.userService = userService;
    }

    @GetMapping("/security-team")
    @PreAuthorize("hasAnyRole('ADMIN', 'SECURITY_OFFICER')")
    public String securityTeam(Model model) {
        model.addAttribute("officers", officerService.findAllOfficers());
        return "security-team";
    }

    @PostMapping("/security-team/add")
    @PreAuthorize("hasRole('ADMIN')")
    public String addOfficer(
            @RequestParam String fullName,
            @RequestParam String email,
            @RequestParam String phone,
            @RequestParam String badgeNumber,
            @RequestParam String shift,
            @RequestParam String assignedZone,
            @RequestParam String password,
            @AuthenticationPrincipal UserDetails principal) {
        User admin = userService.getByEmail(principal.getUsername());
        officerService.createOfficer(fullName, email, phone, badgeNumber, shift, assignedZone, password, admin);
        return "redirect:/security-team";
    }

    @GetMapping("/announcements")
    public String announcements(Model model) {
        model.addAttribute("announcements", announcementService.findAll());
        return "announcements";
    }

    @PostMapping("/announcements")
    @PreAuthorize("hasRole('ADMIN')")
    public String createAnnouncement(
            @RequestParam String title,
            @RequestParam String content,
            @RequestParam String announcementType,
            @RequestParam String priority,
            @AuthenticationPrincipal UserDetails principal) {
        User admin = userService.getByEmail(principal.getUsername());
        announcementService.create(title, content, announcementType, priority, admin);
        return "redirect:/announcements";
    }

    @GetMapping("/analytics")
    @PreAuthorize("hasAnyRole('ADMIN', 'SECURITY_OFFICER')")
    public String analytics(Model model) {
        model.addAttribute("stats", emergencyService.computeDashboardStatistics());
        return "analytics";
    }

    @GetMapping("/notifications")
    public String notifications(@AuthenticationPrincipal UserDetails principal, Model model) {
        User user = userService.getByEmail(principal.getUsername());
        model.addAttribute("notifications", notificationRepository.findByRecipientIdOrderByCreatedAtDesc(user.getId()));
        return "notifications";
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasRole('ADMIN')")
    public String auditLogs(Model model) {
        model.addAttribute("logs", auditLogService.getRecentLogs());
        return "audit-logs";
    }
}
