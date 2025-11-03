// MediConnect Frontend Application
class MediConnectApp {
    constructor() {
        this.currentUser = null;
        this.currentPage = 'landing';
        this.init();
    }

    init() {
        this.checkAuthStatus();
        this.setupEventListeners();
    }

    // Authentication Methods
    async checkAuthStatus() {
        try {
            const response = await fetch('/api/auth/user', {
                credentials: 'include'
            });

            if (response.ok) {
                const user = await response.json();
                this.currentUser = user;
                this.updateNavigation(true);
                this.showDashboard(user.role);
                
                // Initialize chatbot if user is logged in
                if (typeof initializeChatbot === 'function') {
                    setTimeout(() => initializeChatbot(), 500);
                }
            } else {
                this.updateNavigation(false);
                this.showPage('landing');
            }
        } catch (error) {
            console.error('Auth check failed:', error);
            this.updateNavigation(false);
            this.showPage('landing');
        }
    }

    async login(email, password) {
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                this.currentUser = data.user;
                this.updateNavigation(true);
                this.showDashboard(data.user.role);
                
                // Initialize chatbot after login
                if (typeof initializeChatbot === 'function') {
                    initializeChatbot();
                }
                
                this.showToast('Login successful!', 'success');
                return true;
            } else {
                this.showToast(data.message || 'Login failed', 'error');
                return false;
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showToast('Login failed. Please try again.', 'error');
            return false;
        }
    }

    async register(formData) {
        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (response.ok) {
                this.currentUser = data.user;
                this.updateNavigation(true);
                this.showDashboard(data.user.role);
                
                // Initialize chatbot after registration
                if (typeof initializeChatbot === 'function') {
                    initializeChatbot();
                }
                
                this.showToast('Registration successful!', 'success');
                return true;
            } else {
                this.showToast(data.message || 'Registration failed', 'error');
                return false;
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showToast('Registration failed. Please try again.', 'error');
            return false;
        }
    }

    async logout() {
        try {
            await fetch('/api/auth/logout', {
                method: 'POST',
                credentials: 'include'
            });

            this.currentUser = null;
            this.updateNavigation(false);
            this.showPage('landing');

            // Destroy chatbot when user logs out
            if (typeof destroyChatbot === 'function') {
                destroyChatbot();
            }

            this.showToast('Logged out successfully', 'success');
        } catch (error) {
            console.error('Logout error:', error);
            this.showToast('Logout failed', 'error');
        }
    }

    // Dashboard Methods - ENHANCED DATA LOADING
    async loadPatientDashboard() {
        try {
            console.log('Loading patient dashboard...');

            // Load comprehensive dashboard data
            const response = await fetch('/api/patient/dashboard', {
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                console.log('Patient dashboard data:', data);
                this.populatePatientDashboard(data);

                // Load additional data for different sections
                await this.loadPatientAdditionalData();
            } else {
                console.error('Failed to load patient dashboard:', response.status);
                this.showToast('Failed to load dashboard data', 'error');
                // Show empty state
                this.populatePatientDashboard({});
            }
        } catch (error) {
            console.error('Patient dashboard load error:', error);
            this.showToast('Failed to load dashboard. Please try again.', 'error');
            // Show empty state
            this.populatePatientDashboard({});
        }
    }

    async loadPatientAdditionalData() {
        try {
            // Load appointments
            const appointmentsResp = await fetch('/api/appointments/my-appointments', {
                credentials: 'include'
            });

            if (appointmentsResp.ok) {
                const appointments = await appointmentsResp.json();
                this.renderPatientAppointments(appointments);
                this.renderPatientUpcomingAppointments(appointments);
            }

            // Load prescriptions
            const prescriptionsResp = await fetch('/api/patient/prescriptions/my-prescriptions', {
                credentials: 'include'
            });

            if (prescriptionsResp.ok) {
                const prescriptions = await prescriptionsResp.json();
                this.renderPatientPrescriptions(prescriptions);
            } else {
                const error = await prescriptionsResp.json().catch(() => ({}));
                console.error('Failed to load prescriptions:', error);
                this.showToast('Failed to load prescriptions', 'error');
            }
        } catch (error) {
            console.error('Error loading patient additional data:', error);
        }
    }

    async loadDoctorDashboard() {
        try {
            console.log('Loading doctor dashboard...');

            // Load comprehensive dashboard data
            const response = await fetch('/api/doctor/dashboard', {
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                console.log('Doctor dashboard data:', data);
                this.populateDoctorDashboard(data);

                // Load additional data
                await this.loadDoctorAdditionalData();
            } else {
                console.error('Failed to load doctor dashboard:', response.status);
                this.showToast('Failed to load dashboard data', 'error');
                // Show empty state
                this.populateDoctorDashboard({});
            }
        } catch (error) {
            console.error('Doctor dashboard load error:', error);
            this.showToast('Failed to load dashboard. Please try again.', 'error');
            // Show empty state
            this.populateDoctorDashboard({});
        }
    }

    async loadDoctorAdditionalData() {
        try {
            // Load all appointments for doctor
            const appointmentsResp = await fetch('/api/appointments/doctor/booked', {
                credentials: 'include'
            });

            if (appointmentsResp.ok) {
                const appointments = await appointmentsResp.json();
                this.renderDoctorAllAppointments(appointments);
            }

            // Load today's appointments specifically
            const todayResp = await fetch('/api/appointments/doctor/today', {
                credentials: 'include'
            });

            if (todayResp.ok) {
                const todayAppointments = await todayResp.json();
                this.renderDoctorTodayAppointments(todayAppointments);
            }
        } catch (error) {
            console.error('Error loading doctor additional data:', error);
        }
    }

    async loadPharmacyDashboard() {
        try {
            const response = await fetch('/api/pharmacy/dashboard', {
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                this.populatePharmacyDashboard(data);
            } else {
                this.showToast('Failed to load dashboard', 'error');
                // Show empty state
                this.populatePharmacyDashboard({});
            }
        } catch (error) {
            console.error('Dashboard load error:', error);
            this.showToast('Failed to load dashboard. Please try again.', 'error');
            // Show empty state
            this.populatePharmacyDashboard({});
        }
    }

    // Enhanced UI Population Methods
    populatePatientDashboard(data) {
        console.log('Patient dashboard data:', data);
        if (!data) return;

        // Update welcome message
        const patientNameEl = document.getElementById('patient-name');
        if (patientNameEl) {
            let patientName = 'Patient';

            if (data.patient) {
                console.log('Patient data:', data.patient);
                if (data.patient.firstName) {
                    patientName = data.patient.firstName;
                } else if (data.patient.user && data.patient.user.firstName) {
                    patientName = data.patient.user.firstName;
                }
            } else if (this.currentUser) {
                console.log('Using current user:', this.currentUser);
                patientName = this.currentUser.firstName || 'Patient';
            }

            console.log('Setting patient name to:', patientName);
            patientNameEl.textContent = patientName;
        }

        // Update stat cards with proper counts
        const stats = data.appointmentStats || {};
        const totalAppointments = data.appointments?.length || stats.total || 0;
        const upcomingCount = data.upcomingAppointments?.length || stats.upcoming || 0;
        const completedCount = stats.completed || 0;
        const prescriptionsCount = data.activePrescriptions?.length || data.totalPrescriptions || 0;

        this.updateStatElement('patient-appointments-count', totalAppointments);
        this.updateStatElement('patient-upcoming-count', upcomingCount);
        this.updateStatElement('patient-completed-count', completedCount);
        this.updateStatElement('patient-prescriptions-count', prescriptionsCount);

        // Update upcoming appointments
        const upcomingContainer = document.getElementById('patient-upcoming-appointments');
        if (upcomingContainer) {
            if (data.upcomingAppointments && data.upcomingAppointments.length > 0) {
                upcomingContainer.innerHTML = data.upcomingAppointments.map(appointment =>
                    this.createPatientAppointmentCard(appointment)
                ).join('');
            } else {
                upcomingContainer.innerHTML = this.createEmptyState('No upcoming appointments', 'fas fa-calendar-times');
            }
        }

        // Populate prescriptions from dashboard data if available
        const prescriptionsContainer = document.getElementById('patient-prescriptions');
        if (prescriptionsContainer) {
            if (data.activePrescriptions && data.activePrescriptions.length > 0) {
                prescriptionsContainer.innerHTML = data.activePrescriptions.map(prescription =>
                    this.createPrescriptionCard(prescription)
                ).join('');
            } else {
                prescriptionsContainer.innerHTML = this.createEmptyState('No active prescriptions', 'fas fa-prescription-bottle');
            }
        }
    }

    updateStatElement(id, value) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    }

    updateStatCard(cardId, value, icon, label, bgClass) {
        const card = document.getElementById(cardId);
        if (!card) return;

        card.innerHTML = `
            <div class="stat-card ${bgClass}">
                <i class="fas fa-${icon}"></i>
                <div class="stat-info">
                    <h3>${value}</h3>
                    <p>${label}</p>
                </div>
            </div>
        `;
    }

    populateDoctorDashboard(data) {
        if (!data) return;

        // Update welcome message
        const doctorNameEl = document.getElementById('doctor-name');
        if (doctorNameEl && data.doctor) {
            const lastName = data.doctor.user?.lastName || data.doctor.lastName || 'Doctor';
            doctorNameEl.textContent = lastName;
        }

        // Update stat cards using the correct IDs from HTML
        this.updateStatElement('doctor-today-appointments', data.todayAppointments?.length || 0);
        this.updateStatElement('doctor-patients-count', data.totalPatients || 0);
        this.updateStatElement('doctor-prescriptions-count', data.stats?.totalPrescriptions || 0);
        this.updateStatElement('doctor-pending-reviews', data.stats?.pendingAppointments || 0);
        this.updateStatElement('doctor-ai-insights', 0); // Placeholder for AI insights

        // Update today's appointments
        const todayContainer = document.getElementById('today-appointments');
        if (todayContainer) {
            if (data.todayAppointments && data.todayAppointments.length > 0) {
                todayContainer.innerHTML = data.todayAppointments.map(appointment =>
                    this.createDoctorAppointmentCard(appointment)
                ).join('');
            } else {
                todayContainer.innerHTML = this.createEmptyState('No appointments today', 'fas fa-calendar-check');
            }
        }

        // Update upcoming appointments
        const upcomingContainer = document.getElementById('upcoming-appointments');
        if (upcomingContainer) {
            if (data.upcomingAppointments && data.upcomingAppointments.length > 0) {
                upcomingContainer.innerHTML = data.upcomingAppointments.map(appointment =>
                    this.createDoctorAppointmentCard(appointment)
                ).join('');
            } else {
                upcomingContainer.innerHTML = this.createEmptyState('No upcoming appointments', 'fas fa-calendar-alt');
            }
        }
    }

    populatePharmacyDashboard(data) {
        if (!this.currentUser) return;

        const pharmacy = data.pharmacy || {};
        document.getElementById('pharmacy-name').textContent = pharmacy.pharmacyName || this.currentUser.pharmacyName || 'Pharmacy';

        // Update statistics
        document.getElementById('pharmacy-pending-prescriptions').textContent = data.pendingPrescriptionsCount || data.pendingPrescriptions?.length || 0;
        document.getElementById('pharmacy-inventory-count').textContent = data.totalInventoryItems || 0;

        // Populate pending prescriptions
        const prescriptionsContainer = document.getElementById('pharmacy-prescriptions');
        const pendingPrescriptions = data.pendingPrescriptions || [];
        if (pendingPrescriptions.length > 0) {
            prescriptionsContainer.innerHTML = pendingPrescriptions.map(prescription =>
                this.createPrescriptionCard(prescription, true)
            ).join('');
        } else {
            prescriptionsContainer.innerHTML = this.createEmptyState('No pending prescriptions', 'fas fa-prescription');
        }

        // Populate low stock items
        const lowStockContainer = document.getElementById('pharmacy-low-stock');
        const lowStockItems = data.lowStockItems || [];
        if (lowStockItems.length > 0) {
            lowStockContainer.innerHTML = lowStockItems.map(item =>
                this.createInventoryCard(item)
            ).join('');
        } else {
            lowStockContainer.innerHTML = this.createEmptyState('No low stock items', 'fas fa-boxes');
        }
    }

    // Enhanced Card Creation Methods
    createPatientAppointmentCard(appointment, showDetails = false) {
        const date = new Date(appointment.appointmentDate);
        const doctorName = appointment.doctor ?
            (appointment.doctor.user ?
                `Dr. ${appointment.doctor.user.firstName} ${appointment.doctor.user.lastName}` :
                appointment.doctor.firstName ?
                    `Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}` :
                    appointment.doctor.name || 'Unknown Doctor') :
            appointment.doctorName ?
                `Dr. ${appointment.doctorName}` :
                'Unknown Doctor';

        const specialization = appointment.doctor?.specialization || appointment.doctorSpecialization || 'General';
        const status = appointment.status || 'SCHEDULED';

        if (showDetails) {
            return `
                <div class="appointment-card">
                    <div class="appointment-info">
                        <h4>${doctorName}</h4>
                        <p><strong>Specialization:</strong> ${specialization}</p>
                        <p><strong>Date & Time:</strong> ${date.toLocaleString()}</p>
                        <p><strong>Type:</strong> ${appointment.appointmentType || 'IN_PERSON'}</p>
                        <p><strong>Reason:</strong> ${appointment.reason || 'Not specified'}</p>
                        <p><strong>Status:</strong> <span class="status ${status.toLowerCase()}">${this.getStatusDisplay(status)}</span></p>
                        ${appointment.notes ? `<p><strong>Notes:</strong> ${appointment.notes}</p>` : ''}
                        ${appointment.diagnosis ? `<p><strong>Diagnosis:</strong> ${appointment.diagnosis}</p>` : ''}
                        ${appointment.treatmentPlan ? `<p><strong>Treatment Plan:</strong> ${appointment.treatmentPlan}</p>` : ''}
                    </div>
                    <div class="appointment-actions">
                        ${status === 'SCHEDULED' ?
                    `<button onclick="app.cancelAppointment('${appointment.id}')" class="btn btn-danger btn-sm">Cancel</button>` :
                    ''}
                    </div>
                </div>
            `;
        }

        return `
            <div class="appointment-item">
                <h4>${doctorName}</h4>
                <p><i class="fas fa-calendar"></i> ${date.toLocaleDateString()}</p>
                <p><i class="fas fa-clock"></i> ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                <p><i class="fas fa-stethoscope"></i> ${specialization}</p>
                <p><i class="fas fa-info-circle"></i> ${appointment.reason || 'Consultation'}</p>
                <span class="status-badge status-${status.toLowerCase()}">${this.getStatusDisplay(status)}</span>
            </div>
        `;
    }

    createDoctorAppointmentCard(appointment) {
        const date = new Date(appointment.appointmentDate);
        const patientName = appointment.patient ?
            (appointment.patient.user ?
                `${appointment.patient.user.firstName} ${appointment.patient.user.lastName}` :
                appointment.patient.firstName ?
                    `${appointment.patient.firstName} ${appointment.patient.lastName}` :
                    appointment.patient.name || 'Unknown Patient') :
            appointment.patientName || 'Unknown Patient';

        const patientEmail = appointment.patient?.user?.email || appointment.patient?.email || appointment.patientEmail || 'Not available';
        const patientPhone = appointment.patient?.phone || appointment.patientPhone || 'Not available';
        const status = appointment.status || 'SCHEDULED';

        return `
            <div class="appointment-card">
                <div class="appointment-info">
                    <h4>Patient: ${patientName}</h4>
                    <div class="patient-details">
                        <p><strong>Email:</strong> ${patientEmail}</p>
                        <p><strong>Phone:</strong> ${patientPhone}</p>
                    </div>
                    <p><strong>Date & Time:</strong> ${date.toLocaleString()}</p>
                    <p><strong>Type:</strong> ${appointment.appointmentType || 'IN_PERSON'}</p>
                    <p><strong>Reason:</strong> ${appointment.reason || 'Not specified'}</p>
                    <p><strong>Status:</strong> <span class="status ${status.toLowerCase()}">${this.getStatusDisplay(status)}</span></p>
                </div>
                <div class="appointment-actions">
                    ${status === 'SCHEDULED' ?
                `<button onclick="app.updateAppointmentStatus('${appointment.id}', 'CONFIRMED')" class="btn btn-success btn-sm">Confirm</button>` :
                ''}
                    ${status === 'CONFIRMED' ?
                `<button onclick="app.updateAppointmentStatus('${appointment.id}', 'COMPLETED')" class="btn btn-primary btn-sm">Complete</button>` :
                ''}
                    ${(status === 'CONFIRMED' || status === 'SCHEDULED') && (appointment.patient || appointment.patientId) ?
                `<button onclick="openPrescriptionModal('${appointment.patient?.id || appointment.patientId}', '${patientName.replace(/'/g, "\\'")}', '${appointment.id}')" class="btn btn-prescription btn-sm">
                    <i class="fas fa-prescription"></i> Write Prescription
                </button>` :
                ''}
                    ${(status === 'SCHEDULED' || status === 'CONFIRMED') ?
                `<button onclick="app.updateAppointmentStatus('${appointment.id}', 'CANCELLED')" class="btn btn-danger btn-sm">Cancel</button>` :
                ''}
                </div>
            </div>
        `;
    }

    createPrescriptionCard(prescription, isPharmacy = false) {
        console.log('Creating prescription card for:', prescription);
        
        const date = new Date(prescription.createdAt || prescription.date || Date.now());
        const doctorName = prescription.doctor ?
            (prescription.doctor.user ?
                `Dr. ${prescription.doctor.user.firstName} ${prescription.doctor.user.lastName}` :
                prescription.doctor.firstName ?
                    `Dr. ${prescription.doctor.firstName} ${prescription.doctor.lastName}` :
                    prescription.doctor.name || 'Unknown Doctor') :
            prescription.doctorName ?
                `Dr. ${prescription.doctorName}` :
                'Unknown Doctor';

        const patientName = isPharmacy && prescription.patient ?
            (prescription.patient.user ?
                `${prescription.patient.user.firstName} ${prescription.patient.user.lastName}` :
                prescription.patient.firstName ?
                    `${prescription.patient.firstName} ${prescription.patient.lastName}` :
                    prescription.patient.name || 'Unknown Patient') :
            isPharmacy && prescription.patientName ?
                prescription.patientName : '';

        const medicationCount = prescription.medications ?
            prescription.medications.length :
            prescription.medicationCount || 0;

        console.log('Medications:', prescription.medications);
        console.log('Medication count:', medicationCount);

        const status = prescription.status || 'ACTIVE';

        // Build medications list HTML
        let medicationsHTML = '';
        if (prescription.medications && prescription.medications.length > 0) {
            console.log('Building medications HTML for', prescription.medications.length, 'medications');
            medicationsHTML = `
                <div class="medications-summary">
                    <h5><i class="fas fa-pills"></i> Prescribed Medications:</h5>
                    <ul class="medications-list-compact">
                        ${prescription.medications.map(med => `
                            <li>
                                <strong>${med.medicineName || 'N/A'}</strong>
                                ${med.dosage ? ` - ${med.dosage}` : ''}
                                ${med.frequency ? ` - ${med.frequency}` : ''}
                                ${med.duration ? ` for ${med.duration} ${med.durationUnit || 'days'}` : ''}
                            </li>
                        `).join('')}
                    </ul>
                </div>
            `;
        } else if (medicationCount === 0) {
            console.log('No medications found for this prescription');
            medicationsHTML = `
                <div class="medications-summary no-medications-msg">
                    <p><i class="fas fa-info-circle"></i> No medications prescribed yet. Click "View Details" for more information.</p>
                </div>
            `;
        }

        return `
            <div class="prescription-item">
                <div class="prescription-header">
                    <h4>Prescription #${prescription.id ? prescription.id.substring(0, 8) : 'N/A'}</h4>
                    <span class="status-badge status-${status.toLowerCase()}">${status}</span>
                </div>
                ${isPharmacy && patientName ? `<p><i class="fas fa-user"></i> ${patientName}</p>` : ''}
                <p><i class="fas fa-user-md"></i> ${doctorName}</p>
                <p><i class="fas fa-calendar"></i> ${date.toLocaleDateString()}</p>
                <p><i class="fas fa-pills"></i> ${medicationCount} medication${medicationCount !== 1 ? 's' : ''}</p>
                ${medicationsHTML}
                ${prescription.instructions ? `<div class="prescription-instructions"><strong>Instructions:</strong> ${prescription.instructions}</div>` : ''}
                <div class="prescription-actions">
                    <button onclick="viewPrescriptionDetails('${prescription.id}')" class="btn btn-primary btn-sm">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                    <button onclick="downloadPrescriptionPDF('${prescription.id}')" class="btn btn-secondary btn-sm">
                        <i class="fas fa-download"></i> Download PDF
                    </button>
                </div>
            </div>
        `;
    }

    createInventoryCard(item) {
        return `
            <div class="inventory-item">
                <h4>${item.medicineName || item.name || 'Unknown Medicine'}</h4>
                <p><i class="fas fa-boxes"></i> Stock: ${item.currentStock || item.quantity || 0}</p>
                <p><i class="fas fa-exclamation-triangle"></i> Min Level: ${item.minStockLevel || item.minQuantity || 0}</p>
                <p><i class="fas fa-dollar-sign"></i> Price: $${item.price || 0}</p>
                ${item.expiryDate ? `<p><i class="fas fa-calendar-times"></i> Expires: ${new Date(item.expiryDate).toLocaleDateString()}</p>` : ''}
            </div>
        `;
    }

    createEmptyState(message, icon) {
        return `
            <div class="empty-state">
                <i class="${icon}"></i>
                <h3>No Data Available</h3>
                <p>${message}</p>
            </div>
        `;
    }

    // Enhanced Rendering Methods for Additional Data
    renderPatientAppointments(appointments) {
        const container = document.getElementById('patient-appointments');
        if (!container) return;

        if (!appointments || appointments.length === 0) {
            container.innerHTML = this.createEmptyState('No appointments found', 'fas fa-calendar-times');
            return;
        }

        container.innerHTML = appointments.map(appointment =>
            this.createPatientAppointmentCard(appointment, true)
        ).join('');
    }

    renderPatientUpcomingAppointments(appointments) {
        const container = document.getElementById('patient-upcoming-appointments');
        if (!container) return;

        // Filter upcoming appointments (scheduled or confirmed, not completed or cancelled)
        const upcoming = appointments.filter(apt => {
            const isNotCompleted = apt.status !== 'COMPLETED' && apt.status !== 'CANCELLED';
            const isActive = apt.status === 'SCHEDULED' || apt.status === 'CONFIRMED';
            return isNotCompleted && isActive;
        });

        if (upcoming.length === 0) {
            container.innerHTML = this.createEmptyState('No upcoming appointments', 'fas fa-calendar-times');
            return;
        }

        container.innerHTML = upcoming.map(appointment =>
            this.createPatientAppointmentCard(appointment, false)
        ).join('');
    }

    renderPatientPrescriptions(prescriptions) {
        const container = document.getElementById('patient-prescriptions');
        if (!container) return;

        // Filter active prescriptions
        const activePrescriptions = prescriptions.filter(presc =>
            presc.status === 'ACTIVE' || presc.status === 'PENDING'
        );

        if (activePrescriptions.length === 0) {
            container.innerHTML = this.createEmptyState('No active prescriptions', 'fas fa-prescription-bottle');
            return;
        }

        container.innerHTML = activePrescriptions.map(prescription =>
            this.createPrescriptionCard(prescription)
        ).join('');
    }

    renderDoctorTodayAppointments(appointments) {
        const container = document.getElementById('doctor-appointments');
        if (!container) return;

        if (!appointments || appointments.length === 0) {
            container.innerHTML = this.createEmptyState('No appointments today', 'fas fa-calendar-check');
            return;
        }

        container.innerHTML = appointments.map(appointment =>
            this.createDoctorAppointmentCard(appointment)
        ).join('');
    }

    renderDoctorAllAppointments(appointments) {
        const container = document.getElementById('doctor-all-appointments');
        if (!container) return;

        if (!appointments || appointments.length === 0) {
            container.innerHTML = this.createEmptyState('No appointments found', 'fas fa-calendar-times');
            return;
        }

        container.innerHTML = appointments.map(appointment =>
            this.createDoctorAppointmentCard(appointment)
        ).join('');
    }

    // UI Methods
    showPage(pageId) {
        // Hide all pages
        document.querySelectorAll('.page').forEach(page => {
            page.style.display = 'none';
        });

        // Show selected page
        const page = document.getElementById(pageId + '-page') || document.getElementById(pageId);
        if (page) {
            page.style.display = 'block';
            this.currentPage = pageId;
        }
    }

    showDashboard(role) {
        const dashboardId = role.toLowerCase() + '-dashboard';
        this.showPage(dashboardId);

        // Initialize chatbot when user logs in
        if (typeof initializeChatbot === 'function') {
            initializeChatbot();
        }

        // Load dashboard data
        switch (role) {
            case 'PATIENT':
                this.loadPatientDashboard();
                break;
            case 'DOCTOR':
                this.loadDoctorDashboard();
                break;
            case 'PHARMACY':
                this.loadPharmacyDashboard();
                break;
        }
    }

    updateNavigation(isLoggedIn) {
        const authSection = document.getElementById('auth-section');
        const userSection = document.getElementById('user-section');
        const userName = document.getElementById('user-name');

        if (isLoggedIn && this.currentUser) {
            authSection.style.display = 'none';
            userSection.style.display = 'flex';
            userName.textContent = this.currentUser.firstName + ' ' + this.currentUser.lastName;
        } else {
            authSection.style.display = 'flex';
            userSection.style.display = 'none';
        }
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;

        const container = document.getElementById('toast-container');
        container.appendChild(toast);

        // Remove toast after 5 seconds
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }

    getStatusDisplay(status) {
        const statusMap = {
            'SCHEDULED': 'Scheduled',
            'CONFIRMED': 'Confirmed',
            'COMPLETED': 'Completed',
            'CANCELLED': 'Cancelled',
            'ACTIVE': 'Active',
            'PENDING': 'Pending',
            'FULFILLED': 'Fulfilled'
        };
        return statusMap[status] || status;
    }

    setupEventListeners() {
        // Login form
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const formData = new FormData(loginForm);
                const email = formData.get('email');
                const password = formData.get('password');

                await this.login(email, password);
            });
        }

        // Register form
        const registerForm = document.getElementById('register-form');
        if (registerForm) {
            registerForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const formData = new FormData(registerForm);

                const registerData = {
                    email: formData.get('email'),
                    firstName: formData.get('firstName'),
                    lastName: formData.get('lastName'),
                    password: formData.get('password'),
                    role: formData.get('role'),
                    dateOfBirth: formData.get('dateOfBirth') || null,
                    gender: formData.get('gender') || null,
                    phone: formData.get('phone') || null,
                    licenseNumber: formData.get('licenseNumber') || null,
                    specialization: formData.get('specialization') || null,
                    experience: formData.get('experience') ? parseInt(formData.get('experience')) : null,
                    pharmacyName: formData.get('pharmacyName') || null,
                    address: formData.get('address') || null
                };

                await this.register(registerData);
            });
        }

        // Book appointment form
        const bookAppointmentForm = document.getElementById('book-appointment-form');
        if (bookAppointmentForm) {
            bookAppointmentForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const formData = new FormData(bookAppointmentForm);

                const appointmentDate = formData.get('appointmentDate');
                const appointmentTime = formData.get('appointmentTime');
                const appointmentDateTime = new Date(`${appointmentDate}T${appointmentTime}`);

                const appointmentData = {
                    doctorId: formData.get('doctorId'),
                    appointmentDate: appointmentDateTime.toISOString(),
                    appointmentType: formData.get('appointmentType'),
                    reason: formData.get('reason')
                };

                await this.bookAppointment(appointmentData);
            });
        }
    }

    // Appointment Methods
    async updateAppointmentStatus(appointmentId, status) {
        try {
            const response = await fetch(`/api/appointments/${appointmentId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({ status: status })
            });

            const data = await response.json();

            if (response.ok) {
                const statusMessage = status === 'CONFIRMED' ? 'confirmed' : status.toLowerCase();
                this.showToast(`Appointment ${statusMessage} successfully!`, 'success');
                // Reload the current dashboard to reflect changes
                if (this.currentUser.role === 'DOCTOR') {
                    this.loadDoctorDashboard();
                } else if (this.currentUser.role === 'PATIENT') {
                    this.loadPatientDashboard();
                }
            } else {
                this.showToast(data.message || 'Failed to update appointment status', 'error');
            }
        } catch (error) {
            console.error('Status update error:', error);
            this.showToast('Failed to update appointment status. Please try again.', 'error');
        }
    }

    async cancelAppointment(appointmentId) {
        if (!confirm('Are you sure you want to cancel this appointment?')) return;
        try {
            const response = await fetch(`/api/appointments/${appointmentId}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            const data = await response.json().catch(() => ({}));
            if (response.ok) {
                this.showToast('Appointment cancelled successfully!', 'success');
                // Reload current dashboard to reflect changes
                if (this.currentUser?.role === 'DOCTOR') {
                    await this.loadDoctorDashboard();
                } else if (this.currentUser?.role === 'PATIENT') {
                    await this.loadPatientDashboard();
                }
            } else {
                this.showToast(data.message || 'Failed to cancel appointment', 'error');
            }
        } catch (error) {
            console.error('Cancel appointment error:', error);
            this.showToast('Failed to cancel appointment. Please try again.', 'error');
        }
    }

    async bookAppointment(appointmentData) {
        try {
            const response = await fetch('/api/appointments/book', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify(appointmentData)
            });

            const data = await response.json();

            if (response.ok) {
                this.showToast('Appointment booked successfully!', 'success');
                this.showDashboard(this.currentUser.role);
                return true;
            } else {
                this.showToast(data.message || 'Failed to book appointment', 'error');
                return false;
            }
        } catch (error) {
            console.error('Appointment booking error:', error);
            this.showToast('Failed to book appointment. Please try again.', 'error');
            return false;
        }
    }

    async loadDoctors() {
        try {
            const response = await fetch('/api/appointments/doctors', {
                credentials: 'include'
            });

            if (response.ok) {
                const doctors = await response.json();
                const doctorSelect = document.getElementById('appointment-doctor');

                if (!doctorSelect) {
                    console.error('Doctor select element not found!');
                    return;
                }

                doctorSelect.innerHTML = '<option value="">Choose a doctor...</option>';

                if (!doctors || doctors.length === 0) {
                    doctorSelect.innerHTML += '<option value="">No doctors available</option>';
                    return;
                }

                doctors.forEach(doctor => {
                    const option = document.createElement('option');
                    option.value = doctor.id;

                    // Handle different possible response structures
                    let doctorName = 'Unknown Doctor';
                    if (doctor.name) {
                        doctorName = doctor.name;
                    } else if (doctor.firstName && doctor.lastName) {
                        doctorName = `Dr. ${doctor.firstName} ${doctor.lastName}`;
                    } else if (doctor.user && doctor.user.firstName && doctor.user.lastName) {
                        doctorName = `Dr. ${doctor.user.firstName} ${doctor.user.lastName}`;
                    }

                    const specialization = doctor.specialization || 'General';
                    option.textContent = `${doctorName} - ${specialization}`;
                    doctorSelect.appendChild(option);
                });
            } else {
                this.showToast('Failed to load doctors', 'error');
            }
        } catch (error) {
            console.error('Error loading doctors:', error);
            this.showToast('Failed to load doctors', 'error');
        }
    }
}

// Global functions for HTML onclick handlers
function showLogin() {
    app.showPage('login');
    if (typeof updateChatbotVisibility === 'function') {
        setTimeout(() => updateChatbotVisibility(), 100);
    }
}

function showRegister() {
    app.showPage('register');
    if (typeof updateChatbotVisibility === 'function') {
        setTimeout(() => updateChatbotVisibility(), 100);
    }
}

function showAbout() {
    app.showPage('about');
    if (typeof updateChatbotVisibility === 'function') {
        setTimeout(() => updateChatbotVisibility(), 100);
    }
}

function showLanding() {
    app.showPage('landing');
    if (typeof updateChatbotVisibility === 'function') {
        setTimeout(() => updateChatbotVisibility(), 100);
    }
}

function logout() {
    app.logout();
}

function showBookAppointment() {
    app.showPage('book-appointment');
    app.loadDoctors();

    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('appointment-date').min = today;
}

function showPatientDashboard() {
    app.showDashboard('PATIENT');
}

function toggleRoleFields() {
    const role = document.getElementById('register-role').value;
    const roleFields = document.querySelectorAll('.role-fields');

    // Hide all role fields
    roleFields.forEach(field => {
        field.style.display = 'none';
    });

    // Show relevant role fields
    if (role) {
        const targetField = document.getElementById(role.toLowerCase() + '-fields');
        if (targetField) {
            targetField.style.display = 'block';
        }
    }
}

// Initialize app when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new MediConnectApp();
});

// Prescription Modal Functions
let medicationCounter = 0;

function openPrescriptionModal(patientId, patientName, appointmentId = '') {
    document.getElementById('prescription-patient-id').value = patientId;
    document.getElementById('prescription-patient-name').value = patientName;
    document.getElementById('prescription-appointment-id').value = appointmentId;
    document.getElementById('prescription-modal').style.display = 'flex';

    // Clear previous medications
    document.getElementById('medications-list').innerHTML = '';
    medicationCounter = 0;

    // Add first medication row
    addMedicationRow();
}

function closePrescriptionModal() {
    document.getElementById('prescription-modal').style.display = 'none';
    document.getElementById('prescription-form').reset();
    document.getElementById('medications-list').innerHTML = '';
    medicationCounter = 0;
}

function addMedicationRow() {
    medicationCounter++;
    const medicationsContainer = document.getElementById('medications-list');

    const medicationRow = document.createElement('div');
    medicationRow.className = 'medication-row';
    medicationRow.id = `medication-${medicationCounter}`;

    medicationRow.innerHTML = `
        <div class="medication-row-header">
            <h4>Medication ${medicationCounter}</h4>
            <button type="button" class="remove-medication" onclick="removeMedicationRow(${medicationCounter})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
        <div class="medication-fields">
            <div class="form-group full-width">
                <label>Medicine Name *</label>
                <input type="text" class="medication-name" required placeholder="e.g., Amoxicillin">
            </div>
            <div class="form-group">
                <label>Dosage *</label>
                <input type="text" class="medication-dosage" required placeholder="e.g., 500mg">
            </div>
            <div class="form-group">
                <label>Frequency *</label>
                <select class="medication-frequency" required>
                    <option value="">Select frequency</option>
                    <option value="Once daily">Once daily</option>
                    <option value="Twice daily">Twice daily</option>
                    <option value="Three times daily">Three times daily</option>
                    <option value="Four times daily">Four times daily</option>
                    <option value="Every 4 hours">Every 4 hours</option>
                    <option value="Every 6 hours">Every 6 hours</option>
                    <option value="Every 8 hours">Every 8 hours</option>
                    <option value="Every 12 hours">Every 12 hours</option>
                    <option value="As needed">As needed</option>
                </select>
            </div>
            <div class="form-group">
                <label>Duration (days) *</label>
                <input type="number" class="medication-duration" required min="1" placeholder="e.g., 7">
            </div>
            <div class="form-group full-width">
                <label>Instructions</label>
                <input type="text" class="medication-instructions" placeholder="e.g., Take with food">
            </div>
        </div>
    `;

    medicationsContainer.appendChild(medicationRow);
}

function removeMedicationRow(id) {
    const row = document.getElementById(`medication-${id}`);
    if (row) {
        row.remove();
    }

    // Renumber remaining medications
    const remainingRows = document.querySelectorAll('.medication-row');
    remainingRows.forEach((row, index) => {
        const header = row.querySelector('.medication-row-header h4');
        if (header) {
            header.textContent = `Medication ${index + 1}`;
        }
    });
}

// Handle prescription form submission
document.addEventListener('DOMContentLoaded', () => {
    const prescriptionForm = document.getElementById('prescription-form');
    if (prescriptionForm) {
        prescriptionForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const patientId = document.getElementById('prescription-patient-id').value;
            const appointmentId = document.getElementById('prescription-appointment-id').value;
            const notes = document.getElementById('prescription-notes').value;

            // Collect medications
            const medications = [];
            const medicationRows = document.querySelectorAll('.medication-row');

            medicationRows.forEach(row => {
                const name = row.querySelector('.medication-name').value;
                const dosage = row.querySelector('.medication-dosage').value;
                const frequency = row.querySelector('.medication-frequency').value;
                const duration = parseInt(row.querySelector('.medication-duration').value);
                const instructions = row.querySelector('.medication-instructions').value;

                if (name && dosage && frequency && duration) {
                    medications.push({
                        name,
                        dosage,
                        frequency,
                        duration,
                        instructions
                    });
                }
            });

            if (medications.length === 0) {
                app.showToast('Please add at least one medication', 'error');
                return;
            }

            try {
                const response = await fetch('/api/doctor/prescriptions/create', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        patientId,
                        appointmentId,
                        medications,
                        notes
                    })
                });

                const data = await response.json();

                if (data.success) {
                    app.showToast('Prescription created successfully!', 'success');
                    closePrescriptionModal();

                    // Reload doctor dashboard
                    if (app.currentUser && app.currentUser.role === 'DOCTOR') {
                        app.loadDoctorDashboard();
                    }
                } else {
                    app.showToast(data.message || 'Failed to create prescription', 'error');
                }
            } catch (error) {
                console.error('Prescription creation error:', error);
                app.showToast('Failed to create prescription. Please try again.', 'error');
            }
        });
    }
});


// Prescription Detail Functions
async function viewPrescriptionDetails(prescriptionId) {
    try {
        const response = await fetch(`/api/patient/prescriptions/${prescriptionId}`, {
            credentials: 'include'
        });

        if (response.ok) {
            const prescription = await response.json();
            displayPrescriptionDetails(prescription);
            document.getElementById('prescription-detail-modal').style.display = 'flex';
        } else {
            app.showToast('Failed to load prescription details', 'error');
        }
    } catch (error) {
        console.error('Error loading prescription:', error);
        app.showToast('Failed to load prescription details', 'error');
    }
}

function displayPrescriptionDetails(prescription) {
    displayPrescriptionModal(prescription);
}

// Prescription Viewing Functions
async function viewPrescriptionDetails(prescriptionId) {
    try {
        const role = app.currentUser.role.toLowerCase();
        const response = await fetch(`/api/${role}/prescriptions/${prescriptionId}`, {
            credentials: 'include'
        });

        if (!response.ok) {
            app.showToast('Failed to load prescription details', 'error');
            return;
        }

        const prescription = await response.json();
        displayPrescriptionModal(prescription);
    } catch (error) {
        console.error('Error loading prescription:', error);
        app.showToast('Failed to load prescription details', 'error');
    }
}

function displayPrescriptionModal(prescription) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'prescription-view-modal';
    modal.style.display = 'flex';

    const medicationsHTML = prescription.medications && prescription.medications.length > 0 ?
        prescription.medications.map((med, index) => `
            <div class="medication-detail">
                <h4>Medication ${index + 1}</h4>
                <div class="medication-info">
                    <p><strong>Medicine Name:</strong> ${med.medicineName || 'N/A'}</p>
                    ${med.genericName ? `<p><strong>Generic Name:</strong> ${med.genericName}</p>` : ''}
                    <p><strong>Dosage:</strong> ${med.dosage || 'N/A'}</p>
                    <p><strong>Frequency:</strong> ${med.frequency || 'N/A'}</p>
                    ${med.duration ? `<p><strong>Duration:</strong> ${med.duration} ${med.durationUnit || 'days'}</p>` : ''}
                    ${med.instructions ? `<p><strong>Instructions:</strong> ${med.instructions}</p>` : ''}
                </div>
            </div>
        `).join('') :
        '<p class="no-medications">No medications prescribed</p>';

    modal.innerHTML = `
        <div class="modal-content prescription-view-content">
            <div class="modal-header">
                <h2><i class="fas fa-prescription"></i> Prescription Details</h2>
                <button class="close-btn" onclick="closePrescriptionViewModal()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="prescription-details">
                    <div class="prescription-section">
                        <h3><i class="fas fa-info-circle"></i> Prescription Information</h3>
                        <div class="info-grid">
                            <p><strong>Prescription ID:</strong> ${prescription.id ? prescription.id.substring(0, 13) : 'N/A'}</p>
                            <p><strong>Date Issued:</strong> ${prescription.createdAt ? new Date(prescription.createdAt).toLocaleDateString() : 'N/A'}</p>
                            <p><strong>Status:</strong> <span class="status-badge status-${(prescription.status || 'pending').toLowerCase()}">${prescription.status || 'PENDING'}</span></p>
                            ${prescription.validUntil ? `<p><strong>Valid Until:</strong> ${new Date(prescription.validUntil).toLocaleDateString()}</p>` : ''}
                        </div>
                    </div>

                    <div class="prescription-section">
                        <h3><i class="fas fa-user-md"></i> Doctor Information</h3>
                        <div class="info-grid">
                            <p><strong>Name:</strong> ${prescription.doctor?.name || 'N/A'}</p>
                            <p><strong>Specialization:</strong> ${prescription.doctor?.specialization || 'N/A'}</p>
                            <p><strong>License Number:</strong> ${prescription.doctor?.licenseNumber || 'N/A'}</p>
                            ${prescription.doctor?.email ? `<p><strong>Email:</strong> ${prescription.doctor.email}</p>` : ''}
                        </div>
                    </div>

                    <div class="prescription-section">
                        <h3><i class="fas fa-user"></i> Patient Information</h3>
                        <div class="info-grid">
                            <p><strong>Name:</strong> ${prescription.patient?.name || 'N/A'}</p>
                            ${prescription.patient?.dateOfBirth ? `<p><strong>Date of Birth:</strong> ${new Date(prescription.patient.dateOfBirth).toLocaleDateString()}</p>` : ''}
                            ${prescription.patient?.gender ? `<p><strong>Gender:</strong> ${prescription.patient.gender}</p>` : ''}
                            ${prescription.patient?.phone ? `<p><strong>Phone:</strong> ${prescription.patient.phone}</p>` : ''}
                            ${prescription.patient?.address ? `<p><strong>Address:</strong> ${prescription.patient.address}</p>` : ''}
                            ${prescription.patient?.allergies ? `<p><strong>Allergies:</strong> ${prescription.patient.allergies}</p>` : ''}
                        </div>
                    </div>

                    <div class="prescription-section">
                        <h3><i class="fas fa-pills"></i> Medications</h3>
                        <div class="medications-list">
                            ${medicationsHTML}
                        </div>
                    </div>

                    ${prescription.instructions ? `
                        <div class="prescription-section">
                            <h3><i class="fas fa-notes-medical"></i> General Instructions</h3>
                            <p class="instructions-text">${prescription.instructions}</p>
                        </div>
                    ` : ''}
                </div>
            </div>
            <div class="modal-footer">
                <button onclick="downloadPrescriptionPDF('${prescription.id}')" class="btn btn-primary">
                    <i class="fas fa-download"></i> Download PDF
                </button>
                <button onclick="closePrescriptionViewModal()" class="btn btn-secondary">Close</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

function closePrescriptionViewModal() {
    const modal = document.getElementById('prescription-view-modal');
    if (modal) {
        modal.remove();
    }
}

// PDF Download Function
async function downloadPrescriptionPDF(prescriptionId) {
    try {
        const role = app.currentUser.role.toLowerCase();
        const response = await fetch(`/api/${role}/prescriptions/${prescriptionId}`, {
            credentials: 'include'
        });

        if (!response.ok) {
            app.showToast('Failed to load prescription data', 'error');
            return;
        }

        const prescription = await response.json();
        generatePrescriptionPDF(prescription);
    } catch (error) {
        console.error('Error downloading prescription:', error);
        app.showToast('Failed to download prescription', 'error');
    }
}

function generatePrescriptionPDF(prescription) {
    // Create a printable HTML document
    const printWindow = window.open('', '_blank');

    const medicationsHTML = prescription.medications && prescription.medications.length > 0 ?
        prescription.medications.map((med, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>
                    <strong>${med.medicineName || 'N/A'}</strong>
                    ${med.genericName ? `<br><small>(${med.genericName})</small>` : ''}
                </td>
                <td>${med.dosage || 'N/A'}</td>
                <td>${med.frequency || 'N/A'}</td>
                <td>${med.duration ? `${med.duration} ${med.durationUnit || 'days'}` : 'N/A'}</td>
                <td>${med.instructions || '-'}</td>
            </tr>
        `).join('') :
        '<tr><td colspan="6" style="text-align: center;">No medications prescribed</td></tr>';

    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Prescription - ${prescription.id ? prescription.id.substring(0, 13) : 'N/A'}</title>
            <style>
                * {
                    margin: 0;
                    padding: 0;
                    box-sizing: border-box;
                }
                body {
                    font-family: 'Arial', sans-serif;
                    padding: 40px;
                    background: white;
                    color: #333;
                }
                .prescription-header {
                    text-align: center;
                    border-bottom: 3px solid #2563eb;
                    padding-bottom: 20px;
                    margin-bottom: 30px;
                }
                .prescription-header h1 {
                    color: #2563eb;
                    font-size: 32px;
                    margin-bottom: 10px;
                }
                .prescription-header p {
                    color: #666;
                    font-size: 14px;
                }
                .info-section {
                    margin-bottom: 25px;
                    padding: 15px;
                    background: #f8fafc;
                    border-left: 4px solid #2563eb;
                }
                .info-section h3 {
                    color: #2563eb;
                    font-size: 16px;
                    margin-bottom: 10px;
                    text-transform: uppercase;
                }
                .info-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 10px;
                }
                .info-grid p {
                    font-size: 14px;
                    line-height: 1.6;
                }
                .info-grid strong {
                    color: #1e40af;
                }
                .medications-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin: 20px 0;
                }
                .medications-table th {
                    background: #2563eb;
                    color: white;
                    padding: 12px;
                    text-align: left;
                    font-size: 14px;
                }
                .medications-table td {
                    padding: 10px 12px;
                    border-bottom: 1px solid #e2e8f0;
                    font-size: 13px;
                }
                .medications-table tr:nth-child(even) {
                    background: #f8fafc;
                }
                .instructions-box {
                    background: #fef3c7;
                    border: 2px solid #f59e0b;
                    padding: 15px;
                    margin: 20px 0;
                    border-radius: 5px;
                }
                .instructions-box h3 {
                    color: #92400e;
                    margin-bottom: 10px;
                }
                .instructions-box p {
                    color: #78350f;
                    line-height: 1.6;
                }
                .footer {
                    margin-top: 40px;
                    padding-top: 20px;
                    border-top: 2px solid #e2e8f0;
                    text-align: center;
                    color: #666;
                    font-size: 12px;
                }
                .signature-section {
                    margin-top: 50px;
                    text-align: right;
                }
                .signature-line {
                    border-top: 2px solid #333;
                    width: 250px;
                    margin-left: auto;
                    margin-top: 60px;
                    padding-top: 10px;
                    text-align: center;
                }
                @media print {
                    body {
                        padding: 20px;
                    }
                    .no-print {
                        display: none;
                    }
                }
            </style>
        </head>
        <body>
            <div class="prescription-header">
                <h1>℞ MEDICAL PRESCRIPTION</h1>
                <p>MediConnect Healthcare Management System</p>
            </div>

            <div class="info-section">
                <h3>Prescription Information</h3>
                <div class="info-grid">
                    <p><strong>Prescription ID:</strong> ${prescription.id ? prescription.id.substring(0, 13) : 'N/A'}</p>
                    <p><strong>Date Issued:</strong> ${prescription.createdAt ? new Date(prescription.createdAt).toLocaleDateString() : 'N/A'}</p>
                    <p><strong>Status:</strong> ${prescription.status || 'PENDING'}</p>
                    ${prescription.validUntil ? `<p><strong>Valid Until:</strong> ${new Date(prescription.validUntil).toLocaleDateString()}</p>` : ''}
                </div>
            </div>

            <div class="info-section">
                <h3>Doctor Information</h3>
                <div class="info-grid">
                    <p><strong>Name:</strong> ${prescription.doctor?.name || 'N/A'}</p>
                    <p><strong>Specialization:</strong> ${prescription.doctor?.specialization || 'N/A'}</p>
                    <p><strong>License Number:</strong> ${prescription.doctor?.licenseNumber || 'N/A'}</p>
                    ${prescription.doctor?.email ? `<p><strong>Email:</strong> ${prescription.doctor.email}</p>` : ''}
                </div>
            </div>

            <div class="info-section">
                <h3>Patient Information</h3>
                <div class="info-grid">
                    <p><strong>Name:</strong> ${prescription.patient?.name || 'N/A'}</p>
                    ${prescription.patient?.dateOfBirth ? `<p><strong>Date of Birth:</strong> ${new Date(prescription.patient.dateOfBirth).toLocaleDateString()}</p>` : ''}
                    ${prescription.patient?.gender ? `<p><strong>Gender:</strong> ${prescription.patient.gender}</p>` : ''}
                    ${prescription.patient?.phone ? `<p><strong>Phone:</strong> ${prescription.patient.phone}</p>` : ''}
                    ${prescription.patient?.address ? `<p><strong>Address:</strong> ${prescription.patient.address}</p>` : ''}
                    ${prescription.patient?.allergies ? `<p><strong>Allergies:</strong> ${prescription.patient.allergies}</p>` : ''}
                </div>
            </div>

            <h3 style="color: #2563eb; margin: 30px 0 15px 0;">PRESCRIBED MEDICATIONS</h3>
            <table class="medications-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Medicine Name</th>
                        <th>Dosage</th>
                        <th>Frequency</th>
                        <th>Duration</th>
                        <th>Instructions</th>
                    </tr>
                </thead>
                <tbody>
                    ${medicationsHTML}
                </tbody>
            </table>

            ${prescription.instructions ? `
                <div class="instructions-box">
                    <h3>⚠ General Instructions</h3>
                    <p>${prescription.instructions}</p>
                </div>
            ` : ''}

            <div class="signature-section">
                <div class="signature-line">
                    <strong>${prescription.doctor?.name || 'Doctor\'s Name'}</strong><br>
                    <small>${prescription.doctor?.specialization || 'Specialization'}</small><br>
                    <small>License: ${prescription.doctor?.licenseNumber || 'N/A'}</small>
                </div>
            </div>

            <div class="footer">
                <p>This is a computer-generated prescription from MediConnect Healthcare Management System</p>
                <p>Generated on: ${new Date().toLocaleString()}</p>
            </div>

            <div class="no-print" style="text-align: center; margin-top: 30px;">
                <button onclick="window.print()" style="padding: 12px 30px; background: #2563eb; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px;">
                    Print / Save as PDF
                </button>
                <button onclick="window.close()" style="padding: 12px 30px; background: #6b7280; color: white; border: none; border-radius: 5px; cursor: pointer; font-size: 16px; margin-left: 10px;">
                    Close
                </button>
            </div>
        </body>
        </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
}
