package com.campus.safety.controller;

import com.campus.safety.model.Role;
import com.campus.safety.model.User;
import com.campus.safety.repository.NotificationRepository;
import com.campus.safety.service.AnnouncementService;
import com.campus.safety.service.EmergencyService;
import com.campus.safety.service.UserService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class DashboardController {

    private final EmergencyService emergencyService;
    private final NotificationRepository notificationRepository;
    private final AnnouncementService announcementService;
    private final UserService userService;

    public DashboardController(
            EmergencyService emergencyService,
            NotificationRepository notificationRepository,
            AnnouncementService announcementService,
            UserService userService) {
        this.emergencyService = emergencyService;
        this.notificationRepository = notificationRepository;
        this.announcementService = announcementService;
        this.userService = userService;
    }

    @GetMapping({"/", "/dashboard"})
    public String dashboard(@AuthenticationPrincipal UserDetails principal, Model model) {
        User currentUser = userService.getByEmail(principal.getUsername());
        model.addAttribute("currentUser", currentUser);
        model.addAttribute("stats", emergencyService.computeDashboardStatistics());
        model.addAttribute("notifications", notificationRepository.findByRecipientIdOrderByCreatedAtDesc(currentUser.getId()));
        model.addAttribute("unreadCount", notificationRepository.countByRecipientIdAndReadFalse(currentUser.getId()));
        model.addAttribute("announcements", announcementService.findAll());

        if (currentUser.getRole() == Role.STUDENT) {
            model.addAttribute("emergencies", emergencyService.findByReporter(currentUser.getId()));
            return "student-dashboard";
        }
        model.addAttribute("emergencies", emergencyService.findAll());
        return currentUser.getRole() == Role.ADMIN ? "admin-dashboard" : "officer-dashboard";
    }
}
