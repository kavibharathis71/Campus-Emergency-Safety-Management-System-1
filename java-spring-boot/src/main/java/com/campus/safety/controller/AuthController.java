package com.campus.safety.controller;

import com.campus.safety.model.Role;
import com.campus.safety.service.UserService;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
public class AuthController {

    private final UserService userService;

    public AuthController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/login")
    public String loginPage() {
        return "login";
    }

    @GetMapping("/register")
    public String registerPage() {
        return "register";
    }

    @PostMapping("/register")
    public String registerUser(
            @RequestParam String fullName,
            @RequestParam String email,
            @RequestParam String password,
            @RequestParam(defaultValue = "STUDENT") String role,
            @RequestParam(defaultValue = "Student") String personType,
            @RequestParam String phone,
            @RequestParam String department,
            @RequestParam String academicId,
            @RequestParam(required = false, defaultValue = "") String yearOfStudy,
            @RequestParam(required = false, defaultValue = "Student") String designation,
            Model model) {
        try {
            Role parsedRole = "SECURITY_OFFICER".equalsIgnoreCase(role) ? Role.SECURITY_OFFICER : Role.STUDENT;
            userService.registerUser(fullName, email, password, parsedRole, personType,
                    phone, department, academicId, yearOfStudy, designation);
            return "redirect:/login?registered";
        } catch (IllegalArgumentException ex) {
            model.addAttribute("error", ex.getMessage());
            return "register";
        }
    }
}
