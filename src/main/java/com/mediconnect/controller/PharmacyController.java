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
@RequestMapping("/api/pharmacy")
public class PharmacyController {
    
    @Autowired
    private AuthService authService;
    
    @Autowired
    private PharmacyService pharmacyService;
    
    @Autowired
    private InventoryService inventoryService;
    
    @Autowired
    private PrescriptionService prescriptionService;
    
    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard(HttpSession session) {
        Optional<User> userOpt = authService.getCurrentUser(session);
        if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PHARMACY) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        
        Optional<Pharmacy> pharmacyOpt = pharmacyService.findByUserId(userOpt.get().getId());
        if (pharmacyOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Pharmacy profile not found"));
        }
        
        Pharmacy pharmacy = pharmacyOpt.get();
        List<Prescription> pendingPrescriptions = prescriptionService.findByPharmacyIdAndStatus(
            pharmacy.getId(), Prescription.PrescriptionStatus.PENDING);
        List<InventoryItem> inventory = inventoryService.findByPharmacyId(pharmacy.getId());
        List<InventoryItem> lowStockItems = inventoryService.findLowStockByPharmacyId(pharmacy.getId());
        
        Map<String, Object> dashboard = new HashMap<>();
        dashboard.put("pharmacy", pharmacy);
        dashboard.put("pendingPrescriptions", pendingPrescriptions);
        dashboard.put("totalInventoryItems", inventory.size());
        dashboard.put("lowStockItems", lowStockItems);
        dashboard.put("totalPrescriptions", prescriptionService.findByPharmacyId(pharmacy.getId()).size());
        
        return ResponseEntity.ok(dashboard);
    }
    
    @PostMapping("/inventory")
    public ResponseEntity<?> addInventoryItem(@RequestBody Map<String, Object> request, HttpSession session) {
        try {
            Optional<User> userOpt = authService.getCurrentUser(session);
            if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PHARMACY) {
                return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
            }
            
            Optional<Pharmacy> pharmacyOpt = pharmacyService.findByUserId(userOpt.get().getId());
            if (pharmacyOpt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Pharmacy profile not found"));
            }
            
            // Implementation would parse request and create inventory item
            return ResponseEntity.ok(Map.of("message", "Inventory item added successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
    
    @PutMapping("/prescriptions/{id}/status")
    public ResponseEntity<?> updatePrescriptionStatus(@PathVariable String id, 
                                                     @RequestBody Map<String, String> request, 
                                                     HttpSession session) {
        try {
            Optional<User> userOpt = authService.getCurrentUser(session);
            if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PHARMACY) {
                return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
            }
            
            UUID prescriptionId = UUID.fromString(id);
            Prescription.PrescriptionStatus status = Prescription.PrescriptionStatus.valueOf(request.get("status"));
            
            prescriptionService.updatePrescriptionStatus(prescriptionId, status);
            
            return ResponseEntity.ok(Map.of("message", "Prescription status updated successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
    
    @PostMapping("/prescriptions")
    public ResponseEntity<?> createPrescription(@RequestBody Map<String, Object> request, HttpSession session) {
        try {
            Optional<User> userOpt = authService.getCurrentUser(session);
            if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PHARMACY) {
                return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
            }
            
            // Implementation would parse request and create prescription on behalf of doctor
            return ResponseEntity.ok(Map.of("message", "Prescription created successfully"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
    
    @GetMapping("/prescriptions")
    public ResponseEntity<?> getAllPrescriptions(HttpSession session) {
        Optional<User> userOpt = authService.getCurrentUser(session);
        if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PHARMACY) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        
        Optional<Pharmacy> pharmacyOpt = pharmacyService.findByUserId(userOpt.get().getId());
        if (pharmacyOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Pharmacy profile not found"));
        }
        
        List<Prescription> prescriptions = prescriptionService.findByPharmacyId(pharmacyOpt.get().getId());
        
        // Build safe DTOs
        List<Map<String, Object>> prescriptionDtos = prescriptions.stream().map(p -> {
            Map<String, Object> dto = new HashMap<>();
            dto.put("id", p.getId().toString());
            dto.put("status", p.getStatus().toString());
            dto.put("createdAt", p.getCreatedAt().toString());
            dto.put("instructions", p.getInstructions());
            
            // Patient info
            if (p.getPatient() != null && p.getPatient().getUser() != null) {
                Map<String, Object> patientInfo = new HashMap<>();
                patientInfo.put("name", p.getPatient().getUser().getFirstName() + " " + p.getPatient().getUser().getLastName());
                patientInfo.put("phone", p.getPatient().getPhone());
                dto.put("patient", patientInfo);
            }
            
            // Doctor info
            if (p.getDoctor() != null && p.getDoctor().getUser() != null) {
                Map<String, Object> doctorInfo = new HashMap<>();
                doctorInfo.put("name", "Dr. " + p.getDoctor().getUser().getFirstName() + " " + p.getDoctor().getUser().getLastName());
                doctorInfo.put("specialization", p.getDoctor().getSpecialization());
                dto.put("doctor", doctorInfo);
            }
            
            dto.put("medicationCount", p.getMedications() != null ? p.getMedications().size() : 0);
            return dto;
        }).toList();
        
        return ResponseEntity.ok(prescriptionDtos);
    }
    
    @GetMapping("/prescriptions/{id}")
    public ResponseEntity<?> getPrescriptionDetail(@PathVariable String id, HttpSession session) {
        try {
            Optional<User> userOpt = authService.getCurrentUser(session);
            if (userOpt.isEmpty() || userOpt.get().getRole() != User.Role.PHARMACY) {
                return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
            }
            
            Optional<Prescription> prescriptionOpt = prescriptionService.findById(UUID.fromString(id));
            if (prescriptionOpt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Prescription not found"));
            }
            
            Prescription prescription = prescriptionOpt.get();
            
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
}
