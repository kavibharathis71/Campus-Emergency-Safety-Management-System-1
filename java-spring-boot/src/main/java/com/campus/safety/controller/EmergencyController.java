package com.campus.safety.controller;

import com.campus.safety.model.*;
import com.campus.safety.repository.EmergencyRepository;
import com.campus.safety.repository.ResponseNoteRepository;
import com.campus.safety.service.EmergencyService;
import com.campus.safety.service.SecurityOfficerService;
import com.campus.safety.service.UserService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Controller
@RequestMapping("/emergencies")
public class EmergencyController {

    private final EmergencyService emergencyService;
    private final EmergencyRepository emergencyRepository;
    private final ResponseNoteRepository noteRepository;
    private final SecurityOfficerService officerService;
    private final UserService userService;

    public EmergencyController(
            EmergencyService emergencyService,
            EmergencyRepository emergencyRepository,
            ResponseNoteRepository noteRepository,
            SecurityOfficerService officerService,
            UserService userService) {
        this.emergencyService = emergencyService;
        this.emergencyRepository = emergencyRepository;
        this.noteRepository = noteRepository;
        this.officerService = officerService;
        this.userService = userService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SECURITY_OFFICER')")
    public String listEmergencies(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Severity severity,
            @RequestParam(required = false) EmergencyStatus status,
            Model model) {
        List<Emergency> results = (search == null && category == null && severity == null && status == null)
                ? emergencyService.findAll()
                : emergencyService.searchEmergencies(search, category, severity, status);
        model.addAttribute("emergencies", results);
        model.addAttribute("officers", officerService.findAllOfficers());
        return "emergencies";
    }

    @GetMapping("/report")
    public String reportForm(@AuthenticationPrincipal UserDetails principal, Model model) {
        model.addAttribute("currentUser", userService.getByEmail(principal.getUsername()));
        model.addAttribute("emergency", new Emergency());
        return "report-emergency";
    }

    @PostMapping("/report")
    public String submitEmergency(
            @ModelAttribute Emergency emergency,
            @AuthenticationPrincipal UserDetails principal) {
        User reporter = userService.getByEmail(principal.getUsername());
        Emergency saved = emergencyService.createEmergency(emergency, reporter);
        return "redirect:/emergencies/" + saved.getId();
    }

    @GetMapping("/my-reports")
    public String myReports(@AuthenticationPrincipal UserDetails principal, Model model) {
        User user = userService.getByEmail(principal.getUsername());
        model.addAttribute("emergencies", emergencyService.findByReporter(user.getId()));
        return "my-reports";
    }

    @GetMapping("/{id}")
    public String viewDetails(@PathVariable String id, Model model) {
        Long numericId = Long.parseLong(id); // May throw NumberFormatException -> handled by GlobalExceptionHandler
        Emergency emergency = emergencyService.getByIdOrThrow(numericId);
        model.addAttribute("emergency", emergency);
        model.addAttribute("notes", noteRepository.findByEmergencyIdOrderByCreatedAtAsc(numericId));
        model.addAttribute("officers", officerService.findAllOfficers());
        return "emergency-details";
    }

    @PostMapping("/{id}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    public String assignOfficer(
            @PathVariable Long id,
            @RequestParam Long officerId,
            @AuthenticationPrincipal UserDetails principal) {
        User admin = userService.getByEmail(principal.getUsername());
        emergencyService.assignOfficer(id, officerId, admin);
        return "redirect:/emergencies/" + id;
    }

    @PostMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'SECURITY_OFFICER')")
    public String updateStatus(
            @PathVariable Long id,
            @RequestParam EmergencyStatus status,
            @RequestParam(required = false, defaultValue = "") String noteText,
            @AuthenticationPrincipal UserDetails principal) {
        User actor = userService.getByEmail(principal.getUsername());
        emergencyService.updateStatus(id, status, noteText, actor);
        return "redirect:/emergencies/" + id;
    }

    @PostMapping("/{id}/delete")
    @PreAuthorize("hasRole('ADMIN')")
    public String deleteEmergency(@PathVariable Long id) {
        emergencyRepository.deleteById(id);
        return "redirect:/emergencies";
    }

    @GetMapping("/export/csv")
    @PreAuthorize("hasAnyRole('ADMIN', 'SECURITY_OFFICER')")
    public ResponseEntity<byte[]> exportCsv() {
        String csv = emergencyService.exportEmergenciesToCsv(emergencyService.findAll());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=campus-emergencies.csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv.getBytes());
    }
}
