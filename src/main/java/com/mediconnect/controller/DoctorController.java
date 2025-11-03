package com.mediconnect.controller;

import com.mediconnect.entity.*;
import com.mediconnect.service.*;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/doctor")
public class DoctorController {
    
    @Autowired
    private AuthService authService;
    
    @Autowired
    private DoctorService doctorService;
    
    @Autowired
    private AppointmentService appointmentService;
    
    @Autowired
    private PrescriptionService prescriptionService;
    
    @Autowired
    private PatientService patientService;
    
    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard(HttpSession session) {
        Optional<User> userOpt = authService.getCurrentUser(session);
        if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.DOCTOR) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        
        Optional<Doctor> doctorOpt = doctorService.findByUserId(userOpt.get().getId());
        if (doctorOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Doctor profile not found"));
        }
        
        Doctor doctor = doctorOpt.get();
        List<Appointment> todayAppointments = appointmentService.findTodayAppointmentsByDoctorId(doctor.getId());
        List<Appointment> upcomingAppointments = appointmentService.findUpcomingByDoctorId(doctor.getId());
        List<Patient> patients = patientService.findByDoctorId(doctor.getId());
        
        // Get all appointments for statistics
        List<Appointment> allAppointments = appointmentService.findByDoctorId(doctor.getId());
        long completedAppointments = allAppointments.stream()
                .filter(a -> "COMPLETED".equals(a.getStatus()))
                .count();
        long pendingAppointments = allAppointments.stream()
                .filter(a -> "PENDING".equals(a.getStatus()) || "CONFIRMED".equals(a.getStatus()))
                .count();
        long cancelledAppointments = allAppointments.stream()
                .filter(a -> "CANCELLED".equals(a.getStatus()))
                .count();

        Map<String, Object> dashboard = new HashMap<>();
        
        // Create a simplified doctor object to avoid circular references
        Map<String, Object> doctorInfo = new HashMap<>();
        doctorInfo.put("id", doctor.getId().toString());
        doctorInfo.put("licenseNumber", doctor.getLicenseNumber());
        doctorInfo.put("specialization", doctor.getSpecialization());
        doctorInfo.put("experience", doctor.getExperience());
        
        // Add user information
        if (doctor.getUser() != null) {
            Map<String, Object> userInfo = new HashMap<>();
            userInfo.put("firstName", doctor.getUser().getFirstName());
            userInfo.put("lastName", doctor.getUser().getLastName());
            userInfo.put("email", doctor.getUser().getEmail());
            doctorInfo.put("user", userInfo);
        }
        
        dashboard.put("doctor", doctorInfo);
        
        // Simplify appointments to avoid circular references
        List<Map<String, Object>> simplifiedTodayAppointments = todayAppointments.stream()
            .map(this::simplifyAppointment)
            .collect(java.util.stream.Collectors.toList());
        
        List<Map<String, Object>> simplifiedUpcomingAppointments = upcomingAppointments.stream()
            .map(this::simplifyAppointment)
            .collect(java.util.stream.Collectors.toList());
        
        dashboard.put("todayAppointments", simplifiedTodayAppointments);
        dashboard.put("upcomingAppointments", simplifiedUpcomingAppointments);
        dashboard.put("totalPatients", patients.size());
        dashboard.put("totalAppointments", allAppointments.size());

        // Add stats object that frontend expects
        Map<String, Object> stats = new HashMap<>();
        stats.put("todayPatients", todayAppointments.size());
        stats.put("completedAppointments", completedAppointments);
        stats.put("pendingAppointments", pendingAppointments);
        stats.put("cancelledAppointments", cancelledAppointments);
        stats.put("totalPrescriptions", prescriptionService.countByDoctorId(doctor.getId()));

        dashboard.put("stats", stats);
        
        return ResponseEntity.ok(dashboard);
    }

    @GetMapping("/patients")
    public ResponseEntity<?> getPatients(HttpSession session) {
        Optional<User> userOpt = authService.getCurrentUser(session);
        if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.DOCTOR) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        
        Optional<Doctor> doctorOpt = doctorService.findByUserId(userOpt.get().getId());
        if (doctorOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Doctor profile not found"));
        }
        
        List<Patient> patients = patientService.findByDoctorId(doctorOpt.get().getId());
        return ResponseEntity.ok(patients);
    }
    
    @PostMapping("/prescriptions/create")
    public ResponseEntity<?> createPrescription(@RequestBody PrescriptionRequest request, HttpSession session) {
        try {
            Optional<User> userOpt = authService.getCurrentUser(session);
            if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.DOCTOR) {
                return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
            }
            
            Optional<Doctor> doctorOpt = doctorService.findByUserId(userOpt.get().getId());
            if (doctorOpt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Doctor profile not found"));
            }
            
            Doctor doctor = doctorOpt.get();
            
            // Get patient
            Optional<Patient> patientOpt = patientService.findById(UUID.fromString(request.getPatientId()));
            if (patientOpt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Patient not found"));
            }
            
            // Get appointment if provided
            Appointment appointment = null;
            if (request.getAppointmentId() != null && !request.getAppointmentId().isEmpty()) {
                Optional<Appointment> appointmentOpt = appointmentService.findById(UUID.fromString(request.getAppointmentId()));
                if (appointmentOpt.isPresent()) {
                    appointment = appointmentOpt.get();
                }
            }
            
            // Create prescription
            Prescription prescription = prescriptionService.createPrescription(
                patientOpt.get(),
                doctor,
                appointment,
                request.getMedications(),
                request.getNotes()
            );
            
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Prescription created successfully");
            response.put("prescriptionId", prescription.getId().toString());
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }
    
    @GetMapping("/prescriptions")
    public ResponseEntity<?> getDoctorPrescriptions(HttpSession session) {
        try {
            Optional<User> userOpt = authService.getCurrentUser(session);
            if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.DOCTOR) {
                return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
            }
            
            Optional<Doctor> doctorOpt = doctorService.findByUserId(userOpt.get().getId());
            if (doctorOpt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Doctor profile not found"));
            }
            
            List<Prescription> prescriptions = prescriptionService.findByDoctorId(doctorOpt.get().getId());
            return ResponseEntity.ok(prescriptions);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
    
    // DTO for prescription creation
    public static class PrescriptionRequest {
        private String patientId;
        private String appointmentId;
        private List<MedicationItem> medications;
        private String notes;
        
        public String getPatientId() { return patientId; }
        public void setPatientId(String patientId) { this.patientId = patientId; }
        
        public String getAppointmentId() { return appointmentId; }
        public void setAppointmentId(String appointmentId) { this.appointmentId = appointmentId; }
        
        public List<MedicationItem> getMedications() { return medications; }
        public void setMedications(List<MedicationItem> medications) { this.medications = medications; }
        
        public String getNotes() { return notes; }
        public void setNotes(String notes) { this.notes = notes; }
    }
    
    public static class MedicationItem {
        private String name;
        private String dosage;
        private String frequency;
        private Integer duration;
        private String instructions;
        
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        
        public String getDosage() { return dosage; }
        public void setDosage(String dosage) { this.dosage = dosage; }
        
        public String getFrequency() { return frequency; }
        public void setFrequency(String frequency) { this.frequency = frequency; }
        
        public Integer getDuration() { return duration; }
        public void setDuration(Integer duration) { this.duration = duration; }
        
        public String getInstructions() { return instructions; }
        public void setInstructions(String instructions) { this.instructions = instructions; }
    }
    
    @PutMapping("/appointment-limit")
    public ResponseEntity<?> updateAppointmentLimit(@RequestBody Map<String, Integer> request, HttpSession session) {
        try {
            Optional<User> userOpt = authService.getCurrentUser(session);
            if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.DOCTOR) {
                return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
            }
            
            Optional<Doctor> doctorOpt = doctorService.findByUserId(userOpt.get().getId());
            if (doctorOpt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Doctor profile not found"));
            }
            
            Doctor doctor = doctorOpt.get();
            doctor.setDailyAppointmentLimit(request.get("limit"));
            doctorService.updateDoctor(doctor);
            
            return ResponseEntity.ok(Map.of("message", "Appointment limit updated successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
    
    @GetMapping("/{doctorId}/availability")
    public ResponseEntity<?> checkAvailability(@PathVariable String doctorId, @RequestParam String date) {
        try {
            UUID doctorUuid = UUID.fromString(doctorId);
            boolean available = appointmentService.canBookAppointment(doctorUuid, java.time.LocalDate.parse(date));
            
            Map<String, Object> response = new HashMap<>();
            response.put("available", available);
            response.put("date", date);
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
    
    // Helper method to simplify appointment objects
    private Map<String, Object> simplifyAppointment(Appointment appointment) {
        Map<String, Object> simplified = new HashMap<>();
        simplified.put("id", appointment.getId().toString());
        simplified.put("appointmentDate", appointment.getAppointmentDate().toString());
        simplified.put("appointmentType", appointment.getAppointmentType().toString());
        simplified.put("status", appointment.getStatus().toString());
        simplified.put("reason", appointment.getReason());
        simplified.put("notes", appointment.getNotes());
        simplified.put("diagnosis", appointment.getDiagnosis());
        simplified.put("treatmentPlan", appointment.getTreatmentPlan());
        
        // Add patient info
        if (appointment.getPatient() != null) {
            Map<String, Object> patientInfo = new HashMap<>();
            patientInfo.put("id", appointment.getPatient().getId().toString());
            patientInfo.put("phone", appointment.getPatient().getPhone());
            
            if (appointment.getPatient().getUser() != null) {
                Map<String, Object> patientUser = new HashMap<>();
                patientUser.put("firstName", appointment.getPatient().getUser().getFirstName());
                patientUser.put("lastName", appointment.getPatient().getUser().getLastName());
                patientUser.put("email", appointment.getPatient().getUser().getEmail());
                patientInfo.put("user", patientUser);
            }
            
            simplified.put("patient", patientInfo);
            simplified.put("patientId", appointment.getPatient().getId().toString());
        }
        
        return simplified;
    }
}
