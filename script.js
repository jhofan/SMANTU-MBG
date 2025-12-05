// MBG Application - Main Script
class MBGApp {
    constructor() {
        this.state = {
            currentUser: null,
            page: 'dashboard',
            data: null,
            modal: null,
            selectedClass: null,
            selectedStudent: null,
            activeTab: 'all',
            // State untuk kalender
            calendar: {
                currentMonth: new Date().getMonth(),
                currentYear: new Date().getFullYear(),
                selectedDate: null
            }
        };
        
        this.init();
    }
    
    init() {
        const savedUser = localStorage.getItem('mbg_currentUser');
        if (!savedUser) {
            window.location.href = 'index.html';
            return;
        }
        
        this.loadData();
        this.state.currentUser = JSON.parse(savedUser);
        this.render();
        this.setupEventListeners();
    }

    // ✅ TAMBAHKAN SETELAH METHOD init() - sekitar baris 40
    showAccountManagement() {
        this.state.page = 'accountManagement';
        this.render();
    }

    showDashboard() {
        this.state.page = 'dashboard';
        this.render();
    }

showBroadcastManagement() {
    this.state.page = 'broadcastManagement';
    this.state.activeTab = 'broadcastCompose'; // Set default tab
    this.render();

    }
    
    loadData() {
        const data = localStorage.getItem('mbg_data');
        this.state.data = data ? JSON.parse(data) : window.MBG_SEED;
        
        // ✅ NEW: Jalankan auto-cleanup setiap kali load data
        this.state.data = window.MBG_UTILS.autoCleanupOldImages(this.state.data);
        
        // PERBAIKAN: Migrasi data lama ke format baru
        this.migrateDataFormat();
    }
    
    // PERBAIKAN BARU: Migrasi data format untuk fix timezone
    migrateDataFormat() {
        let needsMigration = false;
        const todayLocal = window.MBG_UTILS.getLocalDateString();
        
        // Cek jika ada data upload dengan key format lama (UTC)
        Object.keys(this.state.data.uploads).forEach(dateKey => {
            // Jika dateKey tidak match dengan format local date string hari ini
            // dan ada pattern UTC date (bisa dideteksi dari mismatch)
            if (dateKey !== todayLocal) {
                // Coba parse sebagai date
                const dateObj = new Date(dateKey + 'T00:00:00'); // Tambah time untuk avoid UTC conversion
                const expectedLocalKey = window.MBG_UTILS.getLocalDateString(dateObj);
                
                if (dateKey !== expectedLocalKey) {
                    console.log(`Migrating data from ${dateKey} to ${expectedLocalKey}`);
                    // Pindahkan data ke key yang benar
                    this.state.data.uploads[expectedLocalKey] = this.state.data.uploads[dateKey];
                    delete this.state.data.uploads[dateKey];
                    needsMigration = true;
                }
            }
        });
        
        if (needsMigration) {
            this.saveData();
            console.log('Data migration completed');
        }
    }
    
    saveData() {
        // ✅ NEW: Jalankan cleanup sebelum save
        this.state.data = window.MBG_UTILS.autoCleanupOldImages(this.state.data);
        localStorage.setItem('mbg_data', JSON.stringify(this.state.data));
    }

    // ✅ PERBAIKAN: Method saveData()
saveData() {
    try {
        console.log('💾 === SAVE DATA START ===');
        
        // Pastikan data ada
        if (!this.state.data) {
            console.error('❌ No data to save!');
            return;
        }
        
        // Pastikan uploads structure ada
        if (!this.state.data.uploads) {
            this.state.data.uploads = {};
            console.log('📁 Created uploads structure');
        }
        
        const today = window.MBG_UTILS.getLocalDateString();
        console.log('📅 Saving data for:', today);
        
        // Debug: Show what's being saved
        if (this.state.data.uploads[today]) {
            Object.entries(this.state.data.uploads[today]).forEach(([studentID, upload]) => {
                console.log(`👨‍🎓 Student ${studentID}:`, {
                    hasMBG: !!upload.mbg,
                    mbgQuantity: upload.mbg?.quantity,
                    mbgStatus: upload.mbg?.status,
                    uploadStatus: upload.status
                });
            });
        } else {
            console.log('📭 No uploads for today');
        }
        
        // Save to localStorage
        localStorage.setItem('mbg_data', JSON.stringify(this.state.data));
        console.log('✅ Data saved to localStorage');
        
        // Verify save
        const savedData = JSON.parse(localStorage.getItem('mbg_data'));
        console.log('✅ Verification - Has data?', !!savedData);
        console.log('✅ Verification - Today uploads?', savedData?.uploads?.[today]);
        
        console.log('💾 === SAVE DATA END ===');
        
    } catch (error) {
        console.error('❌ Save data error:', error);
    }
}
    
    setupEventListeners() {
        document.addEventListener('click', (e) => {
            if (e.target.matches('[data-logout]')) {
                e.preventDefault();
                this.logout();
            }
            
            if (e.target.matches('.modal-close, .modal-overlay')) {
                this.closeModal();
            }
        });
    }
    
    logout() {
        localStorage.removeItem('mbg_currentUser');
        window.location.href = 'index.html';
    }
    
    register(userData) {
        const existingUser = this.state.data.accounts.find(
            acc => acc.username === userData.username || acc.email === userData.email
        );
        
        if (existingUser) {
            return { success: false, message: 'Username atau email sudah digunakan' };
        }
        
        let classObj = window.MBG_UTILS.findOrCreateClass(userData.className, this.state.data.classes);
        classObj.studentCount++;
        
        const newUser = {
            id: window.MBG_UTILS.genID(),
            username: userData.username,
            password: window.MBG_UTILS.hashPassword(userData.password),
            role: userData.role,
            name: userData.name,
            email: userData.email,
            nis: window.MBG_UTILS.genNIS(),
            classID: classObj.classID,
            profilePic: null,
            createdAt: window.MBG_UTILS.nowISO()
        };
        
        this.state.data.accounts.push(newUser);
        this.saveData();
        
        this.logActivity('user_created', `Akun ${userData.role} baru: ${userData.name} - Kelas: ${userData.className}`);
        
        return { success: true, message: 'Akun berhasil dibuat' };
    }
    
    addClass(className) {
        const classObj = window.MBG_UTILS.findOrCreateClass(className, this.state.data.classes);
        this.saveData();
        
        this.logActivity('class_created', `${this.state.currentUser.name} membuat kelas: ${className}`);
        return classObj;
    }

// ✅ PERBAIKAN LENGKAP: Method uploadMeal()
uploadMeal(studentID, file, description, mbgQuantity = null) {
    return new Promise(async (resolve, reject) => {
        try {
            console.log('=== 🚀 UPLOAD MEAL START ===');
            console.log('📤 Student ID:', studentID);
            console.log('🍱 MBG Quantity Param:', mbgQuantity);
            console.log('📝 Description:', description);
            
            // 1. Compress image
            const compressedImage = await window.MBG_UTILS.compressImage(file);
            console.log('✅ Image compressed');
            
            // 2. Get today's date
            const today = window.MBG_UTILS.getLocalDateString();
            console.log('📅 Today:', today);
            
            // 3. Initialize uploads structure if not exists
            if (!this.state.data.uploads) {
                this.state.data.uploads = {};
                console.log('📁 Created uploads structure');
            }
            
            if (!this.state.data.uploads[today]) {
                this.state.data.uploads[today] = {};
                console.log('📁 Created today entry');
            }
            
            // 4. Check for existing upload
            const existingUpload = this.state.data.uploads[today][studentID];
            
            if (existingUpload && existingUpload.status !== 'rejected') {
                console.log('⚠️ Upload already exists');
                return reject({ 
                    success: false, 
                    message: 'Anda sudah mengupload makanan hari ini' 
                });
            }
            
            if (existingUpload && existingUpload.status === 'rejected') {
                console.log('♻️ Deleting rejected upload');
                delete this.state.data.uploads[today][studentID];
            }
            
            // 5. Calculate deadline
            const now = new Date();
            const deadline = new Date();
            const [hours, minutes] = this.state.data.settings.uploadDeadline.split(':');
            deadline.setHours(parseInt(hours), parseInt(minutes), 0, 0);
            
            const isLate = now > deadline;
            console.log('⏰ Is late?', isLate, 'Now:', now, 'Deadline:', deadline);
            
            // 6. Determine status and approval
            let status, needsApproval;
            
            if (this.state.data.settings.approvalMode === "manual") {
                status = 'pending';
                needsApproval = true;
            } else {
                status = isLate ? 'terlambat' : 'lengkap';
                needsApproval = false;
            }
            
            console.log('📊 Status:', status, 'Needs Approval:', needsApproval);
            
            // 7. Get timestamp
            const localDateTime = window.MBG_UTILS.getLocalDateTimeString(now);
            console.log('🕒 Timestamp:', localDateTime);
            
            // 8. Parse MBG quantity
            const parsedMBGQuantity = parseInt(mbgQuantity) || 0;
            console.log('🔢 Parsed MBG Quantity:', parsedMBGQuantity);
            
            // 9. Build MBG data
            const mbgData = {
                id: 'MBG_' + Date.now().toString(36),
                quantity: parsedMBGQuantity,
                status: 'pending',
                studentQuantity: parsedMBGQuantity,
                approvedQuantity: null,
                approvedBy: null,
                approvedAt: null,
                rejectedBy: null,
                rejectedAt: null,
                rejectionReason: null,
                notes: null,
                submittedAt: localDateTime
            };
            
            console.log('🍱 MBG Data:', mbgData);
            
            // 10. Build full upload data
            const uploadData = {
                id: window.MBG_UTILS.genID(),
                studentID: studentID,
                image: compressedImage,
                description: description || '',
                timestamp: localDateTime,
                status: status,
                notes: null,
                needsApproval: needsApproval, // ✅ INI YANG DIPERBAIKI
                approved: this.state.data.settings.approvalMode === "auto",
                approvedBy: null,
                approvedAt: null,
                rejectedBy: null,
                rejectedAt: null,
                rejectionReason: null,
                qualityRating: null,
                qualityNotes: null,
                mbg: mbgData
            };
            
            console.log('📝 Full Upload Data:', uploadData);
            
            // 11. Save data
            this.state.data.uploads[today][studentID] = uploadData;
            console.log('💾 Saved to state');
            
            // 12. Save to localStorage
            this.saveData();
            console.log('💾 Saved to localStorage');
            
            // 13. Verify saved data
            const savedData = JSON.parse(localStorage.getItem('mbg_data'));
            const savedUpload = savedData.uploads[today][studentID];
            console.log('✅ Verified saved MBG:', savedUpload?.mbg);
            
            // 14. Log activity
            if (parsedMBGQuantity > 0) {
                this.logActivity('mbg_submitted', 
                    `${this.state.currentUser.name} mengirim ${parsedMBGQuantity} MBG (Status: ${status})`
                );
            } else {
                this.logActivity('meal_uploaded', 
                    `${this.state.currentUser.name} mengupload foto makanan (Status: ${status})`
                );
            }
            
            // 15. Return success
            const successMessage = status === 'pending' 
                ? `Upload berhasil! ${parsedMBGQuantity > 0 ? `(${parsedMBGQuantity} MBG) ` : ''}Menunggu konfirmasi guru.`
                : `Upload berhasil!${parsedMBGQuantity > 0 ? ` (${parsedMBGQuantity} MBG)` : ''}`;
            
            console.log('✅ Upload complete:', successMessage);
            console.log('=== 🏁 UPLOAD MEAL END ===');
            
            resolve({ 
                success: true, 
                message: successMessage,
                status: status,
                needsApproval: needsApproval,
                mbgQuantity: parsedMBGQuantity
            });
            
        } catch (error) {
            console.error('❌ Upload error:', error);
            console.error('❌ Error stack:', error.stack);
            reject({ 
                success: false, 
                message: 'Gagal mengupload: ' + error.message 
            });
        }
    });
}
    
    // Method untuk approve upload
    approveMeal(studentID, date, approvedBy, qualityRating = null, qualityNotes = null) {
        if (this.state.data.uploads[date] && this.state.data.uploads[date][studentID]) {
            const upload = this.state.data.uploads[date][studentID];
            
            // Cek jika upload terlambat
            const deadline = new Date();
            const [hours, minutes] = this.state.data.settings.uploadDeadline.split(':');
            deadline.setHours(parseInt(hours), parseInt(minutes), 0, 0);
            
            // PERBAIKAN: Parse timestamp yang sudah local
            const uploadTime = new Date(upload.timestamp);
            const isLate = uploadTime > deadline;
            
            // UPDATE STATUS
            upload.status = isLate ? 'terlambat' : 'lengkap';
            upload.needsApproval = false;
            upload.approved = true;
            upload.approvedBy = approvedBy;
            upload.approvedAt = window.MBG_UTILS.getLocalDateTimeString();
            upload.qualityRating = qualityRating;
            upload.qualityNotes = qualityNotes;
            
            this.saveData();
            
            const student = this.state.data.accounts.find(acc => acc.id === studentID);
            this.logActivity('meal_approved', `${approvedBy} menyetujui upload makanan ${student.name}`);
            
            return { success: true, message: 'Foto disetujui' };
        }
        return { success: false, message: 'Data upload tidak ditemukan' };
    }
    
    // Method untuk reject upload
    rejectMeal(studentID, date, rejectedBy, rejectionReason) {
        if (this.state.data.uploads[date] && this.state.data.uploads[date][studentID]) {
            const upload = this.state.data.uploads[date][studentID];
            
            // UPDATE STATUS
            upload.status = 'rejected';
            upload.needsApproval = false;
            upload.approved = false;
            upload.rejectedBy = rejectedBy;
            upload.rejectedAt = window.MBG_UTILS.getLocalDateTimeString();
            upload.rejectionReason = rejectionReason;
            
            this.saveData();
            
            const student = this.state.data.accounts.find(acc => acc.id === studentID);
            this.logActivity('meal_rejected', `${rejectedBy} menolak upload makanan ${student.name} - Alasan: ${rejectionReason}`);
            
            return { success: true, message: 'Foto ditolak' };
        }
        return { success: false, message: 'Data upload tidak ditemukan' };
    }

// ✅ TAMBAH METHOD BARU: Filter MBG by status
filterMBGByStatus(status) {
    console.log('🔍 Filter MBG by status:', status);
    // Implementasi filtering bisa ditambahkan nanti
    alert(`Filter data MBG dengan status: ${status}`);
}

// ✅ TAMBAH METHOD BARU: Clear filter
clearMBGFilter() {
    console.log('🔍 Clear MBG filter');
    // Implementasi clearing filter
}

// ✅ TAMBAH METHOD BARU: Approve semua pending MBG
approveAllPendingMBG() {
    const today = window.MBG_UTILS.getLocalDateString();
    const uploads = this.state.data.uploads[today] || {};
    const pendingMBG = [];
    
    // Kumpulkan semua MBG pending
    Object.entries(uploads).forEach(([studentID, upload]) => {
        if (upload.mbg && upload.mbg.status === 'pending') {
            pendingMBG.push({
                studentID: studentID,
                upload: upload
            });
        }
    });
    
    if (pendingMBG.length === 0) {
        alert('Tidak ada MBG pending untuk di-approve!');
        return;
    }
    
    if (!confirm(`Approve semua ${pendingMBG.length} MBG yang pending?\nIni akan menyetujui semua data MBG tanpa review.`)) {
        return;
    }
    
    let approvedCount = 0;
    pendingMBG.forEach(item => {
        const result = this.approveMeal(
            item.studentID, 
            today, 
            this.state.currentUser.name,
            null, // qualityRating
            null, // qualityNotes
            item.upload.mbg.quantity // approvedQuantity sama dengan input
        );
        
        if (result.success) {
            approvedCount++;
        }
    });
    
    alert(`Berhasil approve ${approvedCount} dari ${pendingMBG.length} MBG pending!`);
    this.render();
}

// ✅ TAMBAH METHOD BARU: Export data MBG
exportMBGData() {
    const today = window.MBG_UTILS.getLocalDateString();
    const exportData = [];
    
    // Kumpulkan semua data MBG
    Object.keys(this.state.data.uploads).forEach(date => {
        const uploads = this.state.data.uploads[date];
        Object.values(uploads).forEach(upload => {
            if (upload.mbg && upload.mbg.quantity > 0) {
                const student = this.state.data.accounts.find(s => s.id === upload.studentID);
                const classObj = student ? 
                    this.state.data.classes.find(c => c.classID === student.classID) : null;
                
                exportData.push({
                    'Tanggal': window.MBG_UTILS.formatDate(date),
                    'Nama Siswa': student?.name || 'Tidak diketahui',
                    'Kelas': classObj?.name || 'Tidak diketahui',
                    'NIS': student?.nis || '-',
                    'Jumlah Input': upload.mbg.quantity,
                    'Jumlah Disetujui': upload.mbg.approvedQuantity || '-',
                    'Status MBG': upload.mbg.status === 'approved' ? 'Disetujui' : 
                                 upload.mbg.status === 'rejected' ? 'Ditolak' : 'Pending',
                    'Status Upload': upload.status === 'lengkap' ? 'Lengkap' : 
                                   upload.status === 'terlambat' ? 'Terlambat' : 
                                   upload.status === 'pending' ? 'Pending' : 'Ditolak',
                    'Disetujui Oleh': upload.mbg.approvedBy || '-',
                    'Waktu Upload': window.MBG_UTILS.formatTime(upload.timestamp),
                    'Catatan MBG': upload.mbg.notes || '-',
                    'Alasan Penolakan': upload.mbg.rejectionReason || '-'
                });
            }
        });
    });
    
    if (exportData.length === 0) {
        alert('Belum ada data MBG untuk diexport!');
        return;
    }
    
    this.exportCSV(exportData, `mbg_data_${today}.csv`);
}

    // ==================== BROADCAST METHODS ====================
    // ✅ TARUH SEMUA METHOD BROADCAST DI SINI (SETELAH METHOD LAINNYA)

    // Show broadcast management
    showBroadcastManagement() {
        this.state.page = 'broadcastManagement';
        this.render();
    }
    
// ✅ PERBAIKAN: createBroadcast - fix bug utama
createBroadcast(broadcastData) {
    console.log('📢 Creating broadcast:', broadcastData);
    
    // Pastikan broadcasts array ada
    if (!this.state.data.broadcasts) {
        this.state.data.broadcasts = [];
    }
    
    // Generate broadcast dengan data lengkap
    const newBroadcast = {
        id: 'BC_' + Date.now().toString(36) + Math.random().toString(36).substr(2),
        title: broadcastData.title,
        message: broadcastData.message,
        sender: this.state.currentUser.id,
        senderName: this.state.currentUser.name,
        targets: broadcastData.targets || { type: 'all_students' },
        popupEnabled: broadcastData.popupEnabled || false,
        status: 'sent',
        sentAt: new Date().toLocaleString('id-ID'),
        readBy: [],
        createdAt: new Date().toISOString()
    };
    
    console.log('✅ Broadcast created:', newBroadcast);
    
    // Simpan broadcast
    this.state.data.broadcasts.unshift(newBroadcast);
    
    // Kirim ke penerima
    this.sendBroadcastToRecipients(newBroadcast);
    
    // Simpan data
    this.saveData();
    
    // Log activity
    this.logActivity('broadcast_sent', 
        `${this.state.currentUser.name} mengirim broadcast: "${broadcastData.title}"`
    );
    
    return { success: true, message: 'Broadcast berhasil dikirim!' };
}

// ✅ PERBAIKAN: Kirim ke penerima dengan benar
sendBroadcastToRecipients(broadcast) {
    console.log('📤 Sending to recipients for broadcast:', broadcast.title);
    
    if (!broadcast || !broadcast.targets) {
        console.error('❌ Broadcast data invalid');
        return;
    }
    
    const targets = broadcast.targets;
    let recipients = [];
    
    // Filter penerima berdasarkan target
    switch (targets.type) {
        case 'all_students':
            recipients = this.state.data.accounts.filter(acc => 
                acc.role === 'siswa' && acc.isActive !== false
            );
            break;
        case 'all_teachers':
            recipients = this.state.data.accounts.filter(acc => 
                acc.role === 'guru' && acc.isActive !== false
            );
            break;
        case 'specific_class':
            if (targets.classID) {
                recipients = this.state.data.accounts.filter(acc => 
                    acc.role === 'siswa' && 
                    acc.classID === targets.classID &&
                    acc.isActive !== false
                );
            }
            break;
        case 'role_based':
            if (targets.roles) {
                recipients = this.state.data.accounts.filter(acc => 
                    targets.roles.includes(acc.role) &&
                    acc.isActive !== false
                );
            }
            break;
        case 'global':
            recipients = this.state.data.accounts.filter(acc => 
                acc.isActive !== false
            );
            break;
    }
    
    console.log(`✅ Found ${recipients.length} recipients`);
    
    // Tambahkan notifikasi ke setiap penerima
    recipients.forEach(recipient => {
        // Inisialisasi array notifications jika belum ada
        if (!recipient.notifications) {
            recipient.notifications = [];
        }
        
        // Tambahkan notifikasi baru
        recipient.notifications.push({
            broadcastId: broadcast.id,
            status: 'unread',
            readAt: null,
            popupShown: false,
            receivedAt: new Date().toISOString()
        });
        
        // Update unread count
        recipient.unreadNotifications = (recipient.unreadNotifications || 0) + 1;
        
        console.log(`   → Notification added to: ${recipient.name}`);
    });
    
    this.saveData();
}
    
   // ✅ PERBAIKAN: Tandai broadcast sebagai dibaca
markBroadcastAsRead(broadcastId) {
    const userAccount = this.state.data.accounts.find(
        acc => acc.id === this.state.currentUser.id
    );
    
    if (!userAccount || !userAccount.notifications) return;
    
    // Cari notifikasi untuk broadcast ini
    const notification = userAccount.notifications.find(
        n => n.broadcastId === broadcastId
    );
    
    if (notification && notification.status === 'unread') {
        // Update status notifikasi
        notification.status = 'read';
        notification.readAt = new Date().toISOString();
        
        // Update unread count
        userAccount.unreadNotifications = Math.max(
            0, 
            (userAccount.unreadNotifications || 0) - 1
        );
        
        // Tambahkan ke broadcast.readBy
        const broadcast = this.state.data.broadcasts.find(b => b.id === broadcastId);
        if (broadcast) {
            if (!broadcast.readBy) broadcast.readBy = [];
            if (!broadcast.readBy.includes(this.state.currentUser.id)) {
                broadcast.readBy.push(this.state.currentUser.id);
            }
        }
        
        this.saveData();
        console.log(`✅ Broadcast ${broadcastId} marked as read by ${this.state.currentUser.name}`);
    }
}
    
    // ✅ PERBAIKAN: Hapus broadcast dengan cleanup
deleteBroadcast(broadcastId) {
    console.log('🗑️ Deleting broadcast:', broadcastId);
    
    const broadcastIndex = this.state.data.broadcasts.findIndex(b => b.id === broadcastId);
    
    if (broadcastIndex === -1) {
        alert('Broadcast tidak ditemukan!');
        return { success: false, message: 'Broadcast tidak ditemukan!' };
    }
    
    const broadcast = this.state.data.broadcasts[broadcastIndex];
    
    // HAPUS NOTIFIKASI DARI SEMUA USER
    this.state.data.accounts.forEach(account => {
        if (account.notifications && account.notifications.length > 0) {
            const beforeCount = account.notifications.length;
            account.notifications = account.notifications.filter(
                n => n.broadcastId !== broadcastId
            );
            
            // Update unread count
            if (account.unreadNotifications) {
                account.unreadNotifications = account.notifications.filter(n => n.status === 'unread').length;
            }
            
            console.log(`Cleared ${beforeCount - account.notifications.length} notifications for ${account.name}`);
        }
    });
    
    // Hapus broadcast dari array
    this.state.data.broadcasts.splice(broadcastIndex, 1);
    
    this.saveData();
    
    this.logActivity('broadcast_deleted', 
        `${this.state.currentUser.name} menghapus broadcast: "${broadcast.title}"`
    );
    
    alert('Broadcast berhasil dihapus!');
    return { success: true, message: 'Broadcast berhasil dihapus!' };
}

// ✅ METHOD BARU: Konfirmasi hapus
confirmDeleteBroadcast(broadcastId) {
    if (confirm('Yakin ingin menghapus broadcast ini?\nTindakan ini tidak dapat dibatalkan.')) {
        const result = this.deleteBroadcast(broadcastId);
        if (result.success) {
            this.render();
        }
    }
}
    
    // Resend broadcast
    resendBroadcast(broadcastId) {
        const broadcast = this.state.data.broadcasts.find(b => b.id === broadcastId);
        
        if (broadcast) {
            // Update sent time
            broadcast.sentAt = window.MBG_UTILS.getLocalDateTimeString();
            
            // Resend to recipients
            this.sendBroadcastToRecipients(broadcast);
            
            this.saveData();
            
            this.logActivity('broadcast_resent', 
                `${this.state.currentUser.name} mengirim ulang broadcast: "${broadcast.title}"`
            );
            
            return { success: true, message: 'Broadcast berhasil dikirim ulang!' };
        }
        
        return { success: false, message: 'Broadcast tidak ditemukan!' };
    }
    
    // Get unread broadcasts for current user
    getUnreadBroadcasts() {
        const currentUser = this.state.currentUser;
        const userAccount = this.state.data.accounts.find(acc => acc.id === currentUser.id);
        
        if (!userAccount || !userAccount.notifications) return [];
        
        const unreadNotifications = userAccount.notifications.filter(n => n.status === 'unread');
        const unreadBroadcasts = unreadNotifications.map(notification => {
            return this.state.data.broadcasts.find(b => b.id === notification.broadcastId);
        }).filter(b => b != null);
        
        return unreadBroadcasts;
    }
    
    // Show broadcast popup if any unread
    showBroadcastPopup() {
        const unreadBroadcasts = this.getUnreadBroadcasts().filter(b => b.popupEnabled);
        
        if (unreadBroadcasts.length > 0) {
            const broadcast = unreadBroadcasts[0]; // Show the latest one
            this.showModal('broadcastPopup', { broadcast: broadcast });
            
            // Mark popup as shown
            const userAccount = this.state.data.accounts.find(acc => acc.id === this.state.currentUser.id);
            if (userAccount && userAccount.notifications) {
                const notification = userAccount.notifications.find(n => n.broadcastId === broadcast.id);
                if (notification) {
                    notification.popupShown = true;
                    this.saveData();
                }
            }
        }
    }
    
    // Render broadcast management page
// ✅ PERBAIKAN: Render broadcast management page
renderBroadcastManagement() {
    const broadcasts = this.state.data.broadcasts || [];
    const classes = this.state.data.classes;
    
     // Gunakan setTimeout untuk memastikan DOM sudah dirender
    setTimeout(() => {
        this.setupBroadcastFormListeners();
    }, 100);

    return `
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">📢 Management Broadcast</h2>
                <div class="d-flex gap-2">
                    <button class="btn btn-success" onclick="app.showModal('createBroadcast')">
                        + Buat Broadcast Baru
                    </button>
                    <button class="btn btn-secondary" onclick="app.exportBroadcastData()">
                        📊 Export Data
                    </button>
                </div>
            </div>
            
            <!-- Tabs -->
            <div class="tabs">
                <button class="tab ${this.state.activeTab === 'broadcastCompose' ? 'active' : ''}" 
                        onclick="app.setActiveTab('broadcastCompose')">
                    Buat Pesan Baru
                </button>
                <button class="tab ${this.state.activeTab === 'broadcastHistory' ? 'active' : ''}" 
                        onclick="app.setActiveTab('broadcastHistory')">
                    Riwayat Broadcast
                </button>
            </div>
            
            <div class="card-body">
                ${this.state.activeTab === 'broadcastCompose' ? 
                    this.renderBroadcastComposer() : 
                    this.renderBroadcastHistory()
                }
            </div>
        </div>
    `;
}
    
    // Render broadcast composer
    renderBroadcastComposer() {
        const classes = this.state.data.classes || [];

        return `
            <div class="broadcast-composer">
                <form id="broadcastForm">
                    <div class="form-group">
                        <label class="form-label">Judul Pengumuman *</label>
                        <input type="text" class="form-control" id="broadcastTitle" 
                               placeholder="Masukkan judul pengumuman" required>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Isi Pesan *</label>
                        <textarea class="form-control" id="broadcastMessage" 
                                  rows="6" placeholder="Tulis isi pengumuman di sini..." required></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">🎯 Target Penerima</label>
                        <div class="target-selection">
                            <div class="target-option">
                                <input type="radio" id="targetAllStudents" name="targetType" value="all_students" checked>
                                <label for="targetAllStudents">Semua Siswa</label>
                            </div>
                            <div class="target-option">
                                <input type="radio" id="targetAllTeachers" name="targetType" value="all_teachers">
                                <label for="targetAllTeachers">Semua Guru</label>
                            </div>
                            <div class="target-option">
                                <input type="radio" id="targetSpecificClass" name="targetType" value="specific_class">
                                <label for="targetSpecificClass">Kelas Tertentu</label>
                                <select class="form-control form-select mt-1" id="targetClass" style="display: none;">
                                    <option value="">Pilih Kelas</option>
                                    ${this.state.data.classes.map(c => `
                                        <option value="${c.classID}">${c.name}</option>
                                    `).join('')}
                                </select>
                            </div>
                            <div class="target-option">
                                <input type="radio" id="targetRoleBased" name="targetType" value="role_based">
                                <label for="targetRoleBased">Role Tertentu</label>
                                <div class="role-selection mt-1" style="display: none;">
                                    <label><input type="checkbox" name="targetRoles" value="siswa"> Siswa</label>
                                    <label><input type="checkbox" name="targetRoles" value="guru"> Guru</label>
                                </div>
                            </div>
                            <div class="target-option">
                                <input type="radio" id="targetGlobal" name="targetType" value="global">
                                <label for="targetGlobal">Semua Pengguna (Global)</label>
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">
                            <input type="checkbox" id="broadcastPopup" checked> 
                            🔔 Tampilkan sebagai pop-up saat login
                        </label>
                        <small class="text-secondary">Pesan akan muncul sebagai popup saat penerima login</small>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="app.previewBroadcast()">
                            👁️ Preview
                        </button>
                        <button type="button" class="btn btn-primary" onclick="app.sendBroadcast()">
                            📤 Kirim Broadcast
                        </button>
                    </div>
                </form>
            </div>
        `;
    }

    // ✅ METHOD BARU: Setup broadcast form listeners setelah DOM ready
setupBroadcastFormListeners() {
    console.log('🔧 Setting up broadcast form listeners...');
    
    // Setup target selection toggles
    const targetRadios = document.querySelectorAll('input[name="targetType"]');
    console.log('Target radios found:', targetRadios.length);
    
    targetRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            console.log('Target changed to:', e.target.value);
            const targetClass = document.getElementById('targetClass');
            const roleSelection = document.querySelector('.role-selection');
            
            if (targetClass) {
                targetClass.style.display = e.target.value === 'specific_class' ? 'block' : 'none';
                console.log('Target class display:', targetClass.style.display);
            }
            if (roleSelection) {
                roleSelection.style.display = e.target.value === 'role_based' ? 'block' : 'none';
                console.log('Role selection display:', roleSelection.style.display);
            }
        });
        
        // Trigger change event untuk elemen yang sudah checked
        if (radio.checked) {
            radio.dispatchEvent(new Event('change'));
        }
    });
    
    // Setup form submit prevention
    const broadcastForm = document.getElementById('broadcastForm');
    if (broadcastForm) {
        broadcastForm.addEventListener('submit', (e) => {
            e.preventDefault();
            console.log('Form submit prevented');
        });
    }
    
    console.log('✅ Broadcast form listeners setup complete');
}
    
// ✅ PERBAIKAN: Render broadcast history dengan actions yang berfungsi
renderBroadcastHistory() {
    const broadcasts = this.state.data.broadcasts || [];
    
    if (broadcasts.length === 0) {
        return `<div class="text-center py-4"><p>Belum ada broadcast</p></div>`;
    }
    
    return `
        <div class="table-responsive">
            <table class="table">
                <thead>
                    <tr>
                        <th>Judul</th>
                        <th>Target</th>
                        <th>Status</th>
                        <th>Dibaca</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    ${broadcasts.map(broadcast => {
                        const readCount = broadcast.readBy ? broadcast.readBy.length : 0;
                        const totalRecipients = window.MBG_UTILS.calculateRecipients(broadcast, this.state.data.accounts);
                        
                        return `
                            <tr>
                                <td><strong>${broadcast.title}</strong></td>
                                <td>${this.getTargetDisplay(broadcast.targets)}</td>
                                <td><span class="badge badge-success">Terkirim</span></td>
                                <td>${readCount}/${totalRecipients}</td>
                                <td>
                                    <div class="btn-group">
                                        <button class="btn btn-sm btn-secondary" onclick="app.viewBroadcastDetail('${broadcast.id}')">
                                            👁️ Lihat
                                        </button>
                                        <button class="btn btn-sm btn-danger" onclick="app.confirmDeleteBroadcast('${broadcast.id}')">
                                            🗑️ Hapus
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}

// ✅ TAMBAHKAN METHOD BARU di script.js:

// Debug function untuk cek data MBG
debugMBGData() {
    console.log('=== 🐛 DEBUG MBG DATA ===');
    
    const student = this.state.currentUser;
    const today = window.MBG_UTILS.getLocalDateString();
    
    console.log('📅 Today:', today);
    console.log('👤 Student:', student.name);
    console.log('🆔 Student ID:', student.id);
    
    // Cek data di state
    console.log('📊 State uploads for today:', this.state.data.uploads[today]);
    
    const todayUpload = this.state.data.uploads[today] ? this.state.data.uploads[today][student.id] : null;
    console.log('📦 Today upload:', todayUpload);
    
    if (todayUpload) {
        console.log('🍱 MBG data in upload:', todayUpload.mbg);
        console.log('📝 Upload full structure:', JSON.stringify(todayUpload, null, 2));
        
        // Cek properti mbg
        console.log('🔍 Has mbg property?', 'mbg' in todayUpload);
        console.log('🔍 mbg type:', typeof todayUpload.mbg);
        console.log('🔍 mbg keys:', todayUpload.mbg ? Object.keys(todayUpload.mbg) : 'null');
    }
    
    // Cek dari localStorage langsung
    const rawData = localStorage.getItem('mbg_data');
    if (rawData) {
        const parsedData = JSON.parse(rawData);
        console.log('💾 From localStorage - uploads:', parsedData.uploads[today]);
        
        if (parsedData.uploads[today] && parsedData.uploads[today][student.id]) {
            console.log('💾 From localStorage - mbg:', parsedData.uploads[today][student.id].mbg);
        }
    }
    
    console.log('=== END DEBUG ===');
}

// Update helper method untuk MBG
updateMBGSummary() {
    const input = document.getElementById('mbgQuantity');
    const summary = document.getElementById('mbgSummaryQuantity');
    
    if (input && summary) {
        const value = parseInt(input.value) || 1;
        summary.textContent = value + ' ompreng';
        console.log('🔢 MBG Summary updated:', value);
    } else {
        console.error('❌ MBG input or summary not found!');
    }
}

// ✅ METHOD BARU: Get target display
getTargetDisplay(targets) {
    if (!targets) return 'Tidak diketahui';
    
    switch (targets.type) {
        case 'all_students': return 'Semua Siswa';
        case 'all_teachers': return 'Semua Guru';
        case 'specific_class': 
            const classObj = this.state.data.classes.find(c => c.classID === targets.classID);
            return classObj ? `Kelas ${classObj.name}` : 'Kelas Tertentu';
        case 'role_based': 
            return targets.roles ? targets.roles.map(r => 
                r === 'siswa' ? 'Siswa' : 'Guru'
            ).join(', ') : 'Role Tertentu';
        case 'global': return 'Semua Pengguna';
        default: return 'Tidak diketahui';
    }
}
    
    // Send broadcast handler
// ✅ PERBAIKAN: Send broadcast handler dengan error handling
sendBroadcast() {
    console.log('📢 Sending broadcast...');
    
    // Cari elements dengan null checking
    const titleElement = document.getElementById('broadcastTitle');
    const messageElement = document.getElementById('broadcastMessage');
    const targetTypeElement = document.querySelector('input[name="targetType"]:checked');
    
    console.log('Elements found:', { 
        title: titleElement, 
        message: messageElement, 
        target: targetTypeElement 
    });
    
    // Validasi elements
    if (!titleElement || !messageElement || !targetTypeElement) {
        console.error('Missing form elements:', {
            title: !!titleElement,
            message: !!messageElement,
            target: !!targetTypeElement
        });
        alert('Form broadcast tidak lengkap! Silakan refresh halaman.');
        return;
    }
    
    const titleValue = titleElement.value ? titleElement.value.trim() : '';
    const messageValue = messageElement.value ? messageElement.value.trim() : '';
    const targetTypeValue = targetTypeElement.value;
    
    console.log('Form values:', { titleValue, messageValue, targetTypeValue });
    
    if (!titleValue) {
        alert('Judul harus diisi!');
        return;
    }
    
    if (!messageValue) {
        alert('Isi pesan harus diisi!');
        return;
    }
    
    // Get popup checkbox
    const popupCheckbox = document.getElementById('broadcastPopup');
    const popupEnabled = popupCheckbox ? popupCheckbox.checked : false;
    
    // Build targets object
    let targets = { type: targetTypeValue };
    
    // Handle specific class target
    if (targetTypeValue === 'specific_class') {
        const classSelect = document.getElementById('targetClass');
        if (!classSelect || !classSelect.value) {
            alert('Pilih kelas terlebih dahulu!');
            return;
        }
        targets.classID = classSelect.value;
    }
    
    // Handle role-based target
    if (targetTypeValue === 'role_based') {
        const roleCheckboxes = document.querySelectorAll('input[name="targetRoles"]:checked');
        if (!roleCheckboxes || roleCheckboxes.length === 0) {
            alert('Pilih minimal satu role!');
            return;
        }
        targets.roles = Array.from(roleCheckboxes).map(cb => cb.value);
    }
    
    console.log('Broadcast data:', { 
        title: titleValue, 
        message: messageValue, 
        targets, 
        popupEnabled 
    });
    
    try {
        const result = this.createBroadcast({
            title: titleValue,
            message: messageValue,
            targets: targets,
            popupEnabled: popupEnabled
        });
        
        console.log('Broadcast result:', result);
        
        if (result.success) {
            alert(result.message);
            // Reset form
            if (titleElement) titleElement.value = '';
            if (messageElement) messageElement.value = '';
            // Switch to history tab
            this.setActiveTab('broadcastHistory');
            this.render();
        } else {
            alert(result.message);
        }
    } catch (error) {
        console.error('Error sending broadcast:', error);
        alert('Terjadi kesalahan saat mengirim broadcast: ' + error.message);
    }
 }
 
 // ✅ PERBAIKAN: Cek broadcast popup saat login
checkBroadcastOnLogin() {
    setTimeout(() => {
        const userAccount = this.state.data.accounts.find(
            acc => acc.id === this.state.currentUser.id
        );
        
        if (!userAccount || !userAccount.notifications) return;
        
        // Cari notifikasi unread dengan popup
        const unreadNotifications = userAccount.notifications.filter(
            n => n.status === 'unread' && n.popupShown === false
        );
        
        if (unreadNotifications.length > 0) {
            const latestNotification = unreadNotifications[0];
            const broadcast = this.state.data.broadcasts.find(
                b => b.id === latestNotification.broadcastId
            );
            
            if (broadcast && broadcast.popupEnabled) {
                this.showModal('broadcastPopup', { broadcast: broadcast });
                
                // Tandai popup sudah ditampilkan
                latestNotification.popupShown = true;
                this.saveData();
            }
        }
    }, 1500);
}

// ✅ TAMBAHKAN DI INIT() SETELAH RENDER:
init() {
    const savedUser = localStorage.getItem('mbg_currentUser');
    if (!savedUser) {
        window.location.href = 'index.html';
        return;
    }
    
    this.loadData();
    this.state.currentUser = JSON.parse(savedUser);
    this.render();
    this.setupEventListeners();
    
    // ✅ CHECK BROADCAST SETELAH LOGIN
    this.checkBroadcastOnLogin();
}

    // Preview broadcast
    previewBroadcast() {
        const title = document.getElementById('broadcastTitle');
        const message = document.getElementById('broadcastMessage');
        
    if (!titleElement || !messageElement) {
        console.error('Cannot preview: form elements not found');
        alert('Form tidak ditemukan!');
        return;
    }

    const titleValue = title.value || '[Judul Pengumuman]';
    const messageValue = message.value || '[Isi pesan akan ditampilkan di sini]';

     this.showModal('broadcastPreview', { title: titleValue, message: messageValue });
    }

    
    // View broadcast details
    viewBroadcast(broadcastId) {
        const broadcast = this.state.data.broadcasts.find(b => b.id === broadcastId);
        if (broadcast) {
            this.showModal('broadcastDetail', { broadcast: broadcast });
        }
    }
    
    // Export broadcast data
    exportBroadcastData() {
        const broadcasts = this.state.data.broadcasts || [];
        const classes = this.state.data.classes;
        
        const exportData = broadcasts.map(broadcast => {
            const recipientsCount = window.MBG_UTILS.calculateRecipients(broadcast, this.state.data.accounts);
            const readCount = broadcast.readBy.length;
            const targetName = window.MBG_UTILS.getTargetDisplayName(broadcast, classes);
            
            return {
                'Judul': broadcast.title,
                'Target': targetName,
                'Pesan': broadcast.message,
                'Popup': broadcast.popupEnabled ? 'Ya' : 'Tidak',
                'Status': broadcast.status === 'sent' ? 'Terkirim' : 'Draft',
                'Dibaca': `${readCount}/${recipientsCount}`,
                'Persentase Dibaca': recipientsCount > 0 ? `${Math.round((readCount/recipientsCount)*100)}%` : '0%',
                'Tanggal Kirim': window.MBG_UTILS.formatDateTime(broadcast.sentAt),
                'Pengirim': this.state.data.accounts.find(acc => acc.id === broadcast.sender)?.name || 'Unknown'
            };
        });
        
        this.exportCSV(exportData, `broadcast_data_${new Date().toISOString().split('T')[0]}.csv`);
    }

// ✅ TAMBAH METHOD: Export data MBG
exportMBGData() {
    const today = window.MBG_UTILS.getLocalDateString();
    const mbgData = [];
    
    // Kumpulkan semua data MBG
    Object.keys(this.state.data.uploads).forEach(date => {
        const uploads = this.state.data.uploads[date];
        Object.values(uploads).forEach(upload => {
            if (upload.mbg && upload.mbg.quantity > 0) {
                const student = this.state.data.accounts.find(s => s.id === upload.studentID);
                const classObj = student ? 
                    this.state.data.classes.find(c => c.classID === student.classID) : null;
                
                mbgData.push({
                    'Tanggal': window.MBG_UTILS.formatDate(date),
                    'Nama Siswa': student?.name || 'Tidak diketahui',
                    'Kelas': classObj?.name || 'Tidak diketahui',
                    'NIS': student?.nis || '-',
                    'Jumlah Input': upload.mbg.quantity,
                    'Jumlah Disetujui': upload.mbg.approvedQuantity || '-',
                    'Status': upload.mbg.status === 'approved' ? 'Disetujui' : 
                             upload.mbg.status === 'rejected' ? 'Ditolak' : 'Pending',
                    'Disetujui Oleh': upload.mbg.approvedBy || '-',
                    'Waktu Approval': upload.mbg.approvedAt ? 
                        window.MBG_UTILS.formatTime(upload.mbg.approvedAt) : '-',
                    'Catatan': upload.mbg.notes || '-'
                });
            }
        });
    });
    
    if (mbgData.length === 0) {
        alert('Belum ada data MBG untuk diexport!');
        return;
    }
    
    this.exportCSV(mbgData, `mbg_data_${today}.csv`);
}

// ✅ TAMBAH METHOD: Tampilkan detail MBG per kelas
showClassMBGDetail(classID) {
    const classObj = this.state.data.classes.find(c => c.classID === classID);
    const students = this.state.data.accounts.filter(
        acc => acc.role === 'siswa' && acc.classID === classID
    );
    
    const today = window.MBG_UTILS.getLocalDateString();
    const mbgData = [];
    
    students.forEach(student => {
        const upload = this.state.data.uploads[today] ? 
            this.state.data.uploads[today][student.id] : null;
        
        if (upload && upload.mbg && upload.mbg.quantity > 0) {
            mbgData.push({
                student: student,
                upload: upload,
                mbg: upload.mbg
            });
        }
    });
    
    this.showModal('classMBGDetail', { 
        classObj: classObj, 
        mbgData: mbgData,
        date: today 
    });
}

           // ✅ TAMBAH METHOD: Tampilkan detail MBG per kelas
showClassMBGDetail(classID) {
    const classObj = this.state.data.classes.find(c => c.classID === classID);
    const students = this.state.data.accounts.filter(
        acc => acc.role === 'siswa' && acc.classID === classID
    );
    
    const today = window.MBG_UTILS.getLocalDateString();
    const mbgData = [];
    
    students.forEach(student => {
        const upload = this.state.data.uploads[today] ? 
            this.state.data.uploads[today][student.id] : null;
        
        if (upload && upload.mbg && upload.mbg.quantity > 0) {
            mbgData.push({
                student: student,
                upload: upload,
                mbg: upload.mbg
            });
        }
    });
    
    this.showModal('classMBGDetail', { 
        classObj: classObj, 
        mbgData: mbgData,
        date: today 
    });
}


// ✅ PERBAIKAN STRUKTUR DATA: Di method uploadMeal() - bagian pembuatan data
uploadMeal(studentID, file, description, mbgQuantity = null) {
    return new Promise(async (resolve, reject) => {
        try {
            console.log('=== UPLOAD DEBUG ===');
            console.log('Student ID:', studentID);
            console.log('MBG Quantity Param:', mbgQuantity);
            console.log('Type of mbgQuantity:', typeof mbgQuantity);
            
            const compressedImage = await window.MBG_UTILS.compressImage(file);
            
            const today = window.MBG_UTILS.getLocalDateString();
            console.log('Today date string:', today);
            
            // Pastikan struktur uploads ada
            if (!this.state.data.uploads) {
                this.state.data.uploads = {};
            }
            
            if (!this.state.data.uploads[today]) {
                this.state.data.uploads[today] = {};
            }
            
            // ... existing validation code ...
            
            // ✅ PASTIKAN mbgQuantity TIDAK NULL/UNDEFINED
            let parsedMBG = 0;
            if (mbgQuantity !== null && mbgQuantity !== undefined) {
                parsedMBG = parseInt(mbgQuantity);
                if (isNaN(parsedMBG)) {
                    parsedMBG = 0;
                }
            }
            
            console.log('Final MBG quantity to save:', parsedMBG);
            
            // ✅ BUAT STRUKTUR MBG YANG BENAR
            const mbgData = {
                id: 'MBG_' + Date.now(),
                quantity: parsedMBG,
                status: 'pending',
                studentQuantity: parsedMBG,
                approvedQuantity: null,
                approvedBy: null,
                approvedAt: null,
                rejectedBy: null,
                rejectedAt: null,
                rejectionReason: null,
                notes: null,
                submittedAt: new Date().toISOString()
            };
            
            console.log('MBG Data structure:', mbgData);
            
            // ✅ SIMPAN DATA UPLOAD DENGAN MBG
            const uploadData = {
                id: window.MBG_UTILS.genID(),
                studentID: studentID,
                image: compressedImage,
                description: description,
                timestamp: window.MBG_UTILS.getLocalDateTimeString(),
                status: status,
                notes: null,
                needsApproval: needsApproval,
                approved: false,
                approvedBy: null,
                approvedAt: null,
                rejectedBy: null,
                rejectedAt: null,
                rejectionReason: null,
                qualityRating: null,
                qualityNotes: null,
                // ✅ INI YANG PENTING: mbg property
                mbg: mbgData
            };
            
            console.log('Full upload data:', uploadData);
            
            // Simpan ke state
            this.state.data.uploads[today][studentID] = uploadData;
            
            // DEBUG: Cek setelah simpan
            console.log('After save - Check MBG:', this.state.data.uploads[today][studentID].mbg);
            
            // Simpan ke localStorage
            this.saveData();
            
            // Cek ulang dari localStorage
            const storedData = JSON.parse(localStorage.getItem('mbg_data'));
            console.log('From localStorage:', storedData.uploads[today][studentID]?.mbg);
            
            // ... rest of the code ...
            
        } catch (error) {
            console.error('Upload error:', error);
            reject({ success: false, message: 'Gagal mengupload: ' + error.message });
        }
    });
}

// ✅ TAMBAHKAN DI script.js - debugging function
debugMBGData() {
    console.log('=== MBG DATA DEBUG ===');
    
    const today = window.MBG_UTILS.getLocalDateString();
    console.log('Today:', today);
    
    // Cek struktur data
    console.log('Data structure:', this.state.data);
    
    // Cek uploads untuk hari ini
    console.log('Uploads today:', this.state.data.uploads[today]);
    
    if (this.state.data.uploads[today]) {
        Object.entries(this.state.data.uploads[today]).forEach(([studentID, upload]) => {
            console.log(`Student ${studentID}:`, {
                hasMBG: !!upload.mbg,
                mbgData: upload.mbg,
                mbgQuantity: upload.mbg?.quantity,
                mbgStatus: upload.mbg?.status
            });
        });
    }
    
    // Hitung total
    const mbgStats = this.calculateTodayMBG();
    console.log('MBG Stats:', mbgStats);
    
    console.log('=== END DEBUG ===');
}

    

// ✅ PERBAIKAN: Di method approveMeal() - tambah parameter mbgApprovedQuantity
approveMeal(studentID, date, approvedBy, qualityRating = null, qualityNotes = null, mbgApprovedQuantity = null) {
    if (this.state.data.uploads[date] && this.state.data.uploads[date][studentID]) {
        const upload = this.state.data.uploads[date][studentID];
        
        // Cek jika upload terlambat
        const deadline = new Date();
        const [hours, minutes] = this.state.data.settings.uploadDeadline.split(':');
        deadline.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        
        const uploadTime = new Date(upload.timestamp);
        const isLate = uploadTime > deadline;
        
        // UPDATE STATUS
        upload.status = isLate ? 'terlambat' : 'lengkap';
        upload.needsApproval = false;
        upload.approved = true;
        upload.approvedBy = approvedBy;
        upload.approvedAt = window.MBG_UTILS.getLocalDateTimeString();
        upload.qualityRating = qualityRating;
        upload.qualityNotes = qualityNotes;
        
        // ✅ UPDATE MBG STATUS JIKA ADA
        if (upload.mbg && upload.mbg.quantity > 0) {
            const approvedQty = mbgApprovedQuantity !== null ? mbgApprovedQuantity : upload.mbg.quantity;
            
            upload.mbg.status = 'approved';
            upload.mbg.approvedQuantity = approvedQty;
            upload.mbg.approvedBy = approvedBy;
            upload.mbg.approvedAt = window.MBG_UTILS.getLocalDateTimeString();
            
            // Jika jumlah yang diapprove berbeda dengan input siswa
            if (approvedQty !== upload.mbg.quantity) {
                upload.mbg.notes = `Disetujui: ${approvedQty} (Siswa input: ${upload.mbg.quantity})`;
            }
        }
        
        this.saveData();
        
        const student = this.state.data.accounts.find(acc => acc.id === studentID);
        
        // Log activity dengan info MBG
        if (upload.mbg && upload.mbg.quantity > 0) {
            const mbgQty = upload.mbg.approvedQuantity || upload.mbg.quantity;
            this.logActivity('mbg_approved', 
                `${approvedBy} menyetujui ${mbgQty} MBG dari ${student.name}`
            );
        } else {
            this.logActivity('meal_approved', 
                `${approvedBy} menyetujui upload makanan ${student.name}`
            );
        }
        
        return { 
            success: true, 
            message: 'Foto disetujui' + (upload.mbg ? ` (${upload.mbg.approvedQuantity} MBG)` : ''),
            mbgApproved: upload.mbg ? upload.mbg.approvedQuantity : null
        };
    }
    return { success: false, message: 'Data upload tidak ditemukan' };
}
    
    // Method untuk reject upload
// ✅ PERBAIKAN: Di method rejectMeal() - handle MBG
rejectMeal(studentID, date, rejectedBy, rejectionReason) {
    if (this.state.data.uploads[date] && this.state.data.uploads[date][studentID]) {
        const upload = this.state.data.uploads[date][studentID];
        
        // UPDATE STATUS
        upload.status = 'rejected';
        upload.needsApproval = false;
        upload.approved = false;
        upload.rejectedBy = rejectedBy;
        upload.rejectedAt = window.MBG_UTILS.getLocalDateTimeString();
        upload.rejectionReason = rejectionReason;
        
        // ✅ UPDATE MBG STATUS
        if (upload.mbg && upload.mbg.quantity > 0) {
            upload.mbg.status = 'rejected';
            upload.mbg.rejectedBy = rejectedBy;
            upload.mbg.rejectedAt = window.MBG_UTILS.getLocalDateTimeString();
            upload.mbg.rejectionReason = rejectionReason;
        }
        
        this.saveData();
        
        const student = this.state.data.accounts.find(acc => acc.id === studentID);
        
        // Log activity dengan info MBG
        if (upload.mbg && upload.mbg.quantity > 0) {
            this.logActivity('mbg_rejected', 
                `${rejectedBy} menolak ${upload.mbg.quantity} MBG dari ${student.name} - Alasan: ${rejectionReason}`
            );
        } else {
            this.logActivity('meal_rejected', 
                `${rejectedBy} menolak upload makanan ${student.name} - Alasan: ${rejectionReason}`
            );
        }
        
        return { success: true, message: 'Foto ditolak' };
    }
    return { success: false, message: 'Data upload tidak ditemukan' };
}
    
    // Method untuk get pending approvals count
    getPendingApprovalsCount() {
        // PERBAIKAN: Gunakan local date string
        const today = window.MBG_UTILS.getLocalDateString();
        const todayUploads = this.state.data.uploads[today] ? Object.values(this.state.data.uploads[today]) : [];
        return todayUploads.filter(upload => upload.status === 'pending').length;
    }
    
    // PERBAIKAN: Method untuk mendapatkan status upload di tanggal tertentu - FIX TIMEZONE
    getUploadStatusForDate(studentID, date) {
        // 'date' parameter sudah dalam format local date string
        // Langsung cek di storage dengan key yang sama
        if (!this.state.data.uploads[date] || !this.state.data.uploads[date][studentID]) {
            return 'empty';
        }
        
        const upload = this.state.data.uploads[date][studentID];
        return upload.status;
    }
    
    // PERBAIKAN: Method untuk generate data kalender - FIX TIMEZONE BUG
    generateCalendarData(month, year) {
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDay = firstDay.getDay(); // 0 = Minggu, 1 = Senin, etc.
        
        const calendarData = [];
        const today = new Date();
        const todayLocalString = window.MBG_UTILS.getLocalDateString(today);
        
        // Tambah hari kosong di awal
        for (let i = 0; i < startingDay; i++) {
            calendarData.push({ day: null, status: 'empty' });
        }
        
        // Tambah hari dalam bulan - PERBAIKAN: Gunakan local date string
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            
            // PERBAIKAN PENTING: Gunakan getLocalDateString() bukan toISOString()
            const dateString = window.MBG_UTILS.getLocalDateString(date);
            
            const status = this.getUploadStatusForDate(this.state.currentUser.id, dateString);
            
            // PERBAIKAN: Bandingkan dengan local date string, bukan Date object
            const isToday = todayLocalString === dateString;
            
            calendarData.push({
                day: day,
                date: dateString, // Sekarang menggunakan local date string
                status: status,
                isToday: isToday,
                hasUpload: status !== 'empty'
            });
        }
        
        return calendarData;
    }
    
    // Method untuk navigasi kalender
    navigateCalendar(direction) {
        if (direction === 'prev') {
            if (this.state.calendar.currentMonth === 0) {
                this.state.calendar.currentMonth = 11;
                this.state.calendar.currentYear--;
            } else {
                this.state.calendar.currentMonth--;
            }
        } else if (direction === 'next') {
            if (this.state.calendar.currentMonth === 11) {
                this.state.calendar.currentMonth = 0;
                this.state.calendar.currentYear++;
            } else {
                this.state.calendar.currentMonth++;
            }
        }
        
        this.render();
    }
    
    // Method untuk render kalender
    renderCalendar() {
        const { currentMonth, currentYear } = this.state.calendar;
        const monthNames = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];
        
        const calendarData = this.generateCalendarData(currentMonth, currentYear);
        const dayNames = ['Mg', 'Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb'];
        
        return `
            <div class="calendar">
                <div class="calendar-header">
                    <div class="calendar-nav">
                        <button class="btn btn-sm btn-secondary" onclick="app.navigateCalendar('prev')">‹</button>
                        <h3 class="calendar-title">${monthNames[currentMonth]} ${currentYear}</h3>
                        <button class="btn btn-sm btn-secondary" onclick="app.navigateCalendar('next')">›</button>
                    </div>
                </div>
                
                <div class="calendar-grid">
                    <!-- Header hari -->
                    ${dayNames.map(day => `
                        <div class="calendar-day-header">${day}</div>
                    `).join('')}
                    
                    <!-- Hari dalam bulan -->
                    ${calendarData.map(dayData => {
                        if (dayData.day === null) {
                            return `<div class="calendar-day empty"></div>`;
                        }
                        
                        const statusClass = `status-${dayData.status}`;
                        const todayClass = dayData.isToday ? 'today' : '';
                        const uploadClass = dayData.hasUpload ? 'has-upload' : '';
                        
                        return `
                            <div class="calendar-day ${statusClass} ${todayClass} ${uploadClass}" 
                                 onclick="app.showDailyDetail('${dayData.date}')"
                                 title="${window.MBG_UTILS.formatDate(dayData.date)} - Status: ${dayData.status}">
                                ${dayData.day}
                            </div>
                        `;
                    }).join('')}
                </div>
                
                <!-- Legend -->
                <div class="calendar-legend">
                    <div class="legend-item">
                        <div class="legend-color empty"></div>
                        <span>Belum Upload</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color pending"></div>
                        <span>Menunggu</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color approved"></div>
                        <span>Disetujui</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color late"></div>
                        <span>Terlambat</span>
                    </div>
                    <div class="legend-item">
                        <div class="legend-color rejected"></div>
                        <span>Ditolak</span>
                    </div>
                </div>
            </div>
        `;
    }

    // ✅ TAMBAH METHOD BARU di script.js - setelah method lainnya

// Method untuk approve dengan MBG
handleApproveUploadWithMBG(studentID, date) {
    let qualityRating = null;
    let qualityNotes = null;
    let mbgApprovedQuantity = null;
    
    // Get quality rating jika ada
    if (this.state.data.settings.enablePhotoReview) {
        const activeStars = document.querySelectorAll('.rating-star.active');
        if (activeStars.length > 0) {
            qualityRating = activeStars.length;
        }
        qualityNotes = document.getElementById('qualityNotes')?.value || null;
    }
    
    // Get edited MBG quantity jika ada
    const mbgEditInput = document.getElementById('mbgEditQuantity');
    if (mbgEditInput) {
        const editedQuantity = parseInt(mbgEditInput.value) || 0;
        mbgApprovedQuantity = editedQuantity;
    }
    
    const result = this.approveMeal(studentID, date, this.state.currentUser.name, 
                                   qualityRating, qualityNotes, mbgApprovedQuantity);
    
    alert(result.message);
    this.closeModal();
    this.render();
}

// ✅ PERBAIKAN: Helper methods untuk MBG
incrementMBG() {
    const input = document.getElementById('mbgQuantity');
    if (input) {
        const current = parseInt(input.value) || 1;
        if (current < 50) {
            input.value = current + 1;
            this.updateMBGSummary();
        }
    } else {
        console.error('❌ mbgQuantity input not found!');
    }
}

decrementMBG() {
    const input = document.getElementById('mbgQuantity');
    if (input) {
        const current = parseInt(input.value) || 1;
        if (current > 1) {
            input.value = current - 1;
            this.updateMBGSummary();
        }
    } else {
        console.error('❌ mbgQuantity input not found!');
    }
}

updateMBGSummary() {
    const input = document.getElementById('mbgQuantity');
    const summary = document.getElementById('mbgSummaryQuantity');
    
    if (input && summary) {
        const value = parseInt(input.value) || 1;
        summary.textContent = value + ' ompreng';
    }
}

// ✅ PERBAIKAN: Method handleUploadMeal()
handleUploadMeal() {
    console.log('🔍 === HANDLE UPLOAD MEAL START ===');
    
    try {
        const fileInput = document.getElementById('mealImage');
        const descriptionInput = document.getElementById('mealDescription');
        const mbgInput = document.getElementById('mbgQuantity');
        
        // Debug semua input
        console.log('📁 File input exists?', !!fileInput);
        console.log('📁 File selected?', fileInput?.files?.length);
        console.log('📝 Description input:', descriptionInput?.value);
        console.log('🍱 MBG input element:', mbgInput);
        console.log('🍱 MBG input value:', mbgInput?.value);
        
        // Validasi file
        if (!fileInput || !fileInput.files.length) {
            alert('Pilih foto makanan terlebih dahulu!');
            return;
        }
        
        // Validasi MBG input
        if (!mbgInput) {
            alert('Input MBG tidak ditemukan! Refresh halaman dan coba lagi.');
            return;
        }
        
        const mbgQuantity = parseInt(mbgInput.value);
        console.log('🔢 Parsed MBG Quantity:', mbgQuantity);
        
        if (isNaN(mbgQuantity) || mbgQuantity < 1) {
            alert('Masukkan jumlah ompreng yang valid (minimal 1)!');
            return;
        }
        
        const file = fileInput.files[0];
        const description = descriptionInput?.value || '';
        
        console.log('📄 File info:', {
            name: file.name,
            size: file.size,
            type: file.type
        });
        
        const uploadButton = document.getElementById('uploadButton');
        if (!uploadButton) {
            alert('Tombol upload tidak ditemukan!');
            return;
        }
        
        // Disable button
        uploadButton.disabled = true;
        uploadButton.textContent = 'Mengupload...';
        
        console.log('🚀 Starting upload process...');
        
        // Panggil uploadMeal
        this.uploadMeal(
            this.state.currentUser.id, 
            file, 
            description, 
            mbgQuantity
        )
        .then(result => {
            console.log('✅ Upload result:', result);
            alert(result.message);
            this.closeModal();
            this.render();
        })
        .catch(error => {
            console.error('❌ Upload error:', error);
            alert(error.message || 'Gagal mengupload! Silakan coba lagi.');
        })
        .finally(() => {
            uploadButton.disabled = false;
            uploadButton.textContent = '📤 Upload & Kirim Data';
            console.log('🔍 === HANDLE UPLOAD MEAL END ===');
        });
        
    } catch (error) {
        console.error('❌ Handle upload error:', error);
        alert('Terjadi kesalahan: ' + error.message);
        
        // Reset button state
        const uploadButton = document.getElementById('uploadButton');
        if (uploadButton) {
            uploadButton.disabled = false;
            uploadButton.textContent = '📤 Upload & Kirim Data';
        }
    }
}

// ✅ PERBAIKAN: Method calculateTodayMBG()
calculateTodayMBG() {
    const today = window.MBG_UTILS.getLocalDateString();
    console.log('📅 Calculate MBG for:', today);
    
    const uploads = this.state.data.uploads[today] || {};
    console.log('📊 Uploads found:', Object.keys(uploads).length);
    
    let totalApprovedMBG = 0;
    let totalPendingMBG = 0;
    let classMBG = {};
    let pendingClasses = [];
    
    Object.entries(uploads).forEach(([studentID, upload]) => {
        console.log(`👨‍🎓 Checking student ${studentID}:`, {
            hasMBG: !!upload.mbg,
            mbg: upload.mbg
        });
        
        if (upload.mbg && upload.mbg.quantity > 0) {
            console.log(`🍱 Found MBG: ${upload.mbg.quantity} - Status: ${upload.mbg.status}`);
            
            const student = this.state.data.accounts.find(s => s.id === studentID);
            const className = student ? 
                this.state.data.classes.find(c => c.classID === student.classID)?.name : 'Tidak diketahui';
            
            if (upload.mbg.status === 'approved') {
                const qty = upload.mbg.approvedQuantity || upload.mbg.quantity;
                totalApprovedMBG += qty;
                
                if (className) {
                    classMBG[className] = (classMBG[className] || 0) + qty;
                }
                console.log(`✅ Added ${qty} to approved total`);
            } else if (upload.mbg.status === 'pending') {
                totalPendingMBG += upload.mbg.quantity;
                
                if (className && !pendingClasses.includes(className)) {
                    pendingClasses.push(className);
                }
                console.log(`⏳ Added ${upload.mbg.quantity} to pending total`);
            }
        }
    });
    
    console.log('📈 Final MBG Stats:', {
        totalApproved: totalApprovedMBG,
        totalPending: totalPendingMBG,
        classTotals: classMBG,
        pendingClasses: pendingClasses
    });
    
    return {
        totalApproved: totalApprovedMBG,
        totalPending: totalPendingMBG,
        classTotals: classMBG,
        pendingClasses: pendingClasses,
        date: today
    };
}


    
    // PERBAIKAN: Method untuk show detail harian - konsisten dengan local date
    showDailyDetail(date) {
        // 'date' parameter sudah local date string dari kalender
        const upload = this.state.data.uploads[date] ? this.state.data.uploads[date][this.state.currentUser.id] : null;
        
        if (!upload) {
            // PERBAIKAN: Format date yang konsisten
            alert(`Tidak ada upload pada ${window.MBG_UTILS.formatDate(date)}`);
            return;
        }
        
        this.showModal('dailyDetail', { date: date, upload: upload });
    }

    // Enhanced delete class dengan multiple options
    handleDeleteClass(classID) {
        // Cek siswa di kelas
        const studentsInClass = this.state.data.accounts.filter(
            acc => acc.role === 'siswa' && acc.classID === classID
        );
        
        if (studentsInClass.length > 0) {
            // Tampilkan modal konfirmasi dengan opsi
            this.showModal('confirmDeleteClass', { 
                classID: classID, 
                students: studentsInClass 
            });
            return;
        }
        
        // Jika tidak ada siswa, langsung hapus
        this.deleteClassConfirmed(classID);
    }
    
    // Method untuk hapus kelas setelah konfirmasi (tanpa siswa)
    deleteClassConfirmed(classID) {
        const classObj = this.state.data.classes.find(c => c.classID === classID);
        
        this.state.data.classes = this.state.data.classes.filter(c => c.classID !== classID);
        this.saveData();
        
        this.logActivity('class_deleted', `${this.state.currentUser.name} menghapus kelas: ${classObj.name}`);
        alert('Kelas berhasil dihapus!');
        this.render();
    }
    
    // Force delete class dengan semua siswa (berbahaya)
    forceDeleteClass(classID) {
        if (!confirm('⚠️ PERINGATAN TINGGI!\n\nIni akan menghapus kelas DAN SEMUA SISWA di dalamnya. Data siswa akan hilang permanen dan tidak dapat dikembalikan.\n\nYakin ingin melanjutkan?')) {
            return;
        }
        
        const classObj = this.state.data.classes.find(c => c.classID === classID);
        const studentsInClass = this.state.data.accounts.filter(
            acc => acc.role === 'siswa' && acc.classID === classID
        );
        
        // Hapus semua siswa di kelas tersebut
        this.state.data.accounts = this.state.data.accounts.filter(
            acc => !(acc.role === 'siswa' && acc.classID === classID)
        );
        
        // Hapus kelas
        this.state.data.classes = this.state.data.classes.filter(c => c.classID !== classID);
        this.saveData();
        
        this.logActivity('class_force_deleted', `${this.state.currentUser.name} menghapus paksa kelas: ${classObj.name} beserta ${studentsInClass.length} siswa`);
        alert(`Kelas "${classObj.name}" dan ${studentsInClass.length} siswa di dalamnya telah dihapus!`);
        this.closeModal();
        this.render();
    }
    
    // Transfer students to another class before deletion
    showTransferStudentsModal(classID) {
        const students = this.state.data.accounts.filter(
            acc => acc.role === 'siswa' && acc.classID === classID
        );
        const otherClasses = this.state.data.classes.filter(c => c.classID !== classID);
        const classToDelete = this.state.data.classes.find(c => c.classID === classID);
        
        if (otherClasses.length === 0) {
            alert('Tidak ada kelas lain yang tersedia untuk memindahkan siswa. Silakan buat kelas lain terlebih dahulu.');
            return;
        }
        
        this.showModal('transferStudents', { 
            classID: classID,
            classToDelete: classToDelete,
            students: students,
            otherClasses: otherClasses
        });
    }
    
    // Handle student transfer
    handleTransferStudents(classID, targetClassID) {
        const studentsToTransfer = this.state.data.accounts.filter(
            acc => acc.role === 'siswa' && acc.classID === classID
        );
        const targetClass = this.state.data.classes.find(c => c.classID === targetClassID);
        const sourceClass = this.state.data.classes.find(c => c.classID === classID);
        
        // Update class for each student
        studentsToTransfer.forEach(student => {
            student.classID = targetClassID;
        });
        
        // Update student counts
        targetClass.studentCount += studentsToTransfer.length;
        sourceClass.studentCount = 0;
        
        this.saveData();
        
        this.logActivity('students_transferred', 
            `${this.state.currentUser.name} memindahkan ${studentsToTransfer.length} siswa dari ${sourceClass.name} ke ${targetClass.name}`
        );
        
        alert(`Berhasil memindahkan ${studentsToTransfer.length} siswa dari ${sourceClass.name} ke ${targetClass.name}`);
        
        // Now delete the empty class
        this.deleteClassConfirmed(classID);
    }
    
    updateStudentNotes(studentID, date, notes) {
        if (this.state.data.uploads[date] && this.state.data.uploads[date][studentID]) {
            this.state.data.uploads[date][studentID].notes = notes;
            this.saveData();
            
            const student = this.state.data.accounts.find(acc => acc.id === studentID);
            this.logActivity('notes_updated', `${this.state.currentUser.name} memberi catatan untuk ${student.name}`);
            
            return { success: true, message: 'Catatan berhasil disimpan' };
        }
        return { success: false, message: 'Data upload tidak ditemukan' };
    }
    
    updateUploadDeadline(deadline) {
        this.state.data.settings.uploadDeadline = deadline;
        this.saveData();
        this.logActivity('settings_updated', `${this.state.currentUser.name} mengubah batas waktu upload menjadi ${deadline}`);
        return { success: true, message: 'Batas waktu upload berhasil diubah' };
    }
    
    // Update approval settings
    updateApprovalSettings(approvalMode, enablePhotoReview) {
        this.state.data.settings.approvalMode = approvalMode;
        this.state.data.settings.enablePhotoReview = enablePhotoReview;
        this.saveData();
        
        this.logActivity('approval_settings_updated', 
            `${this.state.currentUser.name} mengubah pengaturan approval: Mode ${approvalMode}, Review: ${enablePhotoReview}`
        );
        
        return { success: true, message: 'Pengaturan approval berhasil diubah' };
    }
    
    // PERBAIKAN: Di logActivity juga gunakan local datetime
    logActivity(type, message) {
        const activity = {
            id: window.MBG_UTILS.genID(),
            type: type,
            message: message,
            timestamp: window.MBG_UTILS.getLocalDateTimeString(), // ✅ Gunakan local
            user: this.state.currentUser ? this.state.currentUser.name : 'system'
        };
        
        this.state.data.activityLogs.unshift(activity);
        this.saveData();
    }
    
    exportCSV(data, filename) {
        let csvContent = "data:text/csv;charset=utf-8,";
        const headers = Object.keys(data[0]);
        csvContent += headers.join(",") + "\r\n";
        
        data.forEach(row => {
            const values = headers.map(header => {
                let value = row[header];
                if (typeof value === 'string' && value.includes(',')) {
                    value = `"${value}"`;
                }
                return value;
            });
            csvContent += values.join(",") + "\r\n";
        });
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
    showModal(modalType, data = {}) {
        this.state.modal = { type: modalType, data: data };
        this.render();
    }
    
    closeModal() {
        this.state.modal = null;
        this.render();
    }
    
    // ✅ METHOD BARU: Set active tab untuk broadcast
setActiveTab(tab) {
    this.state.activeTab = tab;
    this.render();
}

// ✅ METHOD BARU: Show modal create broadcast
showCreateBroadcastModal() {
    this.showModal('createBroadcast');
}

    // Method untuk ganti tab di guru dashboard
    setActiveTab(tab) {
        this.state.activeTab = tab;
        this.render();
    }
    
    render() {
        const app = document.getElementById('app');
        if (!app) return;
        
        let content = '';
        
        if (this.state.modal) {
            content += this.renderModal();
        }
        
        if (this.state.currentUser) {
            switch (this.state.currentUser.role) {
                case 'owner':
                    content += this.renderOwnerDashboard();
                    break;
                case 'guru':
                    content += this.renderGuruDashboard();
                    break;
                case 'siswa':
                    content += this.renderSiswaDashboard();
                    break;
            }
        }
        
        app.innerHTML = content;
        this.setupModalEventListeners();
    }
    
renderModal() {
    const modal = this.state.modal;
    let modalContent = '';
    
    switch (modal.type) {
        case 'addClass':
            modalContent = `
                <div class="modal-header">
                    <h3 class="modal-title">Tambah Kelas Baru</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="addClassForm">
                        <div class="form-group">
                            <label class="form-label">Nama Kelas</label>
                            <input type="text" class="form-control" id="className" placeholder="Contoh: X IPA 1, XII IPS 3" required>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
                    <button class="btn btn-primary" onclick="app.handleAddClass()">Simpan</button>
                </div>
            `;
            break;
            
        case 'addUser':
            modalContent = `
                <div class="modal-header">
                    <h3 class="modal-title">Tambah Pengguna Baru</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="addUserForm">
                        <div class="form-group">
                            <label class="form-label">Role</label>
                            <select class="form-control form-select" id="userRole" required>
                                <option value="">Pilih Role</option>
                                <option value="guru">Guru</option>
                                <option value="siswa">Siswa</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Nama Lengkap</label>
                            <input type="text" class="form-control" id="userName" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Username</label>
                            <input type="text" class="form-control" id="userUsername" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Email</label>
                            <input type="email" class="form-control" id="userEmail" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Password</label>
                            <input type="password" class="form-control" id="userPassword" required>
                        </div>
                        <div class="form-group" id="classSelectionGroup" style="display: none;">
                            <label class="form-label">Kelas</label>
                            <input type="text" class="form-control" id="userClassName" placeholder="Ketik nama kelas (Contoh: X IPA 1)" required>
                            <small class="text-secondary">Kelas akan dibuat otomatis jika belum ada</small>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
                    <button class="btn btn-primary" onclick="app.handleAddUser()">Simpan</button>
                </div>
            `;
            break;
            
// ✅ PERBAIKAN: Di renderModal() - case 'uploadMeal'
case 'uploadMeal':
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">Upload Makanan Hari Ini</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <form id="uploadMealForm" onsubmit="return false;">
                <div class="form-group">
                    <label class="form-label">Foto Makanan</label>
                    <div class="upload-area" id="uploadArea">
                        <div class="upload-icon">📷</div>
                        <p class="upload-text">Klik atau seret gambar ke sini</p>
                        <p class="text-secondary">Format: JPG/PNG (Maks. 5MB)</p>
                        <input type="file" id="mealImage" accept="image/jpeg,image/png" style="display: none;">
                    </div>
                    <img id="imagePreview" class="upload-preview hidden">
                </div>
                
                <!-- ✅ PERBAIKAN: Input MBG dengan ID yang BENAR -->
                <div class="form-group">
                    <div class="mbg-counter-header">
                        <label class="form-label" for="mbgQuantity">🍱 Jumlah Ompreng (MBG) *</label>
                        <div class="mbg-info-badge" title="Jumlah ompreng yang dibawa hari ini">
                            ℹ️ Wajib diisi
                        </div>
                    </div>
                    <div class="mbg-input-group">
                        <button type="button" class="mbg-btn" onclick="app.decrementMBG()">-</button>
                        <input type="number" class="form-control mbg-quantity" 
                               id="mbgQuantity" 
                               name="mbgQuantity"
                               value="1" 
                               min="1" 
                               max="50" 
                               required 
                               placeholder="Jumlah ompreng">
                        <button type="button" class="mbg-btn" onclick="app.incrementMBG()">+</button>
                    </div>
                    <small class="text-secondary">
                        Masukkan jumlah ompreng yang Anda bawa hari ini. 
                        Data akan diverifikasi oleh guru.
                    </small>
                </div>
                
                <div class="form-group">
                    <label class="form-label" for="mealDescription">Deskripsi Makanan</label>
                    <textarea class="form-control" id="mealDescription" rows="3" 
                              placeholder="Deskripsi singkat tentang makanan Anda"></textarea>
                </div>
                
                <div class="mbg-summary-card">
                    <div class="mbg-summary-header">
                        <span>📋 Rangkuman Upload</span>
                    </div>
                    <div class="mbg-summary-content">
                        <div class="mbg-summary-item">
                            <span>Jumlah MBG:</span>
                            <span id="mbgSummaryQuantity">1</span>
                        </div>
                        <div class="mbg-summary-item">
                            <span>Status:</span>
                            <span class="badge badge-pending">⏳ Pending Approval</span>
                        </div>
                    </div>
                </div>
            </form>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
            <button class="btn btn-primary" id="uploadButton" onclick="app.handleUploadMeal()">
                📤 Upload & Kirim Data
            </button>
        </div>
    `;
    break;

        case 'studentNotes':
            // PERBAIKAN: Gunakan local date string
            const today = window.MBG_UTILS.getLocalDateString();
            const student = this.state.data.accounts.find(acc => acc.id === modal.data.studentID);
            const upload = this.state.data.uploads[today] ? this.state.data.uploads[today][modal.data.studentID] : null;
            
            modalContent = `
                <div class="modal-header">
                    <h3 class="modal-title">Catatan untuk ${student ? student.name : 'Siswa'}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    ${upload ? `
                        <div class="mb-3">
                            <img src="${upload.image}" class="upload-preview w-100">
                            <p class="mt-2">${upload.description || 'Tidak ada deskripsi'}</p>
                            ${upload.status === 'rejected' ? `
                                <div class="rejection-reason">
                                    <strong>Alasan Penolakan:</strong> ${upload.rejectionReason}
                                </div>
                            ` : ''}
                        </div>
                    ` : '<p class="text-center">Siswa belum mengupload hari ini</p>'}
                    <div class="form-group">
                        <label class="form-label">Catatan Guru</label>
                        <textarea class="form-control" id="studentNotes" rows="3" placeholder="Berikan catatan untuk siswa">${upload && upload.notes ? upload.notes : ''}</textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
                    <button class="btn btn-primary" onclick="app.handleSaveNotes('${modal.data.studentID}', '${today}')">Simpan Catatan</button>
                </div>
            `;
            break;
            
        case 'settings':
            modalContent = `
                <div class="modal-header">
                    <h3 class="modal-title">Pengaturan Sistem</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="settingsForm">
                        <div class="form-group">
                            <label class="form-label">Batas Waktu Upload (HH:MM)</label>
                            <input type="time" class="form-control" id="uploadDeadline" value="${this.state.data.settings.uploadDeadline}" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Nama Sekolah</label>
                            <input type="text" class="form-control" id="schoolName" value="${this.state.data.settings.schoolName}" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Tahun Ajaran</label>
                            <input type="text" class="form-control" id="academicYear" value="${this.state.data.settings.currentAcademicYear}" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Mode Approval Foto</label>
                            <select class="form-control form-select" id="approvalMode" required>
                                <option value="auto" ${this.state.data.settings.approvalMode === 'auto' ? 'selected' : ''}>Auto-approve</option>
                                <option value="manual" ${this.state.data.settings.approvalMode === 'manual' ? 'selected' : ''}>Manual Approval</option>
                            </select>
                            <small class="text-secondary">
                                Auto-approve: Foto langsung disetujui. Manual: Butuh konfirmasi guru.
                            </small>
                        </div>
                        <div class="form-group">
                            <label class="form-label">
                                <input type="checkbox" id="enablePhotoReview" ${this.state.data.settings.enablePhotoReview ? 'checked' : ''}> 
                                Aktifkan Review Kualitas Foto
                            </label>
                            <small class="text-secondary">
                                Guru bisa memberikan rating dan catatan kualitas foto
                            </small>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
                    <button class="btn btn-primary" onclick="app.handleSaveSettings()">Simpan Pengaturan</button>
                </div>
            `;
            break;

case 'classMBGDetail':
    const classObj = modal.data.classObj;
    const mbgData = modal.data.mbgData;
    const mbgDate = modal.data.date;
    
    const totalSubmitted = mbgData.reduce((sum, d) => sum + d.mbg.quantity, 0);
    const totalApproved = mbgData
        .filter(d => d.mbg.status === 'approved')
        .reduce((sum, d) => sum + (d.mbg.approvedQuantity || d.mbg.quantity), 0);
    
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">🍱 Detail MBG - ${classObj.name}</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <div class="mb-3">
                <p><strong>Tanggal:</strong> ${window.MBG_UTILS.formatDate(mbgDate)}</p>
                <div class="mbg-stats-mini">
                    <div class="mbg-stat-mini">
                        <div class="mbg-stat-mini-value">${totalSubmitted}</div>
                        <div class="mbg-stat-mini-label">Total Diajukan</div>
                    </div>
                    <div class="mbg-stat-mini">
                        <div class="mbg-stat-mini-value">${totalApproved}</div>
                        <div class="mbg-stat-mini-label">Total Disetujui</div>
                    </div>
                    <div class="mbg-stat-mini">
                        <div class="mbg-stat-mini-value">${mbgData.length}</div>
                        <div class="mbg-stat-mini-label">Siswa Melapor</div>
                    </div>
                </div>
            </div>
            
            ${mbgData.length > 0 ? `
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Siswa</th>
                                <th>Jumlah MBG</th>
                                <th>Status</th>
                                <th>Waktu</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${mbgData.map(data => {
                                const statusBadge = data.mbg.status === 'pending' ? 
                                    '<span class="badge badge-pending">⏳ PENDING</span>' :
                                    data.mbg.status === 'approved' ?
                                    '<span class="badge badge-success">✅ APPROVED</span>' :
                                    '<span class="badge badge-danger">❌ REJECTED</span>';
                                
                                const qtyDisplay = data.mbg.approvedQuantity ? 
                                    `${data.mbg.quantity} → <strong>${data.mbg.approvedQuantity}</strong>` : 
                                    data.mbg.quantity;
                                
                                return `
                                    <tr>
                                        <td>${data.student.name}</td>
                                        <td>${qtyDisplay} ompreng</td>
                                        <td>${statusBadge}</td>
                                        <td>${window.MBG_UTILS.formatTime(data.upload.timestamp)}</td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            ` : `
                <div class="text-center py-4">
                    <div style="font-size: 3rem;">📭</div>
                    <h4>Belum ada data MBG</h4>
                    <p class="text-secondary">Siswa di kelas ini belum melapor hari ini</p>
                </div>
            `}
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Tutup</button>
        </div>
    `;
    break;
            
        // Modal untuk konfirmasi hapus kelas dengan siswa
        case 'confirmDeleteClass':
            const classToDelete = this.state.data.classes.find(c => c.classID === modal.data.classID);
            modalContent = `
                <div class="modal-header">
                    <h3 class="modal-title">⚠️ Konfirmasi Hapus Kelas</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="alert alert-warning mb-3">
                        <strong>Kelas "${classToDelete.name}" tidak dapat dihapus karena masih memiliki ${modal.data.students.length} siswa.</strong>
                    </div>
                    
                    <div class="mb-3">
                        <h4>Daftar Siswa di Kelas Ini:</h4>
                        <div style="max-height: 200px; overflow-y: auto; background: var(--dark-surface); padding: 1rem; border-radius: var(--border-radius);">
                            ${modal.data.students.map(student => `
                                <div class="d-flex justify-between align-center" style="padding: 0.5rem; border-bottom: 1px solid rgba(255,255,255,0.1)">
                                    <span>${student.name}</span>
                                    <span class="text-secondary">${student.nis}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    
                    <div class="mb-3">
                        <h4>Pilihan Tindakan:</h4>
                        <div class="d-flex gap-2" style="flex-direction: column;">
                            <button class="btn btn-success" onclick="app.showTransferStudentsModal('${modal.data.classID}')">
                                📤 Pindahkan Siswa ke Kelas Lain
                            </button>
                            <button class="btn btn-danger" onclick="app.forceDeleteClass('${modal.data.classID}')">
                                🗑️ Hapus Paksa (Siswa Ikut Terhapus)
                            </button>
                        </div>
                    </div>
                    
                    <div class="alert alert-danger">
                        <strong>Perhatian:</strong> Hapus paksa akan menghapus SEMUA data siswa di kelas ini secara permanen!
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="app.closeModal()">Batalkan</button>
                </div>
            `;
            break;
            
        // Modal untuk transfer siswa
        case 'transferStudents':
            modalContent = `
                <div class="modal-header">
                    <h3 class="modal-title">📤 Pindahkan Siswa</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="alert alert-info mb-3">
                        Memindahkan <strong>${modal.data.students.length} siswa</strong> dari kelas <strong>"${modal.data.classToDelete.name}"</strong>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Pindahkan ke Kelas:</label>
                        <select class="form-control form-select" id="targetClass">
                            <option value="">Pilih Kelas Tujuan</option>
                            ${modal.data.otherClasses.map(c => `
                                <option value="${c.classID}">${c.name} (${c.studentCount} siswa)</option>
                            `).join('')}
                        </select>
                    </div>
                    
                    <div class="mb-3">
                        <h4>Siswa yang Akan Dipindahkan:</h4>
                        <div style="max-height: 150px; overflow-y: auto; background: var(--dark-surface); padding: 1rem; border-radius: var(--border-radius);">
                            ${modal.data.students.map(student => `
                                <div class="d-flex justify-between align-center" style="padding: 0.25rem;">
                                    <span>${student.name}</span>
                                    <span class="text-secondary">${student.nis}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="app.closeModal()">Batalkan</button>
                    <button class="btn btn-primary" onclick="app.handleTransferStudentsConfirm('${modal.data.classID}')">Pindahkan & Hapus Kelas</button>
                </div>
            `;
            break;
            
 // ✅ PERBAIKAN: Di renderModal() - case 'reviewUpload'
case 'reviewUpload':
    const reviewStudent = this.state.data.accounts.find(acc => acc.id === modal.data.studentID);
    const reviewDate = modal.data.date;
    const reviewUpload = this.state.data.uploads[reviewDate] ? 
        this.state.data.uploads[reviewDate][modal.data.studentID] : null;
    
    const hasMBG = reviewUpload && reviewUpload.mbg && reviewUpload.mbg.quantity > 0;
    const mbgQuantity = hasMBG ? reviewUpload.mbg.quantity : 0;
    
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">📋 Review Upload & MBG</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <div class="mb-3">
                <h4>Data Siswa:</h4>
                <p><strong>Nama:</strong> ${reviewStudent.name}</p>
                <p><strong>NIS:</strong> ${reviewStudent.nis}</p>
                <p><strong>Waktu Upload:</strong> ${window.MBG_UTILS.formatTime(reviewUpload.timestamp)}</p>
                ${reviewUpload.description ? `<p><strong>Deskripsi:</strong> ${reviewUpload.description}</p>` : ''}
                
                <!-- ✅ TAMPILKAN DATA MBG -->
                ${hasMBG ? `
                    <div class="mbg-review-card">
                        <div class="mbg-review-header">
                            <h5>🍱 Data Ompreng (MBG)</h5>
                            <span class="badge ${reviewUpload.mbg.status === 'pending' ? 'badge-pending' : 
                                                reviewUpload.mbg.status === 'approved' ? 'badge-success' : 
                                                'badge-danger'}">
                                ${reviewUpload.mbg.status === 'pending' ? 'PENDING' : 
                                  reviewUpload.mbg.status === 'approved' ? 'APPROVED' : 'REJECTED'}
                            </span>
                        </div>
                        <div class="mbg-review-content">
                            <div class="mbg-review-item">
                                <span>Jumlah yang diinput siswa:</span>
                                <strong>${mbgQuantity} ompreng</strong>
                            </div>
                            <div class="form-group mt-2">
                                <label class="form-label">Edit Jumlah MBG (jika perlu):</label>
                                <div class="mbg-edit-group">
                                    <button type="button" class="mbg-btn" onclick="app.decrementMBGEdit()">-</button>
                                    <input type="number" class="form-control mbg-quantity-edit" 
                                           id="mbgEditQuantity" value="${mbgQuantity}" 
                                           min="0" max="50" style="text-align: center;">
                                    <button type="button" class="mbg-btn" onclick="app.incrementMBGEdit()">+</button>
                                </div>
                                <small class="text-secondary">
                                    Sesuaikan jumlah jika ada kesalahan input
                                </small>
                            </div>
                        </div>
                    </div>
                ` : `
                    <div class="alert alert-info">
                        <strong>⚠️ Tidak ada data MBG</strong><br>
                        Siswa tidak mengirim jumlah ompreng
                    </div>
                `}
            </div>
            
            ${reviewUpload.image ? `
                <div class="mb-3">
                    <h4>Foto Makanan:</h4>
                    <img src="${reviewUpload.image}" class="upload-preview w-100">
                </div>
            ` : '<p class="text-center">Foto tidak tersedia</p>'}
            
            ${this.state.data.settings.enablePhotoReview ? `
                <div class="mb-3">
                    <h4>Rating Kualitas:</h4>
                    <div class="quality-rating" id="qualityRating">
                        <span class="rating-star" data-rating="1">⭐</span>
                        <span class="rating-star" data-rating="2">⭐</span>
                        <span class="rating-star" data-rating="3">⭐</span>
                        <span class="rating-star" data-rating="4">⭐</span>
                        <span class="rating-star" data-rating="5">⭐</span>
                    </div>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Catatan Kualitas (Opsional):</label>
                    <textarea class="form-control" id="qualityNotes" rows="2" 
                              placeholder="Berikan catatan tentang kualitas foto/makanan..."></textarea>
                </div>
            ` : ''}
            
            <div class="review-actions">
                <button class="review-btn review-approve" onclick="app.handleApproveUploadWithMBG('${modal.data.studentID}', '${reviewDate}')">
                    ✅ Approve ${hasMBG ? '& Hitung MBG' : ''}
                </button>
                <button class="review-btn review-reject" onclick="app.showRejectReasonModal('${modal.data.studentID}', '${reviewDate}')">
                    ❌ Reject ${hasMBG ? '& Batalkan MBG' : ''}
                </button>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Tutup</button>
        </div>
    `;
    break;
            
        // Modal untuk input alasan reject
        case 'rejectReason':
            modalContent = `
                <div class="modal-header">
                    <h3 class="modal-title">Alasan Penolakan</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label class="form-label">Mengapa foto ini ditolak?</label>
                        <select class="form-control form-select" id="rejectReasonSelect">
                            <option value="">Pilih alasan...</option>
                            <option value="Foto tidak jelas">Foto tidak jelas/buram</option>
                            <option value="Bukan foto makanan">Bukan foto makanan</option>
                            <option value="Makanan tidak bergizi">Makanan tidak bergizi</option>
                            <option value="Foto terlalu gelap">Foto terlalu gelap</option>
                            <option value="Lainnya">Lainnya</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Keterangan Tambahan:</label>
                        <textarea class="form-control" id="rejectReasonText" rows="3" placeholder="Jelaskan alasan penolakan..."></textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
                    <button class="btn btn-danger" onclick="app.handleRejectUpload('${modal.data.studentID}', '${modal.data.date}')">Tolak Upload</button>
                </div>
            `;
            break;
            
  // ✅ PERBAIKAN: Di renderModal() - case 'dailyDetail'
case 'dailyDetail':
    const detailStudent = this.state.data.accounts.find(acc => acc.id === modal.data.upload.studentID);
    const hasMBGDetail = modal.data.upload.mbg && modal.data.upload.mbg.quantity > 0;
    
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">📊 Detail Upload & MBG</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <div class="daily-detail">
                <div class="mb-3">
                    <h4>Data Siswa:</h4>
                    <p><strong>Nama:</strong> ${detailStudent.name}</p>
                    <p><strong>Tanggal:</strong> ${window.MBG_UTILS.formatDate(modal.data.date)}</p>
                </div>
                
                ${hasMBGDetail ? `
                    <div class="mbg-detail-card">
                        <div class="mbg-detail-header">
                            <h5>🍱 Data Ompreng (MBG)</h5>
                            ${modal.data.upload.mbg.status === 'pending' ? 
                                '<span class="badge badge-pending">⏳ PENDING</span>' : 
                              modal.data.upload.mbg.status === 'approved' ? 
                                '<span class="badge badge-success">✅ APPROVED</span>' : 
                                '<span class="badge badge-danger">❌ REJECTED</span>'}
                        </div>
                        <div class="mbg-detail-content">
                            <div class="mbg-detail-item">
                                <span>Jumlah Input:</span>
                                <strong>${modal.data.upload.mbg.studentQuantity} ompreng</strong>
                            </div>
                            ${modal.data.upload.mbg.approvedQuantity ? `
                                <div class="mbg-detail-item">
                                    <span>Jumlah Approved:</span>
                                    <strong style="color: var(--secondary);">
                                        ${modal.data.upload.mbg.approvedQuantity} ompreng
                                    </strong>
                                </div>
                            ` : ''}
                            ${modal.data.upload.mbg.notes ? `
                                <div class="mbg-detail-item">
                                    <span>Catatan:</span>
                                    <span>${modal.data.upload.mbg.notes}</span>
                                </div>
                            ` : ''}
                            ${modal.data.upload.mbg.approvedBy ? `
                                <div class="mbg-detail-item">
                                    <span>Disetujui oleh:</span>
                                    <span>${modal.data.upload.mbg.approvedBy}</span>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                ` : `
                    <div class="alert alert-info">
                        <strong>📝 Tidak ada data MBG</strong><br>
                        Siswa tidak mengirim jumlah ompreng pada upload ini
                    </div>
                `}
                
                <div class="daily-upload mt-3">
                    ${modal.data.upload.image ? `
                        <img src="${modal.data.upload.image}" class="daily-upload-image">
                    ` : '<p class="text-center">Gambar tidak tersedia</p>'}
                    <div class="daily-upload-info">
                        <strong>${detailStudent.name}</strong>
                        <p>${modal.data.upload.description || 'Tidak ada deskripsi'}</p>
                        <div class="daily-upload-status">
                            <span class="badge ${
                                modal.data.upload.status === 'pending' ? 'badge-pending' :
                                modal.data.upload.status === 'rejected' ? 'badge-rejected' :
                                modal.data.upload.status === 'terlambat' ? 'badge-warning' : 'badge-success'
                            }">
                                ${
                                    modal.data.upload.status === 'pending' ? '⏳ Menunggu' :
                                    modal.data.upload.status === 'rejected' ? '❌ Ditolak' :
                                    modal.data.upload.status === 'terlambat' ? '⚠️ Terlambat' : '✅ Disetujui'
                                }
                            </span>
                            <span style="margin-left: 1rem;">${window.MBG_UTILS.formatTime(modal.data.upload.timestamp)}</span>
                        </div>
                        ${modal.data.upload.rejectionReason ? `
                            <div class="rejection-reason mt-2">
                                <strong>Alasan Penolakan:</strong> ${modal.data.upload.rejectionReason}
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Tutup</button>
        </div>
    `;
    break;

            // ✅ PERBAIKAN: Modal create broadcast
case 'createBroadcast':
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">📢 Buat Broadcast Baru</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body" id="broadcastModalBody">
            ${this.renderBroadcastComposer()}
        </div>
        </div>
    `;
    
    // Setup listeners setelah modal dirender
    setTimeout(() => {
        this.setupBroadcastFormListeners();
    }, 50);
    
    break;

case 'broadcastPreview':
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">👁️ Preview Broadcast</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <div class="broadcast-preview">
                <div class="broadcast-preview-title">${modal.data.title}</div>
                <div class="broadcast-preview-message">${modal.data.message}</div>
            </div>
            <div class="alert alert-info">
                <small>Ini adalah preview bagaimana penerima akan melihat pesan Anda.</small>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Tutup</button>
        </div>
    `;
    break;

case 'broadcastDetail':
    const broadcast = modal.data.broadcast;
    const recipientsCount = window.MBG_UTILS.calculateRecipients(broadcast, this.state.data.accounts);
    const readCount = broadcast.readBy.length;
    const targetName = window.MBG_UTILS.getTargetDisplayName(broadcast, this.state.data.classes);
    
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">📋 Detail Broadcast</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body broadcast-detail">
            <div class="broadcast-detail-section">
                <div class="broadcast-detail-label">Judul</div>
                <div class="broadcast-detail-value">${broadcast.title}</div>
            </div>
            
            <div class="broadcast-detail-section">
                <div class="broadcast-detail-label">Pesan</div>
                <div class="broadcast-detail-value" style="white-space: pre-wrap;">${broadcast.message}</div>
            </div>
            
            <div class="broadcast-detail-section">
                <div class="broadcast-detail-label">Informasi Pengiriman</div>
                <div class="broadcast-stats">
                    <div class="broadcast-stat">
                        <div class="broadcast-stat-value">${targetName}</div>
                        <div class="broadcast-stat-label">Target</div>
                    </div>
                    <div class="broadcast-stat">
                        <div class="broadcast-stat-value">${recipientsCount}</div>
                        <div class="broadcast-stat-label">Total Penerima</div>
                    </div>
                    <div class="broadcast-stat">
                        <div class="broadcast-stat-value">${readCount}</div>
                        <div class="broadcast-stat-label">Sudah Dibaca</div>
                    </div>
                    <div class="broadcast-stat">
                        <div class="broadcast-stat-value">${Math.round((readCount/recipientsCount)*100)}%</div>
                        <div class="broadcast-stat-label">Tingkat Baca</div>
                    </div>
                </div>
            </div>
            
            <div class="broadcast-detail-section">
                <div class="broadcast-detail-label">Pengaturan</div>
                <div class="broadcast-detail-value">
                    <div>🔔 Popup: ${broadcast.popupEnabled ? 'Aktif' : 'Tidak Aktif'}</div>
                    <div>📅 Dikirim: ${window.MBG_UTILS.formatDateTime(broadcast.sentAt)}</div>
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Tutup</button>
            <button class="btn btn-primary" onclick="app.resendBroadcast('${broadcast.id}'); app.closeModal();">
                🔄 Kirim Ulang
            </button>
        </div>
    `;
    break;

// ✅ PERBAIKAN: Modal broadcast popup
case 'broadcastPopup':
    const popupBroadcast = modal.data.broadcast;
    
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">🔔 Pengumuman Penting</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body broadcast-popup-content">
            <div class="broadcast-popup-header">
                <div class="broadcast-icon">📢</div>
                <div class="broadcast-sender">
                    <strong>Dari: ${popupBroadcast.senderName || 'Administrator'}</strong>
                    <small>${popupBroadcast.sentAt || 'Baru saja'}</small>
                </div>
            </div>
            
            <div class="broadcast-popup-title">${popupBroadcast.title}</div>
            <div class="broadcast-popup-message">${popupBroadcast.message}</div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-primary" onclick="app.markBroadcastAsRead('${popupBroadcast.id}'); app.closeModal();">
                👍 Sudah Membaca
            </button>
        </div>
    `;
    break;
            
        // ✅ NEW: Ranking Modal
        case 'ranking':
            const rankings = modal.data.rankings;
            modalContent = `
                <div class="modal-header">
                    <h3 class="modal-title">🏆 Ranking Kelas</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="ranking-info mb-3">
                        <p class="text-secondary">Berdasarkan presentase upload lengkap bulan ini</p>
                    </div>
                    
                    <div class="ranking-list">
                        ${rankings.map((classObj, index) => {
                            const category = window.MBG_UTILS.getRankingCategory(classObj.performance);
                            return `
                                <div class="ranking-item" style="
                                    border-left: 4px solid ${category.color};
                                    padding: 1rem;
                                    margin-bottom: 0.5rem;
                                    background: var(--dark-surface);
                                    border-radius: 0 var(--border-radius) var(--border-radius) 0;
                                ">
                                    <div class="d-flex justify-between align-center">
                                        <div>
                                            <div style="font-weight: 600; font-size: 1.1rem;">
                                                ${index + 1}. ${classObj.name}
                                            </div>
                                            <div style="color: ${category.color}; font-weight: 500;">
                                                ${category.label}
                                            </div>
                                            <div class="text-secondary" style="font-size: 0.9rem;">
                                                ${classObj.totalStudents} siswa • ${classObj.completedUploads}/${classObj.totalUploads} upload
                                            </div>
                                        </div>
                                        <div style="text-align: right;">
                                            <div style="font-size: 1.5rem; font-weight: bold; color: ${category.color};">
                                                ${classObj.performance}%
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                        
                        ${rankings.length === 0 ? `
                            <div class="text-center py-4">
                                <p>Belum ada data ranking</p>
                            </div>
                        ` : ''}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="app.closeModal()">Tutup</button>
                </div>
            `;
            break;

// ✅ TAMBAHKAN DI METHOD renderModal() - cari switch(modal.type) dan tambah case ini
case 'editAccount':
    const editAccount = modal.data.account;
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">Edit Data Akun</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <form id="editAccountForm">
                <div class="form-group">
                    <label class="form-label">Nama Lengkap</label>
                    <input type="text" class="form-control" id="editAccountName" 
                           value="${editAccount.name}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Username</label>
                    <input type="text" class="form-control" id="editAccountUsername" 
                           value="${editAccount.username}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Email</label>
                    <input type="email" class="form-control" id="editAccountEmail" 
                           value="${editAccount.email}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Role</label>
                    <select class="form-control form-select" id="editAccountRole" required>
                        <option value="guru" ${editAccount.role === 'guru' ? 'selected' : ''}>Guru</option>
                        <option value="siswa" ${editAccount.role === 'siswa' ? 'selected' : ''}>Siswa</option>
                    </select>
                </div>
                ${editAccount.role === 'siswa' ? `
                    <div class="form-group">
                        <label class="form-label">NIS</label>
                        <input type="text" class="form-control" id="editAccountNIS" 
                               value="${editAccount.nis || ''}">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Kelas</label>
                        <select class="form-control form-select" id="editAccountClass">
                            <option value="">Pilih Kelas</option>
                            ${this.state.data.classes.map(c => `
                                <option value="${c.classID}" ${editAccount.classID === c.classID ? 'selected' : ''}>
                                    ${c.name}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                ` : ''}
                <div class="form-group">
                    <label class="form-label">Status</label>
                    <select class="form-control form-select" id="editAccountStatus">
                        <option value="active" ${editAccount.isActive !== false ? 'selected' : ''}>Aktif</option>
                        <option value="inactive" ${editAccount.isActive === false ? 'selected' : ''}>Non-aktif</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label">Reset Password</label>
                    <input type="password" class="form-control" id="editAccountPassword" 
                           placeholder="Kosongkan jika tidak ingin mengubah password">
                    <small class="text-secondary">Minimal 6 karakter</small>
                </div>
            </form>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
            <button class="btn btn-primary" onclick="app.handleEditAccount('${editAccount.id}')">Simpan Perubahan</button>
        </div>
    `;
    break;

case 'confirmResetPassword':
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">Reset Password</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <div class="alert alert-warning">
                <strong>Konfirmasi Reset Password</strong><br>
                Password akan direset ke: <code>password123</code><br>
                User harus mengganti password setelah login.
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
            <button class="btn btn-warning" onclick="app.handleResetPassword('${modal.data.accountId}')">Reset Password</button>
        </div>
    `;
    break;

case 'moveClass':
    const moveAccount = this.state.data.accounts.find(acc => acc.id === modal.data.accountId);
    const currentClass = moveAccount.classID ? 
        this.state.data.classes.find(c => c.classID === moveAccount.classID) : null;
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">Pindah Kelas</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <p>Memindahkan: <strong>${moveAccount.name}</strong></p>
            ${currentClass ? `<p>Kelas saat ini: <strong>${currentClass.name}</strong></p>` : ''}
            <div class="form-group">
                <label class="form-label">Pindah ke Kelas:</label>
                <select class="form-control form-select" id="targetClassMove">
                    <option value="">Pilih Kelas Tujuan</option>
                    ${this.state.data.classes
                        .filter(c => c.classID !== moveAccount.classID)
                        .map(c => `<option value="${c.classID}">${c.name}</option>`)
                        .join('')}
                </select>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
            <button class="btn btn-primary" onclick="app.handleMoveClass('${modal.data.accountId}')">Pindah Kelas</button>
        </div>
    `;
    break;

case 'bulkMoveClass':
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">Pindah Kelas Massal</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <div class="alert alert-info mb-3">
                Memindahkan <strong>${modal.data.accountIds.length} akun</strong> ke kelas baru.
            </div>
            <div class="form-group">
                <label class="form-label">Pindah ke Kelas:</label>
                <select class="form-control form-select" id="bulkTargetClass">
                    <option value="">Pilih Kelas Tujuan</option>
                    ${this.state.data.classes.map(c => 
                        `<option value="${c.classID}">${c.name}</option>`
                    ).join('')}
                </select>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
            <button class="btn btn-primary" onclick="app.handleBulkMoveClass(['${modal.data.accountIds.join("','")}'])">Pindah Kelas</button>
        </div>
    `;
    break;

    // ✅ OPSIONAL: TAMBAH MODAL RESET PASSWORD - di renderModal()
case 'resetPassword':
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">Reset Password</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <div class="alert alert-warning">
                <strong>Konfirmasi Reset Password</strong><br>
                Password akan direset ke: <code>password123</code><br>
                User harus mengganti password setelah login.
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
            <button class="btn btn-warning" onclick="app.handleResetPassword('${modal.data.accountId}')">Reset Password</button>
        </div>
    `;
    break;

case 'confirmDeleteAccount':
    const deleteAccount = modal.data.account;
    modalContent = `
        <div class="modal-header">
            <h3 class="modal-title">Hapus Akun Permanen</h3>
            <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">
            <div class="alert alert-danger">
                <strong>⚠️ PERINGATAN: TINDAKAN INI TIDAK DAPAT DIBATALKAN!</strong><br><br>
                Anda akan menghapus akun:<br>
                <strong>${deleteAccount.name}</strong> (${deleteAccount.username})<br><br>
                Semua data yang terkait dengan akun ini akan dihapus permanen.
            </div>
            <div class="form-group">
                <label class="form-label">Konfirmasi dengan mengetik "HAPUS":</label>
                <input type="text" class="form-control" id="deleteConfirmation" 
                       placeholder="Ketik HAPUS untuk konfirmasi">
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" onclick="app.closeModal()">Batal</button>
            <button class="btn btn-danger" onclick="app.handleDeleteAccount('${deleteAccount.id}')">Hapus Permanen</button>
        </div>
    `;
    break;
    }
    
    return `
        <div class="modal-overlay">
            <div class="modal">
                ${modalContent}
            </div>
        </div>
    `;
}
    
    // Method untuk handle approve upload
    handleApproveUpload(studentID, date) {
        let qualityRating = null;
        let qualityNotes = null;
        
        if (this.state.data.settings.enablePhotoReview) {
            const activeStars = document.querySelectorAll('.rating-star.active');
            if (activeStars.length > 0) {
                qualityRating = activeStars.length;
            }
            qualityNotes = document.getElementById('qualityNotes').value;
        }
        
        const result = this.approveMeal(studentID, date, this.state.currentUser.name, qualityRating, qualityNotes);
        alert(result.message);
        this.closeModal();
        this.render();
    }
    
    // Method untuk show reject reason modal
    showRejectReasonModal(studentID, date) {
        this.showModal('rejectReason', { studentID: studentID, date: date });
    }
    
    // Method untuk handle reject upload
    handleRejectUpload(studentID, date) {
        const reasonSelect = document.getElementById('rejectReasonSelect').value;
        const reasonText = document.getElementById('rejectReasonText').value;
        
        if (!reasonSelect) {
            alert('Pilih alasan penolakan terlebih dahulu!');
            return;
        }
        
        let rejectionReason = reasonSelect;
        if (reasonSelect === 'Lainnya' && reasonText) {
            rejectionReason = reasonText;
        } else if (reasonText) {
            rejectionReason += ' - ' + reasonText;
        }
        
        const result = this.rejectMeal(studentID, date, this.state.currentUser.name, rejectionReason);
        alert(result.message);
        this.closeModal();
        this.render();
    }
    
    handleTransferStudentsConfirm(classID) {
        const targetClassID = document.getElementById('targetClass').value;
        
        if (!targetClassID) {
            alert('Pilih kelas tujuan terlebih dahulu!');
            return;
        }
        
        this.handleTransferStudents(classID, targetClassID);
        this.closeModal();
    }

    // METHOD UTAMA UNTUK MANAJEMEN AKUN
showAccountManagement() {
    this.state.page = 'accountManagement';
    this.render();
}

renderAccountManagement() {
    const allAccounts = this.state.data.accounts.filter(acc => acc.role !== 'owner');
    const classes = this.state.data.classes;
    const settings = this.state.data.settings;

    // Hitung statistik
    const activeAccounts = allAccounts.filter(acc => acc.isActive !== false);
    const teachers = allAccounts.filter(acc => acc.role === 'guru');
    const students = allAccounts.filter(acc => acc.role === 'siswa');
    
    return `
        <div class="navbar">
            <div class="navbar-brand">MBG - Manajemen Akun</div>
            <div class="navbar-nav">
                <div class="navbar-user">
                    <div class="user-avatar">O</div>
                    <span>${this.state.currentUser.name}</span>
                </div>
                <button class="btn btn-sm btn-secondary" onclick="app.state.page = 'dashboard'; app.render();">Kembali ke Dashboard</button>
                <button class="btn btn-sm btn-secondary" data-logout>Logout</button>
            </div>
        </div>
        
        <div class="container">
            <!-- Header Stats -->
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">${allAccounts.length}</div>
                    <div class="stat-label">Total Akun</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${teachers.length}</div>
                    <div class="stat-label">Guru</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${students.length}</div>
                    <div class="stat-label">Siswa</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${activeAccounts.length}</div>
                    <div class="stat-label">Aktif</div>
                </div>
            </div>

            <!-- Search & Filter Section -->
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Filter & Pencarian</h3>
                </div>
                <div class="card-body">
                    <div class="d-flex gap-2" style="flex-wrap: wrap;">
                        <div class="form-group" style="min-width: 200px;">
                            <input type="text" class="form-control" id="accountSearch" placeholder="Cari nama, username, NIS..." 
                                   onkeyup="app.filterAccounts()">
                        </div>
                        <div class="form-group" style="min-width: 150px;">
                            <select class="form-control form-select" id="roleFilter" onchange="app.filterAccounts()">
                                <option value="">Semua Role</option>
                                <option value="guru">Guru</option>
                                <option value="siswa">Siswa</option>
                            </select>
                        </div>
                        <div class="form-group" style="min-width: 150px;">
                            <select class="form-control form-select" id="classFilter" onchange="app.filterAccounts()">
                                <option value="">Semua Kelas</option>
                                ${classes.map(c => `<option value="${c.classID}">${c.name}</option>`).join('')}
                                <option value="no-class">Tanpa Kelas</option>
                            </select>
                        </div>
                        <div class="form-group" style="min-width: 150px;">
                            <select class="form-control form-select" id="statusFilter" onchange="app.filterAccounts()">
                                <option value="">Semua Status</option>
                                <option value="active">Aktif</option>
                                <option value="inactive">Non-Aktif</option>
                            </select>
                        </div>
                        <button class="btn btn-secondary" onclick="app.resetAccountFilters()">Reset Filter</button>
                    </div>
                </div>
            </div>

            <!-- Accounts Table -->
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Daftar Semua Akun</h3>
                    <div class="d-flex gap-2">
                        <button class="btn btn-success" onclick="app.showModal('addUser')">
                            + Tambah Akun Baru
                        </button>
                        <button class="btn btn-secondary" onclick="app.exportAccountsData()">
                            📊 Export Data
                        </button>
                    </div>
                </div>
                
                <div class="table-responsive">
                    <table class="table" id="accountsTable">
                        <thead>
                            <tr>
                                <th style="width: 30px;">
                                    <input type="checkbox" id="selectAllAccounts" onchange="app.toggleSelectAllAccounts()">
                                </th>
                                <th>Nama Lengkap</th>
                                <th>Username</th>
                                <th>Role</th>
                                <th>Kelas</th>
                                <th>NIS/NIP</th>
                                <th>Status</th>
                                <th>Login Terakhir</th>
                                <th style="width: 120px;">Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="accountsTableBody">
                            ${this.renderAccountsTableRows(allAccounts)}
                        </tbody>
                    </table>
                </div>

                <!-- Bulk Actions -->
                <div class="card-footer" id="bulkActions" style="display: none;">
                    <div class="d-flex justify-between align-center">
                        <span id="selectedCount">0 akun terpilih</span>
                        <div class="d-flex gap-2">
                            <select class="form-control form-select" id="bulkAction" style="width: 200px;">
                                <option value="">Pilih Aksi Massal...</option>
                                <option value="activate">Aktifkan Akun</option>
                                <option value="deactivate">Non-aktifkan Akun</option>
                                <option value="resetPassword">Reset Password</option>
                                <option value="moveClass">Pindah Kelas</option>
                                <option value="removeFromClass">Hapus dari Kelas</option>
                            </select>
                            <button class="btn btn-primary" onclick="app.executeBulkAction()">Terapkan</button>
                            <button class="btn btn-secondary" onclick="app.clearAccountSelection()">Batal</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Developer Footer -->
        <div class="developer-footer">
            <p>Developed with ❤️ by <strong>${settings.developer || 'Jhofan Margani'}</strong></p>
            <p>Version ${settings.version || '1.0.0'} • Last update: ${settings.lastUpdate || new Date().toLocaleDateString('id-ID')}</p>
        </div>
    `;
}

renderAccountsTableRows(accounts) {
    return accounts.map(account => {
        const classObj = this.state.data.classes.find(c => c.classID === account.classID);
        const isActive = account.isActive !== false;
        const lastLogin = account.lastLogin ? window.MBG_UTILS.formatTime(account.lastLogin) : 'Belum pernah';
        
        return `
            <tr data-account-id="${account.id}" class="${!isActive ? 'inactive-account' : ''}">
                <td>
                    <input type="checkbox" class="account-checkbox" value="${account.id}" 
                           onchange="app.updateBulkActions()">
                </td>
                <td>
                    <div class="d-flex align-center gap-2">
                        <div class="user-avatar sm">${account.name.charAt(0)}</div>
                        <span>${account.name}</span>
                    </div>
                </td>
                <td>${account.username}</td>
                <td>
                    <span class="badge ${account.role === 'guru' ? 'badge-primary' : 'badge-success'}">
                        ${account.role === 'guru' ? '👨‍🏫 Guru' : '👨‍🎓 Siswa'}
                    </span>
                </td>
                <td>${classObj ? classObj.name : '<em class="text-secondary">Tanpa kelas</em>'}</td>
                <td>${account.nis || account.nip || '-'}</td>
                <td>
                    <span class="badge ${isActive ? 'badge-success' : 'badge-secondary'}">
                        ${isActive ? '✅ Aktif' : '❌ Non-aktif'}
                    </span>
                </td>
                <td>
                    <small class="text-secondary">${lastLogin}</small>
                </td>
                <td>
                    <div class="dropdown">
                        <button class="btn btn-sm btn-secondary dropdown-toggle">⋮</button>
                        <div class="dropdown-menu">
                            <button class="dropdown-item" onclick="app.editAccount('${account.id}')">✏️ Edit Data</button>
                            <button class="dropdown-item" onclick="app.showResetPasswordModal('${account.id}')">🔄 Reset Password</button>
                            ${account.classID ? `
                                <button class="dropdown-item" onclick="app.showMoveClassModal('${account.id}')">📤 Pindah Kelas</button>
                            ` : ''}
                            <div class="dropdown-divider"></div>
                            ${account.id !== this.state.currentUser.id ? `
                                <button class="dropdown-item text-danger" onclick="app.showDeleteAccountModal('${account.id}')">🗑️ Hapus Permanen</button>
                            ` : '<div class="dropdown-item text-secondary">Tidak bisa hapus diri sendiri</div>'}
                        </div>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Method untuk navigasi sidebar owner
showDashboard() {
    this.state.page = 'dashboard';
    this.render();
}

// Method untuk export data sekolah
exportSchoolData() {
    const exportData = [];
    
    // Data kelas
    this.state.data.classes.forEach(c => {
        exportData.push({
            Type: 'Kelas',
            ID: c.classID,
            Nama: c.name,
            'Jumlah Siswa': c.studentCount,
            Tanggal: '',
            Status: '',
            Deskripsi: '',
            Catatan: ''
        });
    });
    
    // Data siswa dan upload
    this.state.data.accounts.filter(acc => acc.role === 'siswa').forEach(s => {
        const classObj = this.state.data.classes.find(c => c.classID === s.classID);
        
        exportData.push({
            Type: 'Siswa',
            ID: s.nis,
            Nama: s.name,
            'Jumlah Siswa': '',
            Tanggal: '',
            Status: '',
            Deskripsi: '',
            Catatan: ''
        });
        
        // Data upload per siswa
        Object.keys(this.state.data.uploads).forEach(date => {
            const upload = this.state.data.uploads[date] ? this.state.data.uploads[date][s.id] : null;
            if (upload) {
                exportData.push({
                    Type: 'Upload',
                    ID: s.nis,
                    Nama: s.name,
                    'Jumlah Siswa': classObj ? classObj.name : '',
                    Tanggal: window.MBG_UTILS.formatDate(date),
                    Status: upload.status,
                    Deskripsi: upload.description || '',
                    Catatan: upload.notes || upload.rejectionReason || ''
                });
            }
        });
    });
    
    this.exportCSV(exportData, `mbg_sekolah_${new Date().toISOString().split('T')[0]}.csv`);
}

// Method untuk show reset password modal
showResetPasswordModal(accountId) {
    this.showModal('resetPassword', { accountId: accountId });
}

// Method untuk show delete account modal
showDeleteAccountModal(accountId) {
    const account = this.state.data.accounts.find(acc => acc.id === accountId);
    this.showModal('confirmDeleteAccount', { account: account });
}

// Method untuk show move class modal
showMoveClassModal(accountId) {
    this.showModal('moveClass', { accountId: accountId });
}

// Method untuk show bulk move class modal
showBulkMoveClassModal(accountIds) {
    this.showModal('bulkMoveClass', { accountIds: accountIds });
}

// FILTER & SEARCH METHODS
filterAccounts() {
    const searchTerm = document.getElementById('accountSearch').value.toLowerCase();
    const roleFilter = document.getElementById('roleFilter').value;
    const classFilter = document.getElementById('classFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;
    
    const allAccounts = this.state.data.accounts.filter(acc => acc.role !== 'owner');
    const filteredAccounts = allAccounts.filter(account => {
        // Search filter
        const matchesSearch = !searchTerm || 
            account.name.toLowerCase().includes(searchTerm) ||
            account.username.toLowerCase().includes(searchTerm) ||
            (account.nis && account.nis.toLowerCase().includes(searchTerm));
        
        // Role filter
        const matchesRole = !roleFilter || account.role === roleFilter;
        
        // Class filter
        let matchesClass = true;
        if (classFilter === 'no-class') {
            matchesClass = !account.classID;
        } else if (classFilter) {
            matchesClass = account.classID === classFilter;
        }
        
        // Status filter
        let matchesStatus = true;
        if (statusFilter === 'active') {
            matchesStatus = account.isActive !== false;
        } else if (statusFilter === 'inactive') {
            matchesStatus = account.isActive === false;
        }
        
        return matchesSearch && matchesRole && matchesClass && matchesStatus;
    });
    
    document.getElementById('accountsTableBody').innerHTML = this.renderAccountsTableRows(filteredAccounts);
    this.updateBulkActions();
}

resetAccountFilters() {
    document.getElementById('accountSearch').value = '';
    document.getElementById('roleFilter').value = '';
    document.getElementById('classFilter').value = '';
    document.getElementById('statusFilter').value = '';
    this.filterAccounts();
}

// BULK ACTIONS METHODS
toggleSelectAllAccounts() {
    const selectAll = document.getElementById('selectAllAccounts').checked;
    const checkboxes = document.querySelectorAll('.account-checkbox');
    
    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAll;
    });
    this.updateBulkActions();
}

updateBulkActions() {
    const selectedCount = document.querySelectorAll('.account-checkbox:checked').length;
    const bulkActions = document.getElementById('bulkActions');
    
    if (selectedCount > 0) {
        bulkActions.style.display = 'block';
        document.getElementById('selectedCount').textContent = `${selectedCount} akun terpilih`;
    } else {
        bulkActions.style.display = 'none';
    }
}

clearAccountSelection() {
    document.getElementById('selectAllAccounts').checked = false;
    const checkboxes = document.querySelectorAll('.account-checkbox');
    checkboxes.forEach(checkbox => checkbox.checked = false);
    this.updateBulkActions();
}

executeBulkAction() {
    const action = document.getElementById('bulkAction').value;
    const selectedIds = Array.from(document.querySelectorAll('.account-checkbox:checked'))
        .map(cb => cb.value);
    
    if (!action) {
        alert('Pilih aksi terlebih dahulu!');
        return;
    }
    
    if (selectedIds.length === 0) {
        alert('Tidak ada akun yang dipilih!');
        return;
    }
    
    switch (action) {
        case 'activate':
            this.bulkActivateAccounts(selectedIds);
            break;
        case 'deactivate':
            this.bulkDeactivateAccounts(selectedIds);
            break;
        case 'resetPassword':
            this.bulkResetPassword(selectedIds);
            break;
        case 'moveClass':
            this.showBulkMoveClassModal(selectedIds);
            break;
        case 'removeFromClass':
            this.bulkRemoveFromClass(selectedIds);
            break;
    }
}

// ✅ METHOD YANG BENAR - ganti yang lama
editAccount(accountId) {
    console.log('Edit account clicked:', accountId);
    const account = this.state.data.accounts.find(acc => acc.id === accountId);
    
    if (!account) {
        alert('Akun tidak ditemukan!');
        return;
    }
    
    // Tampilkan modal edit dengan data akun
    this.showModal('editAccount', { account: account });
}

showResetPasswordModal(accountId) {
    this.showModal('confirmResetPassword', { accountId: accountId });
}

showMoveClassModal(accountId) {
    this.showModal('moveClass', { accountId: accountId });
}

removeFromClass(accountId) {
    if (!confirm('Yakin ingin menghapus akun ini dari kelas?')) return;
    
    const account = this.state.data.accounts.find(acc => acc.id === accountId);
    if (account && account.classID) {
        // Update student count in class
        const classObj = this.state.data.classes.find(c => c.classID === account.classID);
        if (classObj && classObj.studentCount > 0) {
            classObj.studentCount--;
        }
        
        // Remove from class
        account.classID = null;
        this.saveData();
        
        this.logActivity('account_removed_from_class', 
            `${this.state.currentUser.name} menghapus ${account.name} dari kelas`);
        
        alert('Akun berhasil dihapus dari kelas!');
        this.render();
    }
}

showDeleteAccountModal(accountId) {
    const account = this.state.data.accounts.find(acc => acc.id === accountId);
    this.showModal('confirmDeleteAccount', { account: account });
}

// ✅ METHOD BARU - handle edit account
handleEditAccount(accountId) {
    const account = this.state.data.accounts.find(acc => acc.id === accountId);
    
    if (!account) {
        alert('Akun tidak ditemukan!');
        return;
    }

    // Ambil nilai dari form
    const newName = document.getElementById('editAccountName').value;
    const newUsername = document.getElementById('editAccountUsername').value;
    const newEmail = document.getElementById('editAccountEmail').value;
    const newRole = document.getElementById('editAccountRole').value;
    const newStatus = document.getElementById('editAccountStatus').value;
    const newPassword = document.getElementById('editAccountPassword') ? document.getElementById('editAccountPassword').value : '';
    const newNIS = document.getElementById('editAccountNIS') ? document.getElementById('editAccountNIS').value : null;
    const newClassID = document.getElementById('editAccountClass') ? document.getElementById('editAccountClass').value : null;

    // Validasi input
    if (!newName || !newUsername || !newEmail) {
        alert('Nama, username, dan email harus diisi!');
        return;
    }

    // Cek username uniqueness (kecuali akun yang sedang diedit)
    const existingUser = this.state.data.accounts.find(
        acc => acc.username === newUsername && acc.id !== accountId
    );
    if (existingUser) {
        alert('Username sudah digunakan oleh akun lain!');
        return;
    }

    // Cek email uniqueness (kecuali akun yang sedang diedit)
    const existingEmail = this.state.data.accounts.find(
        acc => acc.email === newEmail && acc.id !== accountId
    );
    if (existingEmail) {
        alert('Email sudah digunakan oleh akun lain!');
        return;
    }

    // Simpan kelas lama untuk update count
    const oldClassID = account.classID;

    // Update data akun
    account.name = newName;
    account.username = newUsername;
    account.email = newEmail;
    account.role = newRole;
    account.isActive = newStatus === 'active';
    
    // Update NIS jika siswa
    if (newNIS) {
        account.nis = newNIS;
    }

    // Handle perubahan kelas untuk siswa
    if (newRole === 'siswa' && newClassID) {
        // Kurangi count dari kelas lama
        if (oldClassID && oldClassID !== newClassID) {
            const oldClass = this.state.data.classes.find(c => c.classID === oldClassID);
            if (oldClass && oldClass.studentCount > 0) {
                oldClass.studentCount--;
            }
        }
        
        // Tambah count ke kelas baru
        const newClass = this.state.data.classes.find(c => c.classID === newClassID);
        if (newClass) {
            newClass.studentCount++;
        }
        
        account.classID = newClassID;
    } else if (newRole === 'guru') {
        // Jika role berubah dari siswa ke guru, kurangi count dari kelas lama
        if (oldClassID) {
            const oldClass = this.state.data.classes.find(c => c.classID === oldClassID);
            if (oldClass && oldClass.studentCount > 0) {
                oldClass.studentCount--;
            }
            account.classID = null;
        }
    }

    // Update password jika diisi
    if (newPassword && newPassword.length >= 6) {
        account.password = window.MBG_UTILS.hashPassword(newPassword);
    } else if (newPassword && newPassword.length < 6) {
        alert('Password minimal 6 karakter!');
        return;
    }

    // Simpan data
    this.saveData();
    
    // Log activity
    this.logActivity('account_updated', 
        `${this.state.currentUser.name} mengupdate data akun ${account.name}`);
    
    alert('Data akun berhasil diupdate!');
    this.closeModal();
    this.render();
}

// ✅ TAMBAHKAN METHOD editAccount
editAccount(accountId) {
    console.log('Edit account clicked:', accountId);
    const account = this.state.data.accounts.find(acc => acc.id === accountId);
    
    if (!account) {
        alert('Akun tidak ditemukan!');
        return;
    }
    
    this.showModal('editAccount', { account: account });
}

// Method untuk reset password
handleResetPassword(accountId) {
    const account = this.state.data.accounts.find(acc => acc.id === accountId);
    const defaultPassword = 'password123';
    
    account.password = window.MBG_UTILS.hashPassword(defaultPassword);
    this.saveData();
    
    this.logActivity('password_reset', 
        `${this.state.currentUser.name} mereset password ${account.name}`);
    
    alert(`Password berhasil direset ke: ${defaultPassword}`);
    this.closeModal();
}

// Method untuk pindah kelas
handleMoveClass(accountId) {
    const targetClassId = document.getElementById('targetClassMove').value;
    if (!targetClassId) {
        alert('Pilih kelas tujuan terlebih dahulu!');
        return;
    }

    const account = this.state.data.accounts.find(acc => acc.id === accountId);
    const oldClassId = account.classID;
    const targetClass = this.state.data.classes.find(c => c.classID === targetClassId);

    // Update class student counts
    if (oldClassId) {
        const oldClass = this.state.data.classes.find(c => c.classID === oldClassId);
        if (oldClass && oldClass.studentCount > 0) {
            oldClass.studentCount--;
        }
    }
    
    if (targetClass) {
        targetClass.studentCount++;
    }

    // Move account
    account.classID = targetClassId;
    this.saveData();

    this.logActivity('account_moved', 
        `${this.state.currentUser.name} memindahkan ${account.name} ke ${targetClass.name}`);
    
    alert('Akun berhasil dipindahkan!');
    this.closeModal();
    this.render();
}

handleBulkMoveClass(accountIds) {
    const targetClassId = document.getElementById('bulkTargetClass').value;
    if (!targetClassId) {
        alert('Pilih kelas tujuan terlebih dahulu!');
        return;
    }

    const targetClass = this.state.data.classes.find(c => c.classID === targetClassId);
    
    accountIds.forEach(id => {
        const account = this.state.data.accounts.find(acc => acc.id === id);
        if (account) {
            // Update old class count
            if (account.classID) {
                const oldClass = this.state.data.classes.find(c => c.classID === account.classID);
                if (oldClass && oldClass.studentCount > 0) {
                    oldClass.studentCount--;
                }
            }
            
            // Update new class count and move account
            if (targetClass) {
                targetClass.studentCount++;
            }
            account.classID = targetClassId;
        }
    });

    this.saveData();
    this.logActivity('bulk_move_class', 
        `${this.state.currentUser.name} memindahkan ${accountIds.length} akun ke ${targetClass.name}`);
    
    alert(`Berhasil memindahkan ${accountIds.length} akun ke ${targetClass.name}!`);
    this.closeModal();
    this.render();
}

handleDeleteAccount(accountId) {
    const confirmation = document.getElementById('deleteConfirmation').value;
    if (confirmation !== 'HAPUS') {
        alert('Konfirmasi tidak sesuai! Ketik "HAPUS" untuk melanjutkan.');
        return;
    }

    const account = this.state.data.accounts.find(acc => acc.id === accountId);
    
    // Remove from class if exists
    if (account.classID) {
        const classObj = this.state.data.classes.find(c => c.classID === account.classID);
        if (classObj && classObj.studentCount > 0) {
            classObj.studentCount--;
        }
    }

    // Delete account permanently
    this.state.data.accounts = this.state.data.accounts.filter(acc => acc.id !== accountId);
    this.saveData();

    this.logActivity('account_deleted', 
        `${this.state.currentUser.name} menghapus akun ${account.name} secara permanen`);
    
    alert('Akun berhasil dihapus permanen!');
    this.closeModal();
    this.render();
}


// BULK ACTION HANDLERS
bulkActivateAccounts(accountIds) {
    accountIds.forEach(id => {
        const account = this.state.data.accounts.find(acc => acc.id === id);
        if (account) {
            account.isActive = true;
        }
    });
    this.saveData();
    this.logActivity('bulk_activate', `${this.state.currentUser.name} mengaktifkan ${accountIds.length} akun`);
    alert(`${accountIds.length} akun berhasil diaktifkan!`);
    this.render();
}

bulkDeactivateAccounts(accountIds) {
    accountIds.forEach(id => {
        const account = this.state.data.accounts.find(acc => acc.id === id);
        if (account && account.id !== this.state.currentUser.id) {
            account.isActive = false;
        }
    });
    this.saveData();
    this.logActivity('bulk_deactivate', `${this.state.currentUser.name} menonaktifkan ${accountIds.length} akun`);
    alert(`${accountIds.length} akun berhasil dinonaktifkan!`);
    this.render();
}

bulkResetPassword(accountIds) {
    accountIds.forEach(id => {
        const account = this.state.data.accounts.find(acc => acc.id === id);
        if (account) {
            account.password = window.MBG_UTILS.hashPassword('password123');
        }
    });
    this.saveData();
    this.logActivity('bulk_reset_password', `${this.state.currentUser.name} mereset password ${accountIds.length} akun`);
    alert(`Password ${accountIds.length} akun berhasil direset ke: password123`);
    this.render();
}

showBulkMoveClassModal(accountIds) {
    this.showModal('bulkMoveClass', { accountIds: accountIds });
}

bulkRemoveFromClass(accountIds) {
    accountIds.forEach(id => {
        const account = this.state.data.accounts.find(acc => acc.id === id);
        if (account && account.classID) {
            const classObj = this.state.data.classes.find(c => c.classID === account.classID);
            if (classObj && classObj.studentCount > 0) {
                classObj.studentCount--;
            }
            account.classID = null;
        }
    });
    this.saveData();
    this.logActivity('bulk_remove_class', `${this.state.currentUser.name} menghapus ${accountIds.length} akun dari kelas`);
    alert(`${accountIds.length} akun berhasil dihapus dari kelas!`);
    this.render();
}

// EXPORT DATA
exportAccountsData() {
    const allAccounts = this.state.data.accounts.filter(acc => acc.role !== 'owner');
    const exportData = allAccounts.map(account => {
        const classObj = this.state.data.classes.find(c => c.classID === account.classID);
        return {
            'Nama Lengkap': account.name,
            'Username': account.username,
            'Role': account.role === 'guru' ? 'Guru' : 'Siswa',
            'Kelas': classObj ? classObj.name : 'Tanpa Kelas',
            'NIS/NIP': account.nis || account.nip || '-',
            'Email': account.email,
            'Status': account.isActive !== false ? 'Aktif' : 'Non-Aktif',
            'Login Terakhir': account.lastLogin ? window.MBG_UTILS.formatTime(account.lastLogin) : 'Belum pernah',
            'Tanggal Dibuat': window.MBG_UTILS.formatDate(account.createdAt)
        };
    });
    
    this.exportCSV(exportData, `mbg_akun_${new Date().toISOString().split('T')[0]}.csv`);
}
    
    // ✅ NEW: Show ranking modal
    showRankingModal() {
        const classRankings = window.MBG_UTILS.calculateClassRanking(this.state.data);
        this.showModal('ranking', { rankings: classRankings });
    }
    
    // ✅ NEW: Render ranking modal
    renderRankingModal(rankings) {
        return `
            <div class="modal-header">
                <h3 class="modal-title">🏆 Ranking Kelas</h3>
                <button class="modal-close">&times;</button>
            </div>
            <div class="modal-body">
                <div class="ranking-info mb-3">
                    <p class="text-secondary">Berdasarkan presentase upload lengkap bulan ini</p>
                </div>
                
                <div class="ranking-list">
                    ${rankings.map((classObj, index) => {
                        const category = window.MBG_UTILS.getRankingCategory(classObj.performance);
                        return `
                            <div class="ranking-item" style="
                                border-left: 4px solid ${category.color};
                                padding: 1rem;
                                margin-bottom: 0.5rem;
                                background: var(--dark-surface);
                                border-radius: 0 var(--border-radius) var(--border-radius) 0;
                            ">
                                <div class="d-flex justify-between align-center">
                                    <div>
                                        <div style="font-weight: 600; font-size: 1.1rem;">
                                            ${index + 1}. ${classObj.name}
                                        </div>
                                        <div style="color: ${category.color}; font-weight: 500;">
                                            ${category.label}
                                        </div>
                                        <div class="text-secondary" style="font-size: 0.9rem;">
                                            ${classObj.totalStudents} siswa • ${classObj.completedUploads}/${classObj.totalUploads} upload
                                        </div>
                                    </div>
                                    <div style="text-align: right;">
                                        <div style="font-size: 1.5rem; font-weight: bold; color: ${category.color};">
                                            ${classObj.performance}%
                                        </div>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                    
                    ${rankings.length === 0 ? `
                        <div class="text-center py-4">
                            <p>Belum ada data ranking</p>
                        </div>
                    ` : ''}
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" onclick="app.closeModal()">Tutup</button>
            </div>
        `;
    }

// ✅ METHOD BARU - taruh SETELAH renderOwnerDashboard()
// ✅ GANTI METHOD renderOwnerDashboard() YANG LAMA - sekitar baris 1200
renderOwnerDashboard() {
    const students = this.state.data.accounts.filter(acc => acc.role === 'siswa');
    const teachers = this.state.data.accounts.filter(acc => acc.role === 'guru');
    const classes = this.state.data.classes;
    const settings = this.state.data.settings;
    
    return `
        <div class="navbar">
            <div class="navbar-brand">MBG - Owner</div>
            <div class="navbar-nav">
                <div class="navbar-user">
                    <div class="user-avatar">O</div>
                    <span>${this.state.currentUser.name}</span>
                </div>
               <button class="btn btn-sm btn-secondary" data-logout>Logout</button>
            </div>
        </div>
     </div>
        
        <div class="sidebar-layout">
            <div class="sidebar">
                <ul class="sidebar-menu">
                    <li class="sidebar-item">
                        <a href="#" class="sidebar-link ${this.state.page === 'dashboard' ? 'active' : ''}" 
                           onclick="app.showDashboard()">📊 Dashboard</a>
                    </li>
                    <li class="sidebar-item">
                        <a href="#" class="sidebar-link ${this.state.page === 'accountManagement' ? 'active' : ''}" 
                           onclick="app.showAccountManagement()">👥 Manajemen Akun</a>
                    </li>
                    <li class="sidebar-item">
                        <a href="#" class="sidebar-link ${this.state.page === 'broadcastManagement' ? 'active' : ''}" 
                           onclick="app.showBroadcastManagement()">📢 Broadcast</a>
                    </li>
                     <a href="#" class="sidebar-link" onclick="app.exportMBGData()"> 🎰 Export Data</a>
                    </li>
                         <li class="sidebar-item">
                        <a href="#" class="sidebar-link" onclick="app.showModal('settings')">⚙️ Pengaturan</a>
                    </li>
                </ul>
            </div>
            
            <div class="main-content">
                ${this.state.page === 'accountManagement' ? 
                    this.renderAccountManagement() : 
                    this.state.page === 'broadcastManagement' ?
                    this.renderBroadcastManagement() :
                    this.renderOwnerDashboardContent()
                }
            </div>
        </div>
        
        <div class="developer-footer">
            <p>Developed with ❤️ by <strong>${settings.developer || 'Jhofan Margani'}</strong></p>
            <p>Version ${settings.version || '1.0.0'} • Last update: ${settings.lastUpdate || new Date().toLocaleDateString('id-ID')}</p>
        </div>
    `;
}

// ✅ PERBAIKAN: Di renderOwnerDashboardContent() - tambah MBG stats
// ✅ PERBAIKAN: Di renderOwnerDashboardContent() - tambah MBG stats
renderOwnerDashboardContent() {
    const students = this.state.data.accounts.filter(acc => acc.role === 'siswa');
    const teachers = this.state.data.accounts.filter(acc => acc.role === 'guru');
    const classes = this.state.data.classes;
    
    // Hitung stats MBG - GUNAKAN SAFE CHECK
    const mbgStats = this.calculateTodayMBG();
    const mbgHistory = window.MBG_UTILS?.getMBGStats ? window.MBG_UTILS.getMBGStats(this.state.data, 'week') : [];
    
    // FIX: Pastikan properti ada sebelum mengakses
    const classTotals = mbgStats?.classTotals || {};
    const pendingClasses = mbgStats?.pendingClasses || [];
    
    return `
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Dashboard Owner</h2>
                <div class="d-flex gap-2">
                    <button class="btn btn-primary" onclick="app.showModal('addClass')">Tambah Kelas</button>
                    <button class="btn btn-success" onclick="app.showModal('addUser')">Tambah Pengguna</button>
                    <button class="btn btn-secondary" onclick="app.exportSchoolData()">Export Data Sekolah</button>
                </div>
            </div>
            
            <!-- ✅ TAMBAH STATS MBG -->
            <div class="mbg-stats-card">
                <div class="mbg-stats-header">
                    <h4>🍱 REKAP OMEPRENG (MBG) HARI INI</h4>
                    <span class="mbg-date">${window.MBG_UTILS?.formatDate ? window.MBG_UTILS.formatDate(new Date()) : new Date().toLocaleDateString()}</span>
                </div>
                <div class="mbg-stats-grid">
                    <div class="mbg-stat approved">
                        <div class="mbg-stat-value">${mbgStats?.totalApproved || 0}</div>
                        <div class="mbg-stat-label">TOTAL MBG DISETUJUI</div>
                    </div>
                    <div class="mbg-stat pending">
                        <div class="mbg-stat-value">${mbgStats?.totalPending || 0}</div>
                        <div class="mbg-stat-label">MENUNGGU APPROVAL</div>
                    </div>
                    <div class="mbg-stat classes">
                        <div class="mbg-stat-value">${Object.keys(classTotals).length}</div>
                        <div class="mbg-stat-label">KELAS SUDAH LAPOR</div>
                    </div>
                    <div class="mbg-stat pending-classes">
                        <div class="mbg-stat-value">${pendingClasses.length}</div>
                        <div class="mbg-stat-label">KELAS PENDING</div>
                    </div>
                </div>
                
                <!-- ✅ GRAFIK SEDERHANA MBG -->
                ${mbgHistory.length > 0 ? `
                    <div class="mbg-chart-container mt-3">
                        <h5>📈 Tren MBG 7 Hari Terakhir</h5>
                        <div class="mbg-chart">
                            ${mbgHistory.map(day => {
                                const maxHeight = 100; // px
                                const maxValue = Math.max(...mbgHistory.map(d => d.total || 0), 1);
                                const percentage = ((day.total || 0) / maxValue * 100) || 0;
                                const height = (percentage * maxHeight / 100);
                                
                                return `
                                    <div class="mbg-chart-column" title="${day.label || 'Hari'}: ${day.total || 0} MBG">
                                        <div class="mbg-chart-bar" style="height: ${height}px"></div>
                                        <div class="mbg-chart-label">${day.label ? day.label.split(' ')[0] : 'H'}</div>
                                        <div class="mbg-chart-value">${day.total || 0}</div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
            
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">${students.length}</div>
                    <div class="stat-label">Total Siswa</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${teachers.length}</div>
                    <div class="stat-label">Total Guru</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${classes.length}</div>
                    <div class="stat-label">Total Kelas</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${mbgStats?.totalApproved || 0}</div>
                    <div class="stat-label">Total MBG Hari Ini</div>
                </div>
            </div>
            
            <!-- ✅ DAFTAR KELAS DENGAN MBG -->
            <div class="card mt-3">
                <div class="card-header">
                    <h4>🍱 MBG per Kelas (Hari Ini)</h4>
                </div>
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Kelas</th>
                                <th>Jumlah MBG Disetujui</th>
                                <th>Status</th>
                                <th>Detail</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${classes.map(c => {
                                // FIX: Gunakan optional chaining dan nullish coalescing
                                const mbgCount = classTotals[c.name] || 0;
                                const isPending = pendingClasses.includes(c.name);
                                
                                return `
                                    <tr>
                                        <td><strong>${c.name || 'N/A'}</strong></td>
                                        <td>
                                            <div class="mbg-count">${mbgCount}</div>
                                            <small class="text-secondary">ompreng</small>
                                        </td>
                                        <td>
                                            ${isPending ? 
                                                '<span class="badge badge-pending">⏳ Ada Pending</span>' : 
                                                mbgCount > 0 ? 
                                                '<span class="badge badge-success">✅ Selesai</span>' : 
                                                '<span class="badge badge-secondary">❌ Belum Lapor</span>'
                                            }
                                        </td>
                                        <td>
                                            <button class="btn btn-sm btn-secondary" 
                                                    onclick="app.showClassMBGDetail('${c.classID || ''}')">
                                                Lihat Detail
                                            </button>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
            
            <!-- ✅ DAFTAR KELAS YANG BELUM DI-APPROVE -->
            ${pendingClasses.length > 0 ? `
                <div class="alert alert-warning mt-3">
                    <h5>⚠️ Perhatian: ${pendingClasses.length} Kelas Pending Approval</h5>
                    <p>Kelas berikut memiliki data MBG yang belum di-approve:</p>
                    <ul>
                        ${pendingClasses.map(c => `<li><strong>${c}</strong> - Menunggu approval guru</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
        </div>
        
        <!-- Activity Log tetap -->
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Aktivitas Terbaru</h3>
            </div>
            <div class="activity-log">
                ${(this.state.data.activityLogs || []).slice(0, 10).map(log => `
                    <div class="activity-item">
                        <div class="activity-icon">${log.type && log.type.includes('mbg') ? '🍱' : '📝'}</div>
                        <div class="activity-content">
                            <div class="activity-message">${log.message || ''}</div>
                            <div class="activity-time">
                                ${window.MBG_UTILS?.formatDate ? window.MBG_UTILS.formatDate(log.timestamp) : log.timestamp || ''} - 
                                ${window.MBG_UTILS?.formatTime ? window.MBG_UTILS.formatTime(log.timestamp) : ''}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}


    // ✅ METHOD BARU - taruh SETELAH renderOwnerDashboardContent()
renderAccountManagement() {
    const allAccounts = this.state.data.accounts.filter(acc => acc.role !== 'owner');
    const classes = this.state.data.classes;

    return `
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">👥 Manajemen Akun</h2>
                <div class="d-flex gap-2">
                    <button class="btn btn-success" onclick="app.showModal('addUser')">
                        + Tambah Akun Baru
                    </button>
                    <button class="btn btn-secondary" onclick="app.exportAccountsData()">
                        📊 Export Data
                    </button>
                </div>
            </div>
            
            <div class="card-body">
                <!-- Stats -->
                <div class="stats-grid mb-3">
                    <div class="stat-card">
                        <div class="stat-value">${allAccounts.length}</div>
                        <div class="stat-label">Total Akun</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${allAccounts.filter(acc => acc.role === 'guru').length}</div>
                        <div class="stat-label">Guru</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${allAccounts.filter(acc => acc.role === 'siswa').length}</div>
                        <div class="stat-label">Siswa</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${allAccounts.filter(acc => acc.isActive !== false).length}</div>
                        <div class="stat-label">Aktif</div>
                    </div>
                </div>

                <!-- Accounts Table -->
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Nama Lengkap</th>
                                <th>Username</th>
                                <th>Role</th>
                                <th>Kelas</th>
                                <th>NIS/NIP</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${allAccounts.map(account => {
                                const classObj = this.state.data.classes.find(c => c.classID === account.classID);
                                const isActive = account.isActive !== false;
                                
                                return `
                                    <tr>
                                        <td>
                                            <div class="d-flex align-center gap-2">
                                                <div class="user-avatar sm">${account.name.charAt(0)}</div>
                                                <span>${account.name}</span>
                                            </div>
                                        </td>
                                        <td>${account.username}</td>
                                        <td>
                                            <span class="badge ${account.role === 'guru' ? 'badge-primary' : 'badge-success'}">
                                                ${account.role === 'guru' ? '👨‍🏫 Guru' : '👨‍🎓 Siswa'}
                                            </span>
                                        </td>
                                        <td>${classObj ? classObj.name : '<em class="text-secondary">Tanpa kelas</em>'}</td>
                                        <td>${account.nis || '-'}</td>
                                        <td>
                                            <span class="badge ${isActive ? 'badge-success' : 'badge-secondary'}">
                                                ${isActive ? '✅ Aktif' : '❌ Non-aktif'}
                                            </span>
                                        </td>
                                        <td>
                                            <div class="d-flex gap-1">
                                                <button class="btn btn-sm btn-primary" onclick="app.editAccount('${account.id}')">
                                                    Edit
                                                </button>
                                                ${account.id !== this.state.currentUser.id ? `
                                                    <button class="btn btn-sm btn-danger" onclick="app.showDeleteAccountModal('${account.id}')">
                                                        Hapus
                                                    </button>
                                                ` : ''}
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                            
                            ${allAccounts.length === 0 ? `
                                <tr>
                                    <td colspan="7" class="text-center">Belum ada akun yang terdaftar</td>
                                </tr>
                            ` : ''}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

// ✅ PERBAIKAN: Guru Dashboard dengan data MBG
renderGuruDashboard() {
    const allClasses = this.state.data.classes;
    const settings = this.state.data.settings;
    
    // PERBAIKAN: Gunakan local date string
    const today = window.MBG_UTILS.getLocalDateString();
    const todayUploads = this.state.data.uploads[today] ? Object.values(this.state.data.uploads[today]) : [];
    
    // Hitung stats untuk tabs
    const pendingUploads = todayUploads.filter(u => u.status === 'pending');
    const approvedUploads = todayUploads.filter(u => u.status === 'lengkap' || u.status === 'terlambat');
    const rejectedUploads = todayUploads.filter(u => u.status === 'rejected');
    
    // Hitung statistik MBG untuk guru
    const mbgStats = this.calculateTodayMBG();
    
    return `
        <div class="navbar">
            <div class="navbar-brand">MBG - Guru</div>
            <div class="navbar-nav">
                <div class="navbar-user">
                    <div class="user-avatar">G</div>
                    <span>${this.state.currentUser.name}</span>
                </div>
                <button class="btn btn-sm btn-secondary" data-logout>Logout</button>
            </div>
        </div>
        
        <div class="sidebar-layout">
            <div class="sidebar">
                <ul class="sidebar-menu">
                    <li class="sidebar-item">
                        <a href="#" class="sidebar-link active">📊 Dashboard</a>
                    </li>
                    ${allClasses.map(c => `
                        <li class="sidebar-item">
                            <a href="#" class="sidebar-link" onclick="app.selectClass('${c.classID}')">
                                👥 ${c.name}
                            </a>
                        </li>
                    `).join('')}
                </ul>
            </div>
            
            <div class="main-content">
                ${this.state.selectedClass ? this.renderClassDetails() : `
                    <div class="card">
                        <div class="card-header">
                            <h2 class="card-title">Dashboard Guru</h2>
                            <div class="d-flex gap-2">
                                <button class="btn btn-secondary" onclick="app.exportClassData()">Export Data Semua Kelas</button>
                                <button class="btn btn-primary" onclick="app.exportMBGData()">Export Data MBG</button>
                            </div>
                        </div>
                        
                        <!-- ✅ TAMBAH STATISTIK MBG UNTUK GURU -->
                        <div class="mbg-stats-card mb-3">
                            <div class="mbg-stats-header">
                                <h4>🍱 REKAP OMEPRENG (MBG) HARI INI</h4>
                                <span class="mbg-date">${window.MBG_UTILS.formatDate(new Date())}</span>
                            </div>
                            <div class="mbg-stats-grid">
                                <div class="mbg-stat approved">
                                    <div class="mbg-stat-value">${mbgStats.totalApproved}</div>
                                    <div class="mbg-stat-label">TOTAL DISETUJUI</div>
                                </div>
                                <div class="mbg-stat pending">
                                    <div class="mbg-stat-value">${mbgStats.totalPending}</div>
                                    <div class="mbg-stat-label">MENUNGGU APPROVAL</div>
                                </div>
                                <div class="mbg-stat classes">
                                    <div class="mbg-stat-value">${Object.keys(mbgStats.classTotals).length}</div>
                                    <div class="mbg-stat-label">KELAS SUDAH LAPOR</div>
                                </div>
                                <div class="mbg-stat pending-classes">
                                    <div class="mbg-stat-value">${mbgStats.pendingClasses.length}</div>
                                    <div class="mbg-stat-label">KELAS PENDING</div>
                                </div>
                            </div>
                            
                            <!-- ✅ ALERT JIKA ADA DATA PENDING -->
                            ${mbgStats.totalPending > 0 ? `
                                <div class="alert alert-warning mt-3">
                                    <strong>⚠️ Ada ${mbgStats.totalPending} MBG dari ${mbgStats.pendingClasses.length} kelas menunggu approval!</strong>
                                    <p class="mb-0 mt-1">Segera review dan approve data MBG.</p>
                                </div>
                            ` : mbgStats.totalApproved > 0 ? `
                                <div class="alert alert-success mt-3">
                                    <strong>✅ Semua MBG sudah di-approve hari ini!</strong>
                                    <p class="mb-0 mt-1">Total: <strong>${mbgStats.totalApproved} ompreng</strong> dari ${Object.keys(mbgStats.classTotals).length} kelas.</p>
                                </div>
                            ` : `
                                <div class="alert alert-info mt-3">
                                    <strong>ℹ️ Belum ada data MBG hari ini</strong>
                                    <p class="mb-0 mt-1">Tunggu siswa mengupload data.</p>
                                </div>
                            `}
                        </div>
                        
                        <!-- TABS UNTUK APPROVAL SYSTEM -->
                        <div class="tabs">
                            <button class="tab ${this.state.activeTab === 'all' ? 'active' : ''}" onclick="app.setActiveTab('all')">
                                Semua Upload
                            </button>
                            <button class="tab ${this.state.activeTab === 'pending' ? 'active' : ''}" onclick="app.setActiveTab('pending')">
                                Perlu Approval
                                ${pendingUploads.length > 0 ? `<span class="tab-badge">${pendingUploads.length}</span>` : ''}
                            </button>
                            <button class="tab ${this.state.activeTab === 'approved' ? 'active' : ''}" onclick="app.setActiveTab('approved')">
                                Disetujui
                            </button>
                            <button class="tab ${this.state.activeTab === 'rejected' ? 'active' : ''}" onclick="app.setActiveTab('rejected')">
                                Ditolak
                            </button>
                            <!-- ✅ TAMBAH TAB MBG -->
                            <button class="tab ${this.state.activeTab === 'mbg' ? 'active' : ''}" onclick="app.setActiveTab('mbg')">
                                🍱 Data MBG
                                ${mbgStats.totalPending > 0 ? `<span class="tab-badge" style="background: var(--warning);">${mbgStats.totalPending}</span>` : ''}
                            </button>
                        </div>
                        
                        <div class="card-body">
                            ${this.state.activeTab === 'mbg' ? this.renderMBGDataForGuru() : this.renderUploadsByTab()}
                        </div>
                    </div>
                `}
                
                <!-- ✅ TAMBAH DEVELOPER FOOTER -->
                <div class="developer-footer mt-3">
                    <p>Developed with ❤️ by <strong>${settings.developer || 'Jhofan Margani'}</strong></p>
                    <p>Version ${settings.version || '1.0.0'} • Last update: ${settings.lastUpdate || new Date().toLocaleDateString('id-ID')}</p>
                </div>
            </div>
        </div>
    `;
}
    
    // Method untuk render uploads berdasarkan tab aktif
    renderUploadsByTab() {
        // PERBAIKAN: Gunakan local date string
        const today = window.MBG_UTILS.getLocalDateString();
        const allUploads = this.state.data.uploads[today] ? Object.values(this.state.data.uploads[today]) : [];
        
        let filteredUploads = [];
        let title = '';
        
        switch (this.state.activeTab) {
            case 'pending':
                filteredUploads = allUploads.filter(u => u.status === 'pending');
                title = 'Upload Menunggu Approval';
                break;
            case 'approved':
                filteredUploads = allUploads.filter(u => u.status === 'lengkap' || u.status === 'terlambat');
                title = 'Upload yang Disetujui';
                break;
            case 'rejected':
                filteredUploads = allUploads.filter(u => u.status === 'rejected');
                title = 'Upload yang Ditolak';
                break;
            default:
                filteredUploads = allUploads;
                title = 'Semua Upload Hari Ini';
        }
        
        if (filteredUploads.length === 0) {
            return `
                <div class="text-center">
                    <p>Tidak ada data untuk ditampilkan.</p>
                </div>
            `;
        }
        
        return `
            <h4>${title} (${filteredUploads.length})</h4>
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Siswa</th>
                            <th>Kelas</th>
                            <th>Waktu Upload</th>
                            <th>Status</th>
                            <th>Deskripsi</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${filteredUploads.map(upload => {
                            const student = this.state.data.accounts.find(acc => acc.id === upload.studentID);
                            const classObj = this.state.data.classes.find(c => c.classID === student.classID);
                            
                            let statusBadge = '';
                            switch (upload.status) {
                                case 'pending':
                                    statusBadge = '<span class="badge badge-pending">⏳ Menunggu</span>';
                                    break;
                                case 'lengkap':
                                    statusBadge = '<span class="badge badge-success">✅ Lengkap</span>';
                                    break;
                                case 'terlambat':
                                    statusBadge = '<span class="badge badge-warning">⚠️ Terlambat</span>';
                                    break;
                                case 'rejected':
                                    statusBadge = '<span class="badge badge-rejected">❌ Ditolak</span>';
                                    break;
                            }
                            
                            let actions = '';
                            if (upload.status === 'pending') {
                                actions = `<button class="btn btn-sm btn-primary" onclick="app.showModal('reviewUpload', { studentID: '${upload.studentID}', date: '${today}' })">Review</button>`;
                            } else if (upload.status === 'rejected') {
                                actions = `<button class="btn btn-sm btn-secondary" onclick="app.showModal('studentNotes', { studentID: '${upload.studentID}' })">Lihat Detail</button>`;
                            } else {
                                actions = `<button class="btn btn-sm btn-secondary" onclick="app.showModal('studentNotes', { studentID: '${upload.studentID}' })">Lihat & Beri Catatan</button>`;
                            }
                            
                            return `
                                <tr>
                                    <td>${student.name}</td>
                                    <td>${classObj ? classObj.name : '-'}</td>
                                    <td>${window.MBG_UTILS.formatTime(upload.timestamp)}</td>
                                    <td>${statusBadge}</td>
                                    <td>${upload.description || '-'}</td>
                                    <td>${actions}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }
    
// ✅ PERBAIKAN: Render class details dengan data MBG
renderClassDetails() {
    const classObj = this.state.data.classes.find(c => c.classID === this.state.selectedClass);
    const students = this.state.data.accounts.filter(
        acc => acc.role === 'siswa' && acc.classID === this.state.selectedClass
    );
    
    // PERBAIKAN: Gunakan local date string
    const today = window.MBG_UTILS.getLocalDateString();
    const todayUploads = this.state.data.uploads[today] || {};
    
    // Hitung statistik MBG untuk kelas ini
    let totalMBGClass = 0;
    let pendingMBGClass = 0;
    let approvedMBGClass = 0;
    
    students.forEach(s => {
        const upload = todayUploads[s.id];
        if (upload?.mbg) {
            if (upload.mbg.status === 'approved') {
                approvedMBGClass += upload.mbg.approvedQuantity || upload.mbg.quantity;
                totalMBGClass += upload.mbg.approvedQuantity || upload.mbg.quantity;
            } else if (upload.mbg.status === 'pending') {
                pendingMBGClass += upload.mbg.quantity;
                totalMBGClass += upload.mbg.quantity;
            }
        }
    });
    
    return `
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Kelas: ${classObj.name}</h2>
                <div class="d-flex gap-2">
                    <button class="btn btn-secondary" onclick="app.state.selectedClass = null; app.render();">Kembali</button>
                    <button class="btn btn-primary" onclick="app.exportClassData('${classObj.classID}')">Export Data Kelas</button>
                </div>
            </div>
            
            <!-- ✅ TAMBAH STATISTIK MBG KELAS -->
            <div class="mbg-class-stats mb-3">
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-value">${students.length}</div>
                        <div class="stat-label">Total Siswa</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${totalMBGClass}</div>
                        <div class="stat-label">Total MBG</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${approvedMBGClass}</div>
                        <div class="stat-label">MBG Disetujui</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${pendingMBGClass}</div>
                        <div class="stat-label">MBG Pending</div>
                    </div>
                </div>
            </div>
            
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>NIS</th>
                            <th>Nama Siswa</th>
                            <th>Status Upload</th>
                            <th>MBG</th>
                            <th>Status MBG</th>
                            <th>Deskripsi</th>
                            <th>Catatan</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${students.map(s => {
                            const upload = todayUploads[s.id];
                            let statusBadge = '<span class="badge badge-danger">Belum Upload</span>';
                            let mbgBadge = '<span class="badge badge-secondary">-</span>';
                            let mbgStatusBadge = '';
                            let description = '-';
                            let notes = '-';
                            let actions = '';
                            
                            if (upload) {
                                // Status Upload
                                switch (upload.status) {
                                    case 'pending':
                                        statusBadge = '<span class="badge badge-pending">⏳ Menunggu</span>';
                                        break;
                                    case 'lengkap':
                                        statusBadge = '<span class="badge badge-success">✅ Lengkap</span>';
                                        break;
                                    case 'terlambat':
                                        statusBadge = '<span class="badge badge-warning">⚠️ Terlambat</span>';
                                        break;
                                    case 'rejected':
                                        statusBadge = '<span class="badge badge-rejected">❌ Ditolak</span>';
                                        break;
                                }
                                
                                // Data MBG
                                if (upload.mbg && upload.mbg.quantity > 0) {
                                    mbgBadge = `<span class="badge ${upload.mbg.status === 'approved' ? 'badge-success' : 
                                                                      upload.mbg.status === 'rejected' ? 'badge-danger' : 'badge-pending'}">
                                        ${upload.mbg.quantity} ompreng
                                    </span>`;
                                    
                                    // Status MBG
                                    mbgStatusBadge = upload.mbg.status === 'pending' ? 
                                        '<span class="badge badge-pending">⏳ Pending</span>' :
                                        upload.mbg.status === 'approved' ? 
                                        '<span class="badge badge-success">✅ Approved</span>' :
                                        '<span class="badge badge-danger">❌ Rejected</span>';
                                    
                                    // Jika approved, tampilkan jumlah yang disetujui
                                    if (upload.mbg.approvedQuantity && upload.mbg.approvedQuantity !== upload.mbg.quantity) {
                                        mbgBadge = `<span class="badge badge-success">
                                            ${upload.mbg.quantity} → ${upload.mbg.approvedQuantity}
                                        </span>`;
                                    }
                                }
                                
                                description = upload.description || '-';
                                notes = upload.notes || 
                                       (upload.rejectionReason ? `Ditolak: ${upload.rejectionReason}` : '-');
                                
                                // Tambah catatan MBG jika ada
                                if (upload.mbg?.notes) {
                                    notes += (notes !== '-' ? '<br>' : '') + `MBG: ${upload.mbg.notes}`;
                                }
                                
                                // Actions
                                if (upload.status === 'pending') {
                                    actions = `
                                        <button class="btn btn-sm btn-primary" 
                                                onclick="app.showModal('reviewUpload', { 
                                                    studentID: '${s.id}', 
                                                    date: '${today}' 
                                                })">
                                            Review
                                        </button>
                                    `;
                                } else {
                                    actions = `
                                        <button class="btn btn-sm btn-secondary" 
                                                onclick="app.showModal('studentNotes', { 
                                                    studentID: '${s.id}' 
                                                })">
                                            Lihat Detail
                                        </button>
                                    `;
                                }
                            } else {
                                actions = '<button class="btn btn-sm btn-secondary" disabled>Belum Upload</button>';
                            }
                            
                            return `
                                <tr>
                                    <td>${s.nis}</td>
                                    <td>${s.name}</td>
                                    <td>${statusBadge}</td>
                                    <td>${mbgBadge}</td>
                                    <td>${mbgStatusBadge}</td>
                                    <td>${description}</td>
                                    <td style="font-size: 0.9rem;">${notes}</td>
                                    <td>${actions}</td>
                                </tr>
                            `;
                        }).join('')}
                        ${students.length === 0 ? `
                            <tr>
                                <td colspan="8" class="text-center">Belum ada siswa di kelas ini.</td>
                            </tr>
                        ` : ''}
                    </tbody>
                </table>
            </div>
            
            <!-- ✅ TAMBAH SUMMARY MBG KELAS -->
            ${totalMBGClass > 0 ? `
                <div class="card-footer">
                    <div class="d-flex justify-between align-center">
                        <div>
                            <strong>📊 Ringkasan MBG Kelas ${classObj.name}:</strong>
                            <div class="mt-1">
                                <span class="badge badge-success">${approvedMBGClass} Disetujui</span>
                                ${pendingMBGClass > 0 ? `<span class="badge badge-pending ml-2">${pendingMBGClass} Pending</span>` : ''}
                                <span class="badge badge-primary ml-2">Total: ${totalMBGClass} ompreng</span>
                            </div>
                        </div>
                        <button class="btn btn-sm btn-info" onclick="app.showClassMBGDetail('${classObj.classID}')">
                            📋 Detail MBG Kelas
                        </button>
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}
    
// Method untuk render uploads berdasarkan tab aktif
renderUploadsByTab() {
    // PERBAIKAN: Gunakan local date string
    const today = window.MBG_UTILS.getLocalDateString();
    const allUploads = this.state.data.uploads[today] ? Object.values(this.state.data.uploads[today]) : [];
    
    let filteredUploads = [];
    let title = '';
    let emptyMessage = '';
    
    switch (this.state.activeTab) {
        case 'pending':
            filteredUploads = allUploads.filter(u => u.status === 'pending');
            title = '📋 Upload Menunggu Approval';
            emptyMessage = 'Tidak ada upload yang menunggu approval.';
            break;
        case 'approved':
            filteredUploads = allUploads.filter(u => u.status === 'lengkap' || u.status === 'terlambat');
            title = '✅ Upload yang Disetujui';
            emptyMessage = 'Belum ada upload yang disetujui hari ini.';
            break;
        case 'rejected':
            filteredUploads = allUploads.filter(u => u.status === 'rejected');
            title = '❌ Upload yang Ditolak';
            emptyMessage = 'Tidak ada upload yang ditolak.';
            break;
        default:
            filteredUploads = allUploads;
            title = '📊 Semua Upload Hari Ini';
            emptyMessage = 'Belum ada upload hari ini.';
    }
    
    if (filteredUploads.length === 0) {
        return `
            <div class="text-center py-4">
                <div style="font-size: 3rem; margin-bottom: 1rem;">📭</div>
                <h4>${title}</h4>
                <p class="text-secondary">${emptyMessage}</p>
            </div>
        `;
    }
    
    return `
        <h4>${title} (${filteredUploads.length})</h4>
        <div class="table-responsive">
            <table class="table">
                <thead>
                    <tr>
                        <th>Siswa</th>
                        <th>Kelas</th>
                        <th>Waktu Upload</th>
                        <th>Status</th>
                        <th>Deskripsi</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    ${filteredUploads.map(upload => {
                        const student = this.state.data.accounts.find(acc => acc.id === upload.studentID);
                        const classObj = this.state.data.classes.find(c => c.classID === student.classID);
                        
                        let statusBadge = '';
                        switch (upload.status) {
                            case 'pending':
                                statusBadge = '<span class="badge badge-pending">⏳ Menunggu</span>';
                                break;
                            case 'lengkap':
                                statusBadge = '<span class="badge badge-success">✅ Lengkap</span>';
                                break;
                            case 'terlambat':
                                statusBadge = '<span class="badge badge-warning">⚠️ Terlambat</span>';
                                break;
                            case 'rejected':
                                statusBadge = '<span class="badge badge-rejected">❌ Ditolak</span>';
                                break;
                        }
                        
                        let actions = '';
                        if (upload.status === 'pending') {
                            actions = `<button class="btn btn-sm btn-primary" onclick="app.showModal('reviewUpload', { studentID: '${upload.studentID}', date: '${today}' })">Review</button>`;
                        } else if (upload.status === 'rejected') {
                            actions = `<button class="btn btn-sm btn-secondary" onclick="app.showModal('studentNotes', { studentID: '${upload.studentID}' })">Lihat Detail</button>`;
                        } else {
                            actions = `<button class="btn btn-sm btn-secondary" onclick="app.showModal('studentNotes', { studentID: '${upload.studentID}' })">Lihat & Beri Catatan</button>`;
                        }
                        
                        return `
                            <tr>
                                <td>${student.name}</td>
                                <td>${classObj ? classObj.name : '-'}</td>
                                <td>${window.MBG_UTILS.formatTime(upload.timestamp)}</td>
                                <td>${statusBadge}</td>
                                <td>${upload.description || '-'}</td>
                                <td>${actions}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}

renderClassDetails() {
    const classObj = this.state.data.classes.find(c => c.classID === this.state.selectedClass);
    const students = this.state.data.accounts.filter(
        acc => acc.role === 'siswa' && acc.classID === this.state.selectedClass
    );
    
    // PERBAIKAN: Gunakan local date string
    const today = window.MBG_UTILS.getLocalDateString();
    const todayUploads = this.state.data.uploads[today] || {};
    
    return `
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Kelas: ${classObj.name}</h2>
                <div class="d-flex gap-2">
                    <button class="btn btn-secondary" onclick="app.state.selectedClass = null; app.render();">Kembali</button>
                    <button class="btn btn-primary" onclick="app.exportClassData('${classObj.classID}')">Export Data Kelas</button>
                </div>
            </div>
            
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>NIS</th>
                            <th>Nama Siswa</th>
                            <th>Status Upload</th>
                            <th>Deskripsi</th>
                            <th>Catatan</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${students.map(s => {
                            const upload = todayUploads[s.id];
                            let statusBadge = '<span class="badge badge-danger">Belum Upload</span>';
                            let description = '-';
                            let notes = '-';
                            let actions = '';
                            
                            if (upload) {
                                switch (upload.status) {
                                    case 'pending':
                                        statusBadge = '<span class="badge badge-pending">⏳ Menunggu</span>';
                                        break;
                                    case 'lengkap':
                                        statusBadge = '<span class="badge badge-success">✅ Lengkap</span>';
                                        break;
                                    case 'terlambat':
                                        statusBadge = '<span class="badge badge-warning">⚠️ Terlambat</span>';
                                        break;
                                    case 'rejected':
                                        statusBadge = '<span class="badge badge-rejected">❌ Ditolak</span>';
                                        break;
                                }
                                
                                description = upload.description || '-';
                                notes = upload.notes || (upload.rejectionReason ? `Ditolak: ${upload.rejectionReason}` : '-');
                                
                                if (upload.status === 'pending') {
                                    actions = `<button class="btn btn-sm btn-primary" onclick="app.showModal('reviewUpload', { studentID: '${s.id}', date: '${today}' })">Review</button>`;
                                } else {
                                    actions = `<button class="btn btn-sm btn-primary" onclick="app.showModal('studentNotes', { studentID: '${s.id}' })">Lihat & Beri Catatan</button>`;
                                }
                            }
                            
                            return `
                                <tr>
                                    <td>${s.nis}</td>
                                    <td>${s.name}</td>
                                    <td>${statusBadge}</td>
                                    <td>${description}</td>
                                    <td>${notes}</td>
                                    <td>${actions}</td>
                                </tr>
                            `;
                        }).join('')}
                        ${students.length === 0 ? `
                            <tr>
                                <td colspan="6" class="text-center">Belum ada siswa di kelas ini.</td>
                            </tr>
                        ` : ''}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// PERBAIKAN: Siswa Dashboard dengan kalender - fix timezone
renderSiswaDashboard() {
    const student = this.state.currentUser;
    const classObj = this.state.data.classes.find(c => c.classID === student.classID);
    const settings = this.state.data.settings;
    
    // PERBAIKAN: Gunakan local date string
    const today = window.MBG_UTILS.getLocalDateString();
    const todayUpload = this.state.data.uploads[today] ? this.state.data.uploads[today][student.id] : null;
    
    // DEBUG: Tampilkan data upload hari ini
    console.log('📊 DEBUG - Today Upload:', todayUpload);
    console.log('📊 DEBUG - MBG Data:', todayUpload?.mbg);
    
    // Hitung statistik bulan ini
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthStart = new Date(currentYear, currentMonth, 1);
    const monthEnd = new Date(currentYear, currentMonth + 1, 0);
    
    let approvedCount = 0;
    let pendingCount = 0;
    let rejectedCount = 0;
    let totalDays = 0;
    
    // Loop melalui hari dalam bulan - PERBAIKAN: Gunakan local date
    const currentDate = new Date(monthStart);
    while (currentDate <= monthEnd) {
        const dateStr = window.MBG_UTILS.getLocalDateString(currentDate);
        const upload = this.state.data.uploads[dateStr] ? this.state.data.uploads[dateStr][student.id] : null;
        
        if (upload) {
            if (upload.status === 'lengkap' || upload.status === 'terlambat') {
                approvedCount++;
            } else if (upload.status === 'pending') {
                pendingCount++;
            } else if (upload.status === 'rejected') {
                rejectedCount++;
            }
        }
        
        totalDays++;
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    const last7Days = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = window.MBG_UTILS.getLocalDateString(date);
        last7Days.push({
            date: dateStr,
            upload: this.state.data.uploads[dateStr] ? this.state.data.uploads[dateStr][student.id] : null
        });
    }
    
    // Tampilkan alert jika ada upload yang ditolak
    const rejectedUpload = last7Days.find(day => day.upload && day.upload.status === 'rejected');
    
    // ✅ PERBAIKAN: Hitung statistik MBG untuk riwayat 7 hari
    let totalMBG7Days = 0;
    let approvedMBG7Days = 0;
    last7Days.forEach(day => {
        if (day.upload?.mbg) {
            totalMBG7Days += day.upload.mbg.quantity || 0;
            if (day.upload.mbg.status === 'approved') {
                approvedMBG7Days += day.upload.mbg.approvedQuantity || day.upload.mbg.quantity || 0;
            }
        }
    });
    
    return `
        <div class="navbar">
            <div class="navbar-brand">MBG - Siswa</div>
            <div class="navbar-nav">
                <div class="navbar-user">
                    <div class="user-avatar">${student.name.charAt(0)}</div>
                    <span>${student.name}</span>
                </div>
                <button class="btn btn-sm btn-secondary" data-logout>Logout</button>
            </div>
        </div>
        
        <div class="container">
            ${rejectedUpload ? `
                <div class="alert alert-danger mb-3">
                    <strong>Upload Anda pada ${window.MBG_UTILS.formatDate(rejectedUpload.date)} ditolak!</strong><br>
                    Alasan: ${rejectedUpload.upload.rejectionReason}<br>
                    Silakan upload ulang dengan foto yang lebih baik.
                </div>
            ` : ''}
            
            <!-- Statistik Bulan Ini -->
            <div class="upload-summary">
                <div class="summary-card">
                    <div class="summary-value">${approvedCount}</div>
                    <div class="summary-label">Disetujui</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">${pendingCount}</div>
                    <div class="summary-label">Menunggu</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">${rejectedCount}</div>
                    <div class="summary-label">Ditolak</div>
                </div>
                <div class="summary-card">
                    <div class="summary-value">${Math.round((approvedCount / totalDays) * 100)}%</div>
                    <div class="summary-label">Rate Kehadiran</div>
                </div>
            </div>
            
            <!-- ✅ TAMBAH STATISTIK MBG 7 HARI -->
            <div class="mbg-summary-grid mb-3">
                <div class="mbg-summary-card">
                    <div class="mbg-summary-header">
                        <h5>🍱 MBG 7 Hari Terakhir</h5>
                    </div>
                    <div class="mbg-summary-content">
                        <div class="mbg-summary-item">
                            <span>Total Diajukan:</span>
                            <strong>${totalMBG7Days} ompreng</strong>
                        </div>
                        <div class="mbg-summary-item">
                            <span>Total Disetujui:</span>
                            <strong style="color: var(--secondary);">${approvedMBG7Days} ompreng</strong>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="card">
                <div class="card-header">
                    <h2 class="card-title">Dashboard Siswa</h2>
                    <div class="d-flex gap-2">
                        <!-- ✅ TAMBAH TOMBOL RANKING DI SINI -->
                        <button class="btn btn-primary" onclick="app.showRankingModal()">
                            🏆 Ranking Kelas
                        </button>
                        <button class="btn btn-primary" onclick="app.showModal('uploadMeal')" 
                            ${todayUpload && todayUpload.status !== 'rejected' ? 'disabled' : ''}>
                            ${todayUpload ? (
                                todayUpload.status === 'pending' ? '⏳ Menunggu Konfirmasi' :
                                todayUpload.status === 'rejected' ? '❌ Upload Ditolak - Upload Ulang' :
                                '✅ Sudah Upload Hari Ini'
                            ) : '📤 Upload Makanan'}
                        </button>
                    </div>
                </div>
                
                <div class="card-body">
                    ${this.renderCalendar()}
                    
                    <div class="stats-grid mt-3">
                        <div class="stat-card">
                            <div class="stat-value">${student.nis}</div>
                            <div class="stat-label">NIS</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${classObj ? classObj.name : '-'}</div>
                            <div class="stat-label">Kelas</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${
                                todayUpload ? (
                                    todayUpload.status === 'pending' ? '⏳' :
                                    todayUpload.status === 'rejected' ? '❌' :
                                    todayUpload.status === 'terlambat' ? '⚠️' : '✅'
                                ) : '❌'
                            }</div>
                            <div class="stat-label">Status Hari Ini</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value">${this.state.data.settings.uploadDeadline}</div>
                            <div class="stat-label">Batas Upload</div>
                        </div>
                    </div>
                    
                    ${todayUpload ? `
                        <div class="card mt-3">
                            <div class="card-header">
                                <h3 class="card-title">📋 Upload Hari Ini</h3>
                                <div class="d-flex gap-2 align-center">
                                    <span class="badge ${
                                        todayUpload.status === 'pending' ? 'badge-pending' :
                                        todayUpload.status === 'rejected' ? 'badge-rejected' :
                                        todayUpload.status === 'terlambat' ? 'badge-warning' : 'badge-success'
                                    }">
                                        ${
                                            todayUpload.status === 'pending' ? '⏳ Menunggu Konfirmasi' :
                                            todayUpload.status === 'rejected' ? '❌ Ditolak' :
                                            todayUpload.status === 'terlambat' ? '⚠️ Terlambat' : '✅ Lengkap'
                                        }
                                    </span>
                                    
                                    <!-- ✅ TAMBAH BADGE MBG JIKA ADA -->
                                    ${todayUpload.mbg && todayUpload.mbg.quantity > 0 ? `
                                        <span class="badge ${
                                            todayUpload.mbg.status === 'pending' ? 'badge-pending' :
                                            todayUpload.mbg.status === 'approved' ? 'badge-success' : 'badge-danger'
                                        }" style="margin-left: 0.5rem;">
                                            🍱 ${todayUpload.mbg.quantity} MBG
                                        </span>
                                    ` : ''}
                                </div>
                            </div>
                            <div class="card-body">
                                <!-- ✅ PERBAIKAN: TAMPILKAN DATA MBG JIKA ADA -->
                                ${todayUpload.mbg && todayUpload.mbg.quantity > 0 ? `
                                    <div class="mbg-display-card mb-3">
                                        <div class="mbg-display-header">
                                            <div class="mbg-display-title">🍱 Data Ompreng (MBG)</div>
                                            <span class="badge ${
                                                todayUpload.mbg.status === 'pending' ? 'badge-pending' :
                                                todayUpload.mbg.status === 'approved' ? 'badge-success' : 'badge-danger'
                                            }">
                                                ${
                                                    todayUpload.mbg.status === 'pending' ? '⏳ PENDING' :
                                                    todayUpload.mbg.status === 'approved' ? '✅ APPROVED' : '❌ REJECTED'
                                                }
                                            </span>
                                        </div>
                                        <div class="mbg-display-content">
                                            <div class="mbg-display-item">
                                                <span>Jumlah yang Anda input:</span>
                                                <strong style="font-size: 1.2rem;">${todayUpload.mbg.quantity} ompreng</strong>
                                            </div>
                                            
                                            ${todayUpload.mbg.approvedQuantity ? `
                                                <div class="mbg-display-item">
                                                    <span>Jumlah yang disetujui:</span>
                                                    <strong style="color: var(--secondary); font-size: 1.2rem;">
                                                        ${todayUpload.mbg.approvedQuantity} ompreng
                                                    </strong>
                                                </div>
                                            ` : ''}
                                            
                                            ${todayUpload.mbg.notes ? `
                                                <div class="mbg-display-item">
                                                    <span>Catatan:</span>
                                                    <span>${todayUpload.mbg.notes}</span>
                                                </div>
                                            ` : ''}
                                            
                                            ${todayUpload.mbg.rejectionReason ? `
                                                <div class="mbg-display-item">
                                                    <span>Alasan penolakan:</span>
                                                    <span style="color: var(--danger);">${todayUpload.mbg.rejectionReason}</span>
                                                </div>
                                            ` : ''}
                                            
                                            ${todayUpload.mbg.approvedBy ? `
                                                <div class="mbg-display-item">
                                                    <span>Disetujui oleh:</span>
                                                    <span>${todayUpload.mbg.approvedBy}</span>
                                                </div>
                                            ` : ''}
                                        </div>
                                    </div>
                                ` : `
                                    <div class="alert alert-warning mb-3">
                                        <strong>⚠️ Tidak ada data MBG</strong><br>
                                        Anda tidak mengirim jumlah ompreng pada upload ini
                                    </div>
                                `}
                                
                                <div class="d-flex gap-3">
                                    <div>
                                        ${window.MBG_UTILS.isImageDeleted(todayUpload) ? `
                                            <div class="alert alert-info">
                                                <p>🖼️ ${window.MBG_UTILS.getImageStatusText(todayUpload)}</p>
                                                <small>Gambar dihapus otomatis setelah 3 hari untuk menghemat storage</small>
                                            </div>
                                        ` : `
                                            <img src="${todayUpload.image}" class="upload-preview" style="max-width: 200px; border-radius: 8px;">
                                        `}
                                    </div>
                                    <div style="flex: 1;">
                                        <h5>Deskripsi Makanan</h5>
                                        <p>${todayUpload.description || 'Tidak ada deskripsi'}</p>
                                        
                                        <div class="upload-info-grid mt-3">
                                            <div class="info-item">
                                                <span class="info-label">📅 Waktu Upload:</span>
                                                <span class="info-value">${window.MBG_UTILS.formatTime(todayUpload.timestamp)}</span>
                                            </div>
                                            
                                            ${todayUpload.status === 'rejected' ? `
                                                <div class="info-item">
                                                    <span class="info-label">❌ Alasan Penolakan:</span>
                                                    <span class="info-value">${todayUpload.rejectionReason}</span>
                                                </div>
                                            ` : ''}
                                            
                                            ${todayUpload.notes ? `
                                                <div class="info-item">
                                                    <span class="info-label">📝 Catatan Guru:</span>
                                                    <span class="info-value">${todayUpload.notes}</span>
                                                </div>
                                            ` : ''}
                                            
                                            ${todayUpload.qualityRating ? `
                                                <div class="info-item">
                                                    <span class="info-label">⭐ Rating Kualitas:</span>
                                                    <span class="info-value">${'⭐'.repeat(todayUpload.qualityRating)}</span>
                                                </div>
                                            ` : ''}
                                            
                                            ${todayUpload.qualityNotes ? `
                                                <div class="info-item">
                                                    <span class="info-label">📋 Catatan Kualitas:</span>
                                                    <span class="info-value">${todayUpload.qualityNotes}</span>
                                                </div>
                                            ` : ''}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ` : `
                        <div class="card mt-3">
                            <div class="card-body text-center py-4">
                                <div style="font-size: 4rem; margin-bottom: 1rem;">📭</div>
                                <h4>Belum ada upload hari ini</h4>
                                <p class="text-secondary mb-3">Batas upload: <strong>${this.state.data.settings.uploadDeadline}</strong></p>
                                ${this.state.data.settings.approvalMode === 'manual' ? `
                                    <div class="alert alert-info mb-3">
                                        <small>Upload Anda akan ditinjau oleh guru sebelum disetujui.</small>
                                    </div>
                                ` : ''}
                                <button class="btn btn-primary btn-lg" onclick="app.showModal('uploadMeal')">
                                    📤 Upload Makanan & MBG
                                </button>
                            </div>
                        </div>
                    `}
                </div>
            </div>
            
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">📅 Riwayat 7 Hari Terakhir</h3>
                </div>
                <div class="table-responsive">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Tanggal</th>
                                <th>Status</th>
                                <th>MBG</th>
                                <th>Deskripsi</th>
                                <th>Catatan</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${last7Days.map(day => {
                                const upload = day.upload;
                                
                                if (!upload) {
                                    return `
                                        <tr>
                                            <td>${window.MBG_UTILS.formatDate(day.date)}</td>
                                            <td><span class="badge badge-danger">Tidak Upload</span></td>
                                            <td>-</td>
                                            <td>-</td>
                                            <td>-</td>
                                        </tr>
                                    `;
                                }
                                
                                // Status badge
                                let statusBadge = '';
                                switch (upload.status) {
                                    case 'pending':
                                        statusBadge = '<span class="badge badge-pending">⏳ Pending</span>';
                                        break;
                                    case 'lengkap':
                                        statusBadge = '<span class="badge badge-success">✅ Lengkap</span>';
                                        break;
                                    case 'terlambat':
                                        statusBadge = '<span class="badge badge-warning">⚠️ Terlambat</span>';
                                        break;
                                    case 'rejected':
                                        statusBadge = '<span class="badge badge-rejected">❌ Ditolak</span>';
                                        break;
                                }
                                
                                // MBG column
                                let mbgColumn = '-';
                                if (upload.mbg && upload.mbg.quantity > 0) {
                                    const mbgStatus = upload.mbg.status === 'approved' ? '✅' : 
                                                    upload.mbg.status === 'rejected' ? '❌' : '⏳';
                                    mbgColumn = `
                                        <div>
                                            <strong>${upload.mbg.quantity}</strong>
                                            <div style="font-size: 0.8rem; color: var(--text-secondary);">
                                                ${mbgStatus} ${upload.mbg.status}
                                            </div>
                                        </div>
                                    `;
                                }
                                
                                // Description column
                                let description = upload.description || '-';
                                if (window.MBG_UTILS.isImageDeleted(upload)) {
                                    description = '📷 ' + window.MBG_UTILS.getImageStatusText(upload);
                                }
                                
                                // Notes column
                                let notes = upload.notes || 
                                           (upload.rejectionReason ? `Ditolak: ${upload.rejectionReason}` : 
                                            upload.qualityNotes ? `Kualitas: ${upload.qualityNotes}` : '-');
                                
                                // Tambah catatan MBG jika ada
                                if (upload.mbg?.notes) {
                                    notes += (notes !== '-' ? '<br>' : '') + `MBG: ${upload.mbg.notes}`;
                                }
                                if (upload.mbg?.rejectionReason) {
                                    notes += (notes !== '-' ? '<br>' : '') + `MBG ditolak: ${upload.mbg.rejectionReason}`;
                                }
                                
                                return `
                                    <tr>
                                        <td>
                                            <div>${window.MBG_UTILS.formatDate(day.date)}</div>
                                            <small class="text-secondary">${window.MBG_UTILS.formatTime(upload.timestamp)}</small>
                                        </td>
                                        <td>${statusBadge}</td>
                                        <td>${mbgColumn}</td>
                                        <td>${description}</td>
                                        <td style="font-size: 0.9rem;">${notes}</td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>        
            <!-- ✅ TARUH DEVELOPER FOOTER DI SINI (DI AKHIR CONTAINER) -->
            <div class="developer-footer mt-3">
                <p>Developed with ❤️ by <strong>${settings.developer || 'Jhofan Margani'}</strong></p>
                <p>Version ${settings.version || '1.0.0'} • Last update: ${settings.lastUpdate || new Date().toLocaleDateString('id-ID')}</p>
            </div>
        </div>
    `;
}

// Event Handlers
handleAddClass() {
    const className = document.getElementById('className').value;
    
    if (className) {
        this.addClass(className);
        this.closeModal();
        this.render();
    }
}

handleAddUser() {
    const role = document.getElementById('userRole').value;
    const name = document.getElementById('userName').value;
    const username = document.getElementById('userUsername').value;
    const email = document.getElementById('userEmail').value;
    const password = document.getElementById('userPassword').value;
    const className = document.getElementById('userClassName').value;
    
    if (role === 'siswa' && !className) {
        alert('Nama kelas harus diisi untuk role siswa!');
        return;
    }
    
    const result = this.register({
        role, name, username, email, password, className
    });
    
    if (result.success) {
        alert(result.message);
        this.closeModal();
        this.render();
    } else {
        alert(result.message);
    }
}

async handleUploadMeal() {
    const fileInput = document.getElementById('mealImage');
    const description = document.getElementById('mealDescription').value;
    
    if (!fileInput.files.length) {
        alert('Pilih foto makanan terlebih dahulu!');
        return;
    }
    
    const file = fileInput.files[0];
    const uploadButton = document.getElementById('uploadButton');
    
    uploadButton.disabled = true;
    uploadButton.textContent = 'Mengupload...';
    
    try {
        const result = await this.uploadMeal(this.state.currentUser.id, file, description);
        alert(result.message);
        this.closeModal();
        this.render();
    } catch (error) {
        alert(error.message);
    } finally {
        uploadButton.disabled = false;
        uploadButton.textContent = 'Upload';
    }
}

handleSaveNotes(studentID, date) {
    const notes = document.getElementById('studentNotes').value;
    const result = this.updateStudentNotes(studentID, date, notes);
    
    alert(result.message);
    if (result.success) {
        this.closeModal();
        this.render();
    }
}

// Handle save settings dengan approval settings
handleSaveSettings() {
    const deadline = document.getElementById('uploadDeadline').value;
    const schoolName = document.getElementById('schoolName').value;
    const academicYear = document.getElementById('academicYear').value;
    const approvalMode = document.getElementById('approvalMode').value;
    const enablePhotoReview = document.getElementById('enablePhotoReview').checked;
    
    this.state.data.settings.uploadDeadline = deadline;
    this.state.data.settings.schoolName = schoolName;
    this.state.data.settings.currentAcademicYear = academicYear;
    
    // Update approval settings
    const approvalResult = this.updateApprovalSettings(approvalMode, enablePhotoReview);
    
    this.saveData();
    alert('Pengaturan berhasil disimpan! ' + approvalResult.message);
    this.closeModal();
    this.render();
}

selectClass(classID) {
    this.state.selectedClass = classID;
    this.render();
}

exportSchoolData() {
    const exportData = [];
    
    this.state.data.classes.forEach(c => {
        exportData.push({
            Type: 'Kelas',
            ID: c.classID,
            Nama: c.name,
            'Jumlah Siswa': c.studentCount,
            Tanggal: '',
            Status: '',
            Deskripsi: '',
            Catatan: ''
        });
    });
    
    this.state.data.accounts.filter(acc => acc.role === 'siswa').forEach(s => {
        const classObj = this.state.data.classes.find(c => c.classID === s.classID);
        
        exportData.push({
            Type: 'Siswa',
            ID: s.nis,
            Nama: s.name,
            'Jumlah Siswa': '',
            Tanggal: '',
            Status: '',
            Deskripsi: '',
            Catatan: ''
        });
        
        Object.keys(this.state.data.uploads).forEach(date => {
            const upload = this.state.data.uploads[date][s.id];
            if (upload) {
                exportData.push({
                    Type: 'Upload',
                    ID: s.nis,
                    Nama: s.name,
                    'Jumlah Siswa': classObj ? classObj.name : '',
                    Tanggal: window.MBG_UTILS.formatDate(date),
                    Status: upload.status,
                    Deskripsi: upload.description || '',
                    Catatan: upload.notes || upload.rejectionReason || ''
                });
            }
        });
    });
    
    this.exportCSV(exportData, `mbg_sekolah_${new Date().toISOString().split('T')[0]}.csv`);
}

exportClassData(classID = null) {
    const targetClassID = classID || this.state.selectedClass;
    if (!targetClassID) return;
    
    const classObj = this.state.data.classes.find(c => c.classID === targetClassID);
    const students = this.state.data.accounts.filter(
        acc => acc.role === 'siswa' && acc.classID === targetClassID
    );
    
    const exportData = [];
    
    students.forEach(s => {
        exportData.push({
            NIS: s.nis,
            Nama: s.name,
            Kelas: classObj.name,
            Tanggal: '',
            Status: '',
            Deskripsi: '',
            Catatan: ''
        });
        
        Object.keys(this.state.data.uploads).forEach(date => {
            const upload = this.state.data.uploads[date][s.id];
            if (upload) {
                exportData.push({
                    NIS: s.nis,
                    Nama: s.name,
                    Kelas: classObj.name,
                    Tanggal: window.MBG_UTILS.formatDate(date),
                    Status: upload.status,
                    Deskripsi: upload.description || '',
                    Catatan: upload.notes || upload.rejectionReason || ''
                });
            }
        });
    });
    
    this.exportCSV(exportData, `mbg_${classObj.name}_${new Date().toISOString().split('T')[0]}.csv`);
}
setupModalEventListeners() {
    console.log('🔧 Setting up modal event listeners...');
    
    // 1. Role selection untuk form tambah user
    const userRoleSelect = document.getElementById('userRole');
    if (userRoleSelect) {
        userRoleSelect.addEventListener('change', (e) => {
            const classGroup = document.getElementById('classSelectionGroup');
            if (classGroup) {
                classGroup.style.display = e.target.value === 'siswa' ? 'block' : 'none';
                console.log('👤 Role changed to:', e.target.value);
            }
        });
    }

    // 2. MBG input change listener
    const mbgInput = document.getElementById('mbgQuantity');
    if (mbgInput) {
        mbgInput.addEventListener('input', (e) => {
            console.log('🔢 MBG input changed:', e.target.value);
            this.updateMBGSummary();
        });
        
        // Trigger initial update
        setTimeout(() => this.updateMBGSummary(), 50);
    }

    // 3. Broadcast target selection handlers
    const targetRadios = document.querySelectorAll('input[name="targetType"]');
    if (targetRadios.length > 0) {
        targetRadios.forEach(radio => {
            radio.addEventListener('change', (e) => {
                const targetClass = document.getElementById('targetClass');
                const roleSelection = document.querySelector('.role-selection');
                
                if (targetClass) {
                    targetClass.style.display = e.target.value === 'specific_class' ? 'block' : 'none';
                }
                if (roleSelection) {
                    roleSelection.style.display = e.target.value === 'role_based' ? 'block' : 'none';
                }
                
                console.log('🎯 Broadcast target changed to:', e.target.value);
            });
        });
    }

    // 4. Upload area click handler
    const uploadArea = document.getElementById('uploadArea');
    if (uploadArea) {
        uploadArea.addEventListener('click', () => {
            const mealImage = document.getElementById('mealImage');
            if (mealImage) {
                mealImage.click();
                console.log('📷 Upload area clicked');
            }
        });
    }

    // 5. Image preview handler
    const mealImage = document.getElementById('mealImage');
    if (mealImage) {
        mealImage.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                console.log('🖼️ File selected:', file.name);
                const reader = new FileReader();
                reader.onload = function(e) {
                    const preview = document.getElementById('imagePreview');
                    if (preview) {
                        preview.src = e.target.result;
                        preview.classList.remove('hidden');
                        console.log('🖼️ Image preview updated');
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // 6. Rating stars handler
    const qualityRating = document.getElementById('qualityRating');
    if (qualityRating) {
        const stars = qualityRating.querySelectorAll('.rating-star');
        stars.forEach((star, index) => {
            star.addEventListener('click', () => {
                // Reset semua stars
                stars.forEach(s => s.classList.remove('active'));
                // Aktifkan stars sampai yang diklik
                for (let i = 0; i <= index; i++) {
                    stars[i].classList.add('active');
                }
                console.log('⭐ Rating set to:', index + 1);
            });
        });
    }

    // 7. MBG increment/decrement handlers dengan event delegation
    document.addEventListener('click', (e) => {
        // Cek jika klik berasal dari tombol increment/decrement MBG
        if (e.target.closest('[onclick*="incrementMBG"]')) {
            e.preventDefault();
            this.incrementMBG();
        } else if (e.target.closest('[onclick*="decrementMBG"]')) {
            e.preventDefault();
            this.decrementMBG();
        } else if (e.target.closest('[onclick*="incrementMBGEdit"]')) {
            e.preventDefault();
            this.incrementMBGEdit();
        } else if (e.target.closest('[onclick*="decrementMBGEdit"]')) {
            e.preventDefault();
            this.decrementMBGEdit();
        }
    });

    // 8. Setup upload modal listeners setelah modal dirender
    this.setupUploadModalListeners();
    
    console.log('✅ Modal event listeners setup complete');
}

// ✅ METHOD BARU: Setup listeners untuk upload modal
setupUploadModalListeners() {
    console.log('🔧 Setting up upload modal listeners...');
    
    // Upload area click
    const uploadArea = document.getElementById('uploadArea');
    if (uploadArea) {
        uploadArea.addEventListener('click', () => {
            const mealImage = document.getElementById('mealImage');
            if (mealImage) {
                mealImage.click();
                console.log('📷 Image picker triggered from upload area');
            }
        });
    }
    
    // Image preview
    const mealImage = document.getElementById('mealImage');
    if (mealImage) {
        mealImage.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                console.log('🖼️ File selected:', file.name, 'Size:', file.size, 'Type:', file.type);
                const reader = new FileReader();
                reader.onload = function(e) {
                    const preview = document.getElementById('imagePreview');
                    if (preview) {
                        preview.src = e.target.result;
                        preview.classList.remove('hidden');
                        console.log('🖼️ Preview updated');
                    }
                };
                reader.onerror = function(error) {
                    console.error('❌ Error reading file:', error);
                };
                reader.readAsDataURL(file);
            }
        });
    }
    
    // MBG input change
    const mbgInput = document.getElementById('mbgQuantity');
    if (mbgInput) {
        mbgInput.addEventListener('input', (e) => {
            console.log('🔢 MBG input changed:', e.target.value);
            this.updateMBGSummary();
        });
        
        // Juga trigger pada load
        setTimeout(() => {
            this.updateMBGSummary();
            console.log('🔢 Initial MBG summary updated');
        }, 100);
    }
    
    // MBG edit input change
    const mbgEditInput = document.getElementById('mbgEditQuantity');
    if (mbgEditInput) {
        mbgEditInput.addEventListener('input', (e) => {
            console.log('✏️ MBG edit changed:', e.target.value);
        });
    }
    
    console.log('✅ Upload modal listeners setup complete');
}

// ✅ METHOD UNTUK MBG COUNTER
incrementMBG() {
    const input = document.getElementById('mbgQuantity');
    if (input) {
        const current = parseInt(input.value) || 1;
        if (current < 50) {
            input.value = current + 1;
            console.log('➕ MBG incremented to:', input.value);
            this.updateMBGSummary();
        }
    } else {
        console.warn('⚠️ mbgQuantity input not found for increment');
    }
}

decrementMBG() {
    const input = document.getElementById('mbgQuantity');
    if (input) {
        const current = parseInt(input.value) || 1;
        if (current > 1) {
            input.value = current - 1;
            console.log('➖ MBG decremented to:', input.value);
            this.updateMBGSummary();
        }
    } else {
        console.warn('⚠️ mbgQuantity input not found for decrement');
    }
}

incrementMBGEdit() {
    const input = document.getElementById('mbgEditQuantity');
    if (input) {
        const current = parseInt(input.value) || 0;
        if (current < 50) {
            input.value = current + 1;
            console.log('➕ MBG edit incremented to:', input.value);
        }
    } else {
        console.warn('⚠️ mbgEditQuantity input not found for increment');
    }
}

decrementMBGEdit() {
    const input = document.getElementById('mbgEditQuantity');
    if (input) {
        const current = parseInt(input.value) || 1;
        if (current > 0) {
            input.value = current - 1;
            console.log('➖ MBG edit decremented to:', input.value);
        }
    } else {
        console.warn('⚠️ mbgEditQuantity input not found for decrement');
    }
}

updateMBGSummary() {
    const input = document.getElementById('mbgQuantity');
    const summary = document.getElementById('mbgSummaryQuantity');
    
    if (input && summary) {
        const value = parseInt(input.value) || 1;
        summary.textContent = value + ' ompreng';
        console.log('📋 MBG summary updated:', value, 'ompreng');
    } else {
        console.warn('⚠️ MBG input or summary element not found');
    }
}

// ✅ METHOD UPLOAD MEAL YANG SUDAH DIPERBAIKI
uploadMeal(studentID, file, description, mbgQuantity = null) {
    return new Promise(async (resolve, reject) => {
        try {
            console.log('=== 🚀 UPLOAD MEAL START ===');
            console.log('📤 Student ID:', studentID);
            console.log('🍱 MBG Quantity Param:', mbgQuantity);
            console.log('📝 Description:', description);
            
            // 1. Compress image
            const compressedImage = await window.MBG_UTILS.compressImage(file);
            console.log('✅ Image compressed, size:', compressedImage.length);
            
            // 2. Get today's date
            const today = window.MBG_UTILS.getLocalDateString();
            console.log('📅 Today:', today);
            
            // 3. Initialize uploads structure if not exists
            if (!this.state.data.uploads) {
                this.state.data.uploads = {};
                console.log('📁 Created uploads structure');
            }
            
            if (!this.state.data.uploads[today]) {
                this.state.data.uploads[today] = {};
                console.log('📁 Created today entry');
            }
            
            // 4. Check for existing upload
            const existingUpload = this.state.data.uploads[today][studentID];
            
            if (existingUpload && existingUpload.status !== 'rejected') {
                console.log('⚠️ Upload already exists');
                return reject({ 
                    success: false, 
                    message: 'Anda sudah mengupload makanan hari ini' 
                });
            }
            
            if (existingUpload && existingUpload.status === 'rejected') {
                console.log('♻️ Deleting rejected upload');
                delete this.state.data.uploads[today][studentID];
            }
            
            // 5. Calculate deadline
            const now = new Date();
            const deadline = new Date();
            const [hours, minutes] = this.state.data.settings.uploadDeadline.split(':');
            deadline.setHours(parseInt(hours), parseInt(minutes), 0, 0);
            
            const isLate = now > deadline;
            console.log('⏰ Deadline check - Now:', now.toLocaleTimeString(), 'Deadline:', deadline.toLocaleTimeString(), 'Is late?', isLate);
            
            // 6. Determine status and approval - FIX: INI YANG PERLU DIPERBAIKI
            let status, needsApproval;
            
            // Pastikan settings approvalMode ada
            const approvalMode = this.state.data.settings?.approvalMode || "manual";
            console.log('⚙️ Approval mode:', approvalMode);
            
            if (approvalMode === "manual") {
                status = 'pending';
                needsApproval = true;
            } else {
                status = isLate ? 'terlambat' : 'lengkap';
                needsApproval = false;
            }
            
            console.log('📊 Status:', status, 'Needs Approval:', needsApproval);
            
            // 7. Get timestamp
            const localDateTime = window.MBG_UTILS.getLocalDateTimeString(now);
            console.log('🕒 Timestamp:', localDateTime);
            
            // 8. Parse MBG quantity
            const parsedMBGQuantity = parseInt(mbgQuantity) || 0;
            console.log('🔢 Parsed MBG Quantity:', parsedMBGQuantity);
            
            // 9. Build MBG data
            const mbgData = {
                id: 'MBG_' + Date.now().toString(36),
                quantity: parsedMBGQuantity,
                status: 'pending',
                studentQuantity: parsedMBGQuantity,
                approvedQuantity: null,
                approvedBy: null,
                approvedAt: null,
                rejectedBy: null,
                rejectedAt: null,
                rejectionReason: null,
                notes: null,
                submittedAt: localDateTime
            };
            
            console.log('🍱 MBG Data:', mbgData);
            
            // 10. Build full upload data
            const uploadData = {
                id: window.MBG_UTILS.genID(),
                studentID: studentID,
                image: compressedImage,
                description: description || '',
                timestamp: localDateTime,
                status: status,
                notes: null,
                needsApproval: needsApproval, // ✅ VARIABEL INI SUDAH DIDEKLARASI
                approved: approvalMode === "auto",
                approvedBy: null,
                approvedAt: null,
                rejectedBy: null,
                rejectedAt: null,
                rejectionReason: null,
                qualityRating: null,
                qualityNotes: null,
                mbg: mbgData
            };
            
            console.log('📝 Full Upload Data:', {
                ...uploadData,
                image: '[BASE64_DATA]' // Jangan log base64 lengkap
            });
            
            // 11. Save data
            this.state.data.uploads[today][studentID] = uploadData;
            console.log('💾 Saved to state');
            
            // 12. Save to localStorage
            this.saveData();
            console.log('💾 Saved to localStorage');
            
            // 13. Verify saved data
            const savedData = JSON.parse(localStorage.getItem('mbg_data'));
            const savedUpload = savedData?.uploads?.[today]?.[studentID];
            console.log('✅ Verified saved MBG:', savedUpload?.mbg);
            
            // 14. Log activity
            if (parsedMBGQuantity > 0) {
                this.logActivity('mbg_submitted', 
                    `${this.state.currentUser.name} mengirim ${parsedMBGQuantity} MBG (Status: ${status})`
                );
            } else {
                this.logActivity('meal_uploaded', 
                    `${this.state.currentUser.name} mengupload foto makanan (Status: ${status})`
                );
            }
            
            // 15. Return success
            const successMessage = status === 'pending' 
                ? `Upload berhasil! ${parsedMBGQuantity > 0 ? `(${parsedMBGQuantity} MBG) ` : ''}Menunggu konfirmasi guru.`
                : `Upload berhasil!${parsedMBGQuantity > 0 ? ` (${parsedMBGQuantity} MBG)` : ''}`;
            
            console.log('✅ Upload complete:', successMessage);
            console.log('=== 🏁 UPLOAD MEAL END ===');
            
            resolve({ 
                success: true, 
                message: successMessage,
                status: status,
                needsApproval: needsApproval,
                mbgQuantity: parsedMBGQuantity
            });
            
        } catch (error) {
            console.error('❌ Upload error:', error);
            console.error('❌ Error stack:', error.stack);
            reject({ 
                success: false, 
                message: 'Gagal mengupload: ' + error.message 
            });
        }
    });
}

// ✅ METHOD HANDLE UPLOAD MEAL
handleUploadMeal() {
    console.log('🔍 === HANDLE UPLOAD MEAL START ===');
    
    try {
        const fileInput = document.getElementById('mealImage');
        const descriptionInput = document.getElementById('mealDescription');
        const mbgInput = document.getElementById('mbgQuantity');
        
        // Debug semua input
        console.log('📁 File input exists?', !!fileInput);
        console.log('📁 File selected?', fileInput?.files?.length);
        console.log('📝 Description input:', descriptionInput?.value);
        console.log('🍱 MBG input element:', mbgInput);
        console.log('🍱 MBG input value:', mbgInput?.value);
        
        // Validasi file
        if (!fileInput || !fileInput.files.length) {
            alert('Pilih foto makanan terlebih dahulu!');
            return;
        }
        
        // Validasi MBG input
        if (!mbgInput) {
            alert('Input MBG tidak ditemukan! Refresh halaman dan coba lagi.');
            return;
        }
        
        const mbgQuantity = parseInt(mbgInput.value);
        console.log('🔢 Parsed MBG Quantity:', mbgQuantity);
        
        if (isNaN(mbgQuantity) || mbgQuantity < 1) {
            alert('Masukkan jumlah ompreng yang valid (minimal 1)!');
            return;
        }
        
        const file = fileInput.files[0];
        const description = descriptionInput?.value || '';
        
        console.log('📄 File info:', {
            name: file.name,
            size: file.size,
            type: file.type
        });
        
        const uploadButton = document.getElementById('uploadButton');
        if (!uploadButton) {
            alert('Tombol upload tidak ditemukan!');
            return;
        }
        
        // Disable button
        uploadButton.disabled = true;
        uploadButton.textContent = 'Mengupload...';
        
        console.log('🚀 Starting upload process...');
        
        // Panggil uploadMeal
        this.uploadMeal(
            this.state.currentUser.id, 
            file, 
            description, 
            mbgQuantity
        )
        .then(result => {
            console.log('✅ Upload result:', result);
            alert(result.message);
            this.closeModal();
            this.render();
        })
        .catch(error => {
            console.error('❌ Upload error:', error);
            alert(error.message || 'Gagal mengupload! Silakan coba lagi.');
        })
        .finally(() => {
            uploadButton.disabled = false;
            uploadButton.textContent = '📤 Upload & Kirim Data';
            console.log('🔍 === HANDLE UPLOAD MEAL END ===');
        });
        
    } catch (error) {
        console.error('❌ Handle upload error:', error);
        alert('Terjadi kesalahan: ' + error.message);
        
        // Reset button state
        const uploadButton = document.getElementById('uploadButton');
        if (uploadButton) {
            uploadButton.disabled = false;
            uploadButton.textContent = '📤 Upload & Kirim Data';
        }
    }
}

// ✅ METHOD SAVE DATA YANG DIPERBAIKI
saveData() {
    try {
        console.log('💾 === SAVE DATA START ===');
        
        // Pastikan data ada
        if (!this.state.data) {
            console.error('❌ No data to save!');
            return;
        }
        
        // Pastikan uploads structure ada
        if (!this.state.data.uploads) {
            this.state.data.uploads = {};
            console.log('📁 Created uploads structure');
        }
        
        const today = window.MBG_UTILS.getLocalDateString();
        console.log('📅 Saving data for:', today);
        
        // Debug: Show what's being saved
        if (this.state.data.uploads[today]) {
            const uploadCount = Object.keys(this.state.data.uploads[today]).length;
            console.log(`📊 ${uploadCount} upload(s) for today`);
            
            Object.entries(this.state.data.uploads[today]).forEach(([studentID, upload]) => {
                console.log(`👨‍🎓 Student ${studentID}:`, {
                    hasMBG: !!upload.mbg,
                    mbgQuantity: upload.mbg?.quantity,
                    mbgStatus: upload.mbg?.status,
                    uploadStatus: upload.status,
                    needsApproval: upload.needsApproval
                });
            });
        } else {
            console.log('📭 No uploads for today');
        }
        
        // Save to localStorage
        localStorage.setItem('mbg_data', JSON.stringify(this.state.data));
        console.log('✅ Data saved to localStorage');
        
        // Verify save
        const savedData = JSON.parse(localStorage.getItem('mbg_data'));
        console.log('✅ Verification - Has data?', !!savedData);
        console.log('✅ Verification - Today uploads?', savedData?.uploads?.[today]);
        
        if (savedData?.uploads?.[today]) {
            console.log('✅ Verification - Uploads count:', Object.keys(savedData.uploads[today]).length);
        }
        
        console.log('💾 === SAVE DATA END ===');
        
    } catch (error) {
        console.error('❌ Save data error:', error);
    }
}

// ✅ METHOD INIT UNTUK SETUP EVENT LISTENERS AWAL
init() {
    const savedUser = localStorage.getItem('mbg_currentUser');
    if (!savedUser) {
        window.location.href = 'index.html';
        return;
    }
    
    this.loadData();
    this.state.currentUser = JSON.parse(savedUser);
    
    // Setup event listeners untuk klik umum
    this.setupGlobalEventListeners();
    
    this.render();
    
    // Setup modal event listeners setelah render
    setTimeout(() => {
        this.setupModalEventListeners();
    }, 100);
    
    // ✅ CHECK BROADCAST SETELAH LOGIN
    this.checkBroadcastOnLogin();
    
    console.log('🚀 MBG App initialized for user:', this.state.currentUser.name);
}

// ✅ METHOD BARU: Global event listeners
setupGlobalEventListeners() {
    document.addEventListener('click', (e) => {
        // Logout handler
        if (e.target.matches('[data-logout]')) {
            e.preventDefault();
            this.logout();
        }
        
        // Modal close handlers
        if (e.target.matches('.modal-close, .modal-overlay')) {
            this.closeModal();
        }
        
        // Tab click handlers
        if (e.target.matches('.tab[onclick*="setActiveTab"]')) {
            const match = e.target.getAttribute('onclick').match(/'([^']+)'/);
            if (match) {
                const tabName = match[1];
                this.setActiveTab(tabName);
            }
        }
    });
}

// ✅ KURUNG TUTUP CLASS MBGApp DAN INITIALIZATION
} // ✅ KURUNG TUTUP CLASS MBGApp

let app;
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 DOM Content Loaded, initializing MBG App...');
    app = new MBGApp();
});

// ✅ DEBUG FUNCTIONS
window.MBG_DEBUG = {
    checkUploadData: function() {
        const today = window.MBG_UTILS.getLocalDateString();
        const data = JSON.parse(localStorage.getItem('mbg_data') || '{}');
        
        console.log('=== 🔍 DEBUG UPLOAD DATA ===');
        console.log('Today:', today);
        console.log('Uploads today:', data.uploads?.[today]);
        
        if (data.uploads?.[today]) {
            Object.entries(data.uploads[today]).forEach(([studentID, upload]) => {
                console.log(`Student ${studentID}:`, {
                    id: upload.id,
                    status: upload.status,
                    needsApproval: upload.needsApproval,
                    mbg: upload.mbg,
                    timestamp: upload.timestamp
                });
            });
        }
        console.log('=== 🔍 END DEBUG ===');
    },
    
    clearTodayUploads: function() {
        if (confirm('Clear semua upload hari ini?')) {
            const today = window.MBG_UTILS.getLocalDateString();
            const data = JSON.parse(localStorage.getItem('mbg_data') || '{}');
            
            if (data.uploads && data.uploads[today]) {
                delete data.uploads[today];
                localStorage.setItem('mbg_data', JSON.stringify(data));
                console.log('✅ Cleared today uploads');
                location.reload();
            }
        }
    }
};