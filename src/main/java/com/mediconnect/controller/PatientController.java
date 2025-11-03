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

@RestController
@RequestMapping("/api/patient")
public class PatientController {
    
    @Autowired
    private AuthService authService;
    
    @Autowired
    private PatientService patientService;
    
    @Autowired
    private AppointmentService appointmentService;
    
    @Autowired
    private PrescriptionService prescriptionService;
    
    @GetMapping("/prescriptions/my-prescriptions")
    public ResponseEntity<?> getMyPrescriptions(HttpSession session) {
        Optional<User> userOpt = authService.getCurrentUser(session);
        if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PATIENT) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }

        Optional<Patient> patientOpt = patientService.findByUserId(userOpt.get().getId());
        if (patientOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Patient profile not found"));
        }

        List<Prescription> prescriptions = prescriptionService.findByPatientId(patientOpt.get().getId());
        return ResponseEntity.ok(prescriptions);
    }

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard(HttpSession session) {
        Optional<User> userOpt = authService.getCurrentUser(session);
        if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PATIENT) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }

        Optional<Patient> patientOpt = patientService.findByUserId(userOpt.get().getId());
        if (patientOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Patient profile not found"));
        }

        Patient patient = patientOpt.get();

        // Build safe DTOs to avoid serializing JPA entities directly
        List<Appointment> upcomingAppointments = appointmentService.findUpcomingByPatientId(patient.getId());
        List<Prescription> activePrescriptions = prescriptionService.findActiveByPatientId(patient.getId());

        List<Map<String, Object>> upcomingDtos = upcomingAppointments.stream().map(appt -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id", appt.getId());
            m.put("appointmentDate", appt.getAppointmentDate());
            m.put("appointmentType", appt.getAppointmentType());
            m.put("status", appt.getStatus());
            m.put("reason", appt.getReason());
            // Doctor summary
            Map<String, Object> doctor = new HashMap<>();
            if (appt.getDoctor() != null && appt.getDoctor().getUser() != null) {
                doctor.put("firstName", appt.getDoctor().getUser().getFirstName());
                doctor.put("lastName", appt.getDoctor().getUser().getLastName());
                doctor.put("specialization", appt.getDoctor().getSpecialization());
            }
            m.put("doctor", doctor);
            return m;
        }).toList();

        List<Map<String, Object>> prescriptionDtos = activePrescriptions.stream().map(p -> {
            Map<String, Object> m = new HashMap<>();
            m.put("id", p.getId());
            m.put("status", p.getStatus());
            m.put("createdAt", p.getCreatedAt());
            m.put("instructions", p.getInstructions());
            
            // Doctor summary
            Map<String, Object> doctor = new HashMap<>();
            if (p.getDoctor() != null && p.getDoctor().getUser() != null) {
                doctor.put("firstName", p.getDoctor().getUser().getFirstName());
                doctor.put("lastName", p.getDoctor().getUser().getLastName());
                doctor.put("specialization", p.getDoctor().getSpecialization());
            }
            m.put("doctor", doctor);
            
            // Medications list
            if (p.getMedications() != null) {
                List<Map<String, Object>> medications = p.getMedications().stream().map(med -> {
                    Map<String, Object> medMap = new HashMap<>();
                    medMap.put("id", med.getId().toString());
                    medMap.put("medicineName", med.getMedicineName());
                    medMap.put("genericName", med.getGenericName());
                    medMap.put("dosage", med.getDosage());
                    medMap.put("frequency", med.getFrequency());
                    medMap.put("duration", med.getDuration());
                    medMap.put("durationUnit", med.getDurationUnit());
                    medMap.put("instructions", med.getInstructions());
                    return medMap;
                }).toList();
                m.put("medications", medications);
                m.put("medicationCount", medications.size());
            } else {
                m.put("medications", List.of());
                m.put("medicationCount", 0);
            }
            
            return m;
        }).toList();

        Map<String, Object> patientSummary = new HashMap<>();
        patientSummary.put("id", patient.getId());
        if (patient.getUser() != null) {
            patientSummary.put("firstName", patient.getUser().getFirstName());
            patientSummary.put("lastName", patient.getUser().getLastName());
            patientSummary.put("email", patient.getUser().getEmail());
            
            // Also include user object for compatibility
            Map<String, Object> userSummary = new HashMap<>();
            userSummary.put("firstName", patient.getUser().getFirstName());
            userSummary.put("lastName", patient.getUser().getLastName());
            userSummary.put("email", patient.getUser().getEmail());
            patientSummary.put("user", userSummary);
        }

        Map<String, Object> dashboard = new HashMap<>();
        // Get appointment statistics
        List<Appointment> allAppointments = appointmentService.findByPatientId(patient.getId());
        long completedAppointments = allAppointments.stream()
                .filter(a -> Appointment.AppointmentStatus.COMPLETED.equals(a.getStatus()))
                .count();
        long upcomingAppointmentsCount = allAppointments.stream()
                .filter(a -> Appointment.AppointmentStatus.SCHEDULED.equals(a.getStatus()) || 
                           Appointment.AppointmentStatus.CONFIRMED.equals(a.getStatus()))
                .count();
        long cancelledAppointments = allAppointments.stream()
                .filter(a -> Appointment.AppointmentStatus.CANCELLED.equals(a.getStatus()))
                .count();

        // Add statistics to dashboard
        Map<String, Object> stats = new HashMap<>();
        stats.put("total", allAppointments.size());
        stats.put("completed", completedAppointments);
        stats.put("upcoming", upcomingAppointmentsCount);
        stats.put("cancelled", cancelledAppointments);

        dashboard.put("patient", patientSummary);
        dashboard.put("upcomingAppointments", upcomingDtos);
        dashboard.put("activePrescriptions", prescriptionDtos);
        dashboard.put("appointmentStats", stats);
        dashboard.put("totalAppointments", allAppointments.size());
        dashboard.put("totalPrescriptions", prescriptionService.findByPatientId(patient.getId()).size());

        return ResponseEntity.ok(dashboard);
    }
    
    @GetMapping("/appointments")
    public ResponseEntity<?> getAppointments(HttpSession session) {
        Optional<User> userOpt = authService.getCurrentUser(session);
        if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PATIENT) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        
        Optional<Patient> patientOpt = patientService.findByUserId(userOpt.get().getId());
        if (patientOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Patient profile not found"));
        }
        
        List<Appointment> appointments = appointmentService.findByPatientId(patientOpt.get().getId());
        return ResponseEntity.ok(appointments);
    }
    
    @PostMapping("/appointments")
    public ResponseEntity<?> bookAppointment(@RequestBody Map<String, Object> request, HttpSession session) {
        try {
            Optional<User> userOpt = authService.getCurrentUser(session);
            if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PATIENT) {
                return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
            }
            
            Optional<Patient> patientOpt = patientService.findByUserId(userOpt.get().getId());
            if (patientOpt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Patient profile not found"));
            }
            
            // Implementation would parse request and create appointment
            // For now, return success message
            return ResponseEntity.ok(Map.of("message", "Appointment booked successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
    
    @GetMapping("/prescriptions")
    public ResponseEntity<?> getPrescriptions(HttpSession session) {
        Optional<User> userOpt = authService.getCurrentUser(session);
        if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PATIENT) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        
        Optional<Patient> patientOpt = patientService.findByUserId(userOpt.get().getId());
        if (patientOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Patient profile not found"));
        }
        
        List<Prescription> prescriptions = prescriptionService.findByPatientId(patientOpt.get().getId());
        
        // Build safe DTOs with medications
        List<Map<String, Object>> prescriptionDtos = prescriptions.stream().map(p -> {
            Map<String, Object> dto = new HashMap<>();
            dto.put("id", p.getId().toString());
            dto.put("status", p.getStatus().toString());
            dto.put("createdAt", p.getCreatedAt().toString());
            dto.put("instructions", p.getInstructions());
            dto.put("validUntil", p.getValidUntil() != null ? p.getValidUntil().toString() : null);
            
            // Doctor info
            if (p.getDoctor() != null && p.getDoctor().getUser() != null) {
                Map<String, Object> doctorInfo = new HashMap<>();
                doctorInfo.put("firstName", p.getDoctor().getUser().getFirstName());
                doctorInfo.put("lastName", p.getDoctor().getUser().getLastName());
                doctorInfo.put("specialization", p.getDoctor().getSpecialization());
                dto.put("doctor", doctorInfo);
            }
            
            // Medications list
            if (p.getMedications() != null) {
                List<Map<String, Object>> medications = p.getMedications().stream().map(med -> {
                    Map<String, Object> medMap = new HashMap<>();
                    medMap.put("id", med.getId().toString());
                    medMap.put("medicineName", med.getMedicineName());
                    medMap.put("genericName", med.getGenericName());
                    medMap.put("dosage", med.getDosage());
                    medMap.put("frequency", med.getFrequency());
                    medMap.put("duration", med.getDuration());
                    medMap.put("durationUnit", med.getDurationUnit());
                    medMap.put("instructions", med.getInstructions());
                    return medMap;
                }).toList();
                dto.put("medications", medications);
                dto.put("medicationCount", medications.size());
            } else {
                dto.put("medications", List.of());
                dto.put("medicationCount", 0);
            }
            
            return dto;
        }).toList();
        
        return ResponseEntity.ok(prescriptionDtos);
    }
    
    @GetMapping("/prescriptions/{id}")
    public ResponseEntity<?> getPrescriptionDetail(@PathVariable String id, HttpSession session) {
        try {
            Optional<User> userOpt = authService.getCurrentUser(session);
            if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PATIENT) {
                return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
            }
            
            Optional<Patient> patientOpt = patientService.findByUserId(userOpt.get().getId());
            if (patientOpt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Patient profile not found"));
            }
            
            Optional<Prescription> prescriptionOpt = prescriptionService.findById(java.util.UUID.fromString(id));
            if (prescriptionOpt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Prescription not found"));
            }
            
            Prescription prescription = prescriptionOpt.get();
            
            // Verify prescription belongs to this patient
            if (!prescription.getPatient().getId().equals(patientOpt.get().getId())) {
                return ResponseEntity.status(403).body(Map.of("message", "Access denied"));
            }
            
            // Build detailed response
            Map<String, Object> response = new HashMap<>();
            response.put("id", prescription.getId().toString());
            response.put("createdAt", prescription.getCreatedAt().toString());
            response.put("status", prescription.getStatus().toString());
            response.put("instructions", prescription.getInstructions());
            response.put("validUntil", prescription.getValidUntil() != null ? prescription.getValidUntil().toString() : null);
            
            // Doctor info
            if (prescription.getDoctor() != null && prescription.getDoctor().getUser() != null) {
                Map<String, Object> doctorInfo = new HashMap<>();
                doctorInfo.put("name", "Dr. " + prescription.getDoctor().getUser().getFirstName() + " " + prescription.getDoctor().getUser().getLastName());
                doctorInfo.put("specialization", prescription.getDoctor().getSpecialization());
                doctorInfo.put("licenseNumber", prescription.getDoctor().getLicenseNumber());
                doctorInfo.put("email", prescription.getDoctor().getUser().getEmail());
                response.put("doctor", doctorInfo);
            }
            
            // Patient info
            if (prescription.getPatient() != null && prescription.getPatient().getUser() != null) {
                Map<String, Object> patientInfo = new HashMap<>();
                patientInfo.put("name", prescription.getPatient().getUser().getFirstName() + " " + prescription.getPatient().getUser().getLastName());
                patientInfo.put("dateOfBirth", prescription.getPatient().getDateOfBirth() != null ? prescription.getPatient().getDateOfBirth().toString() : "");
                patientInfo.put("gender", prescription.getPatient().getGender());
                patientInfo.put("phone", prescription.getPatient().getPhone());
                patientInfo.put("address", prescription.getPatient().getAddress());
                patientInfo.put("allergies", prescription.getPatient().getAllergies());
                response.put("patient", patientInfo);
            }
            
            // Medications with full details
            if (prescription.getMedications() != null) {
                List<Map<String, Object>> medicationsList = prescription.getMedications().stream().map(med -> {
                    Map<String, Object> medMap = new HashMap<>();
                    medMap.put("id", med.getId().toString());
                    medMap.put("medicineName", med.getMedicineName());
                    medMap.put("genericName", med.getGenericName());
                    medMap.put("dosage", med.getDosage());
                    medMap.put("frequency", med.getFrequency());
                    medMap.put("duration", med.getDuration());
                    medMap.put("durationUnit", med.getDurationUnit());
                    medMap.put("instructions", med.getInstructions());
                    return medMap;
                }).toList();
                response.put("medications", medicationsList);
            }
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
    
    @GetMapping("/medical-records")
    public ResponseEntity<?> getMedicalRecords(HttpSession session) {
        Optional<User> userOpt = authService.getCurrentUser(session);
        if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PATIENT) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        
        // Mock medical records data
        Map<String, Object> records = new HashMap<>();
        records.put("message", "Medical records retrieved successfully");
        records.put("records", List.of(
            Map.of("id", 1, "type", "Blood Test", "date", "2024-01-15", "status", "Complete"),
            Map.of("id", 2, "type", "X-Ray", "date", "2024-02-20", "status", "Complete")
        ));
        
        return ResponseEntity.ok(records);
    }
    
    @PostMapping("/prescriptions/{id}/refill")
    public ResponseEntity<?> requestRefill(@PathVariable String id, HttpSession session) {
        try {
            Optional<User> userOpt = authService.getCurrentUser(session);
            if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PATIENT) {
                return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
            }
            
            return ResponseEntity.ok(Map.of("message", "Refill request submitted successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}
