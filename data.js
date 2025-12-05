// MBG Utils - Helper Functions
window.MBG_UTILS = {
    // Generate unique ID
    genID: function() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },
    
    // Generate NIS (Nomor Induk Siswa)
    genNIS: function() {
        const year = new Date().getFullYear();
        const random = Math.floor(1000 + Math.random() * 9000);
        return `${year}${random}`;
    },
    
    // Generate class ID
    genClassID: function() {
        return 'KLS_' + Date.now().toString(36);
    },
    
    // Get current time in ISO format
    nowISO: function() {
        return new Date().toISOString();
    },
    
    // Get local date string (fix timezone bug)
    getLocalDateString: function(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    },
    
    // Get local time string
    getLocalTimeString: function(date = new Date()) {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    },
    
    // Get local datetime string yang konsisten
    getLocalDateTimeString: function(date = new Date()) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    },

    // Function formatTime untuk handle berbagai format
    formatTime: function(dateTimeString) {
        // Jika sudah format jam:menit
        if (typeof dateTimeString === 'string' && dateTimeString.match(/^\d{2}:\d{2}$/)) {
            return dateTimeString;
        }
        
        // Jika format datetime lengkap (YYYY-MM-DD HH:MM:SS)
        if (typeof dateTimeString === 'string' && dateTimeString.match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)) {
            const [datePart, timePart] = dateTimeString.split(' ');
            const [hours, minutes, seconds] = timePart.split(':');
            return `${hours}:${minutes}`;
        }
        
        // Jika ISO string atau Date object
        try {
            const date = new Date(dateTimeString);
            if (isNaN(date.getTime())) {
                return '00:00';
            }
            
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            return `${hours}:${minutes}`;
        } catch (error) {
            return '00:00';
        }
    },

    // Simple password hashing (for prototype only)
    hashPassword: function(password) {
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString();
    },
    
    // Format date to Indonesian format
    formatDate: function(dateString) {
        // Handle case when dateString is already a Date object
        if (dateString instanceof Date) {
            const options = { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            };
            return dateString.toLocaleDateString('id-ID', options);
        }
        
        // Handle date-only strings (format: YYYY-MM-DD)
        if (typeof dateString === 'string' && dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
            const [year, month, day] = dateString.split('-').map(Number);
            const date = new Date(year, month - 1, day);
            const options = { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            };
            return date.toLocaleDateString('id-ID', options);
        }
        
        // Handle full datetime strings (format: YYYY-MM-DD HH:MM:SS)
        if (typeof dateString === 'string' && dateString.match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)) {
            const [datePart, timePart] = dateString.split(' ');
            const [year, month, day] = datePart.split('-').map(Number);
            const date = new Date(year, month - 1, day);
            const options = { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            };
            return date.toLocaleDateString('id-ID', options);
        }
        
        // Handle full ISO strings with time
        try {
            const date = new Date(dateString);
            if (isNaN(date.getTime())) {
                return 'Tanggal tidak valid';
            }
            const options = { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            };
            return date.toLocaleDateString('id-ID', options);
        } catch (error) {
            return 'Tanggal tidak valid';
        }
    },
    
    // Format time with timezone
    formatTimeWithTimezone: function(dateString) {
        const time = this.formatTime(dateString);
        return `${time} WIB`;
    },
    
    // Check if upload is late based on deadline
    isLateUpload: function(uploadTime, deadlineTime) {
        const uploadDate = new Date(uploadTime);
        const deadline = new Date();
        const [hours, minutes] = deadlineTime.split(':');
        deadline.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        
        return uploadDate > deadline;
    },
    
    // Calculate time to deadline
    calculateTimeToDeadline: function(deadlineTime) {
        const now = new Date();
        const deadline = new Date();
        const [hours, minutes] = deadlineTime.split(':');
        deadline.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        
        if (now > deadline) {
            return 'Batas waktu telah lewat';
        }
        
        const diff = deadline - now;
        const hoursLeft = Math.floor(diff / (1000 * 60 * 60));
        const minutesLeft = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        
        if (hoursLeft > 0) {
            return `${hoursLeft} jam ${minutesLeft} menit lagi`;
        } else {
            return `${minutesLeft} menit lagi`;
        }
    },
    
    // Compress image (simplified for prototype)
    compressImage: function(file, maxWidth = 1200, maxSizeKB = 300) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = function(e) {
                const img = new Image();
                img.onload = function() {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;
                    
                    // Calculate new dimensions
                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }
                    
                    canvas.width = width;
                    canvas.height = height;
                    
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    
                    // Get base64 data
                    let quality = 0.9;
                    let dataUrl = canvas.toDataURL('image/jpeg', quality);
                    
                    // Check file size and reduce quality if needed
                    while (dataUrl.length > maxSizeKB * 1024 && quality > 0.1) {
                        quality -= 0.1;
                        dataUrl = canvas.toDataURL('image/jpeg', quality);
                    }
                    
                    resolve(dataUrl);
                };
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },
    
    // Find or create class
    findOrCreateClass: function(className, classes) {
        const existingClass = classes.find(c => 
            c.name.toLowerCase() === className.toLowerCase()
        );
        
        if (existingClass) {
            return existingClass;
        }
        
        const newClass = {
            classID: this.genClassID(),
            name: className,
            studentCount: 0
        };
        
        classes.push(newClass);
        return newClass;
    },

    // Auto-delete foto setelah 3 hari
    autoCleanupOldImages: function(data) {
        const today = new Date();
        const threeDaysAgo = new Date(today);
        threeDaysAgo.setDate(today.getDate() - 3);
        
        let deletedCount = 0;
        
        // Loop melalui semua data upload
        Object.keys(data.uploads).forEach(date => {
            const uploadDate = new Date(date + 'T00:00:00');
            
            // Jika data lebih dari 3 hari
            if (uploadDate < threeDaysAgo) {
                Object.keys(data.uploads[date]).forEach(studentID => {
                    const upload = data.uploads[date][studentID];
                    
                    // Hapus hanya gambar nya, data lainnya tetap
                    if (upload.image && !upload.imageDeleted) {
                        upload.image = null; // Hapus base64 image
                        upload.imageDeleted = true; // Flag bahwa gambar dihapus
                        upload.imageDeletedDate = this.getLocalDateTimeString();
                        deletedCount++;
                    }
                });
            }
        });
        
        if (deletedCount > 0) {
            console.log(`🧹 Auto-delete: ${deletedCount} gambar lama dihapus`);
        }
        
        return data;
    },
    
    // Cek apakah gambar sudah dihapus
    isImageDeleted: function(upload) {
        return upload.image === null || upload.imageDeleted === true;
    },
    
    // Get status text untuk gambar yang dihapus
    getImageStatusText: function(upload) {
        if (this.isImageDeleted(upload)) {
            return 'Gambar telah dihapus otomatis';
        }
        return 'Gambar tersedia';
    },

    // Simple Ranking System
    calculateClassRanking: function(data) {
        const classes = data.classes;
        const students = data.accounts.filter(acc => acc.role === 'siswa');
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        
        // Hitung hari sekolah dalam bulan ini (exclude weekend)
        const monthStart = new Date(currentYear, currentMonth, 1);
        const monthEnd = new Date(currentYear, currentMonth + 1, 0);
        let schoolDays = 0;
        
        for (let day = new Date(monthStart); day <= monthEnd; day.setDate(day.getDate() + 1)) {
            // Exclude weekend (0 = Minggu, 6 = Sabtu)
            if (day.getDay() !== 0 && day.getDay() !== 6) {
                schoolDays++;
            }
        }
        
        const classRankings = classes.map(classObj => {
            const classStudents = students.filter(s => s.classID === classObj.classID);
            
            if (classStudents.length === 0) return { ...classObj, performance: 0, rank: 0 };
            
            let totalUploads = 0;
            let completedUploads = 0;
            
            // Hitung upload per siswa
            classStudents.forEach(student => {
                for (let day = new Date(monthStart); day <= monthEnd; day.setDate(day.getDate() + 1)) {
                    if (day.getDay() === 0 || day.getDay() === 6) continue; // Skip weekend
                    
                    const dateStr = this.getLocalDateString(day);
                    const upload = data.uploads[dateStr] ? data.uploads[dateStr][student.id] : null;
                    
                    if (upload) {
                        totalUploads++;
                        if (upload.status === 'lengkap' || upload.status === 'terlambat') {
                            completedUploads++;
                        }
                    }
                }
            });
            
            // Hitung performa
            const performance = totalUploads > 0 ? Math.round((completedUploads / totalUploads) * 100) : 0;
            
            return {
                ...classObj,
                performance: performance,
                totalStudents: classStudents.length,
                completedUploads: completedUploads,
                totalUploads: totalUploads
            };
        });
        
        // Urutkan dari performa tertinggi ke terendah
        return classRankings.sort((a, b) => b.performance - a.performance);
    },
    
    // Get ranking category
    getRankingCategory: function(performance) {
        if (performance >= 80) return { label: '🟢 KELAS RAJIN', color: '#10B981' };
        if (performance >= 60) return { label: '🟡 KELAS CUKUP', color: '#F59E0B' };
        return { label: '🔴 PERLU PERBAIKAN', color: '#EF4444' };
    },

    // Generate MBG history entry
    genMbgHistoryEntry: function(action, oldValue, newValue, actor, notes = "") {
        return {
            id: this.genID(),
            action: action,           // 'student_input', 'teacher_correction', 'approval', 'rejection'
            oldValue: oldValue,
            newValue: newValue,
            actor: actor,
            notes: notes,
            timestamp: this.getLocalDateTimeString()
        };
    },
    
    // Calculate daily MBG totals
    calculateDailyMbgTotals: function(date, data) {
        const dateStr = this.getLocalDateString(new Date(date));
        const uploads = data.uploads[dateStr] || {};
        const classes = data.classes;
        
        let totalApproved = 0;
        let totalPending = 0;
        let totalRejected = 0;
        const byClass = {};
        
        // Initialize class objects
        classes.forEach(c => {
            byClass[c.classID] = {
                approved: 0,
                pending: 0,
                rejected: 0,
                students: []
            };
        });
        
        // Process each upload
        Object.values(uploads).forEach(upload => {
            const student = data.accounts.find(a => a.id === upload.studentID);
            if (!student || !student.classID) return;
            
            const classID = student.classID;
            
            // Skip if no MBG data
            if (!upload.mbgStatus) return;
            
            switch (upload.mbgStatus) {
                case 'approved':
                    totalApproved += upload.mbgApprovedCount || 0;
                    byClass[classID].approved += upload.mbgApprovedCount || 0;
                    if (!byClass[classID].students.includes(student.id)) {
                        byClass[classID].students.push(student.id);
                    }
                    break;
                case 'pending':
                    totalPending += upload.mbgCount || 0;
                    byClass[classID].pending += upload.mbgCount || 0;
                    if (!byClass[classID].students.includes(student.id)) {
                        byClass[classID].students.push(student.id);
                    }
                    break;
                case 'rejected':
                    totalRejected += upload.mbgCount || 0;
                    byClass[classID].rejected += upload.mbgCount || 0;
                    if (!byClass[classID].students.includes(student.id)) {
                        byClass[classID].students.push(student.id);
                    }
                    break;
            }
        });
        
        return {
            totalApproved,
            totalPending,
            totalRejected,
            byClass
        };
    },
    
    // Update MBG daily stats
    updateMbgDailyStats: function(date, data) {
        const dateStr = this.getLocalDateString(new Date(date));
        const stats = this.calculateDailyMbgTotals(date, data);
        
        if (!data.mbgDailyStats) {
            data.mbgDailyStats = {};
        }
        
        data.mbgDailyStats[dateStr] = stats;
        return stats;
    },
    
    // Get MBG badge class based on status
    getMbgBadgeClass: function(status) {
        switch(status) {
            case 'pending': return 'badge-mbg-pending';
            case 'approved': return 'badge-mbg-approved';
            case 'rejected': return 'badge-mbg-rejected';
            default: return 'badge-secondary';
        }
    },
    
    // Get MBG badge text
    getMbgBadgeText: function(status, count = null, approvedCount = null) {
        let text = '';
        switch(status) {
            case 'pending': 
                text = '⏳ Pending MBG';
                break;
            case 'approved': 
                text = `✅ ${approvedCount || count || 0} MBG Disetujui`;
                break;
            case 'rejected': 
                text = '❌ MBG Ditolak';
                break;
            default: 
                text = '📦 MBG';
        }
        
        if (count && status === 'pending') {
            text += ` (${count} ompreng)`;
        }
        
        return text;
    },
    
    // Format MBG count with suffix
    formatMbgCount: function(count) {
        return `${count} ompreng`;
    },

    // Generate broadcast ID
    genBroadcastID: function() {
        return 'BC_' + Date.now().toString(36);
    },
    
    // Calculate recipients count
    calculateRecipients: function(broadcast, accounts) {
        const targets = broadcast.targets;
        if (!targets) return 0;
        
        switch (targets.type) {
            case 'all_students':
                return accounts.filter(acc => acc.role === 'siswa' && acc.isActive !== false).length;
                
            case 'all_teachers':
                return accounts.filter(acc => acc.role === 'guru' && acc.isActive !== false).length;
                
            case 'specific_class':
                return accounts.filter(acc => 
                    acc.role === 'siswa' && 
                    acc.classID === targets.classID &&
                    acc.isActive !== false
                ).length;
                
            case 'role_based':
                if (!targets.roles) return 0;
                return accounts.filter(acc => 
                    targets.roles.includes(acc.role) &&
                    acc.isActive !== false
                ).length;
                
            case 'global':
                return accounts.filter(acc => acc.isActive !== false).length;
                
            default:
                return 0;
        }
    },
    
    // Get readable target name
    getTargetDisplayName: function(broadcast, classes = []) {
        const targets = broadcast.targets;
        if (!targets) return 'Tidak Diketahui';
        
        switch (targets.type) {
            case 'all_students':
                return 'Semua Siswa';
                
            case 'all_teachers':
                return 'Semua Guru';
                
            case 'specific_class':
                const classObj = classes.find(c => c.classID === targets.classID);
                return classObj ? `Kelas ${classObj.name}` : 'Kelas Tertentu';
                
            case 'role_based':
                if (!targets.roles || targets.roles.length === 0) return 'Role Tertentu';
                if (targets.roles.length === 2) return 'Semua Pengguna';
                if (targets.roles.includes('siswa')) return 'Semua Siswa';
                if (targets.roles.includes('guru')) return 'Semua Guru';
                return 'Role Tertentu';
                
            case 'global':
                return 'Semua Pengguna';
                
            default:
                return 'Tidak Diketahui';
        }
    },
    
    // Format date for display
    formatDateTime: function(dateString) {
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('id-ID', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return 'Tanggal tidak valid';
        }
    }
};

// MBG Seed Data dengan settings MBG
window.MBG_SEED = {
    settings: {
        schoolName: "SMA Negeri 7 Manado",
        uploadDeadline: "15:30",
        currentAcademicYear: "2025/2026",
        approvalMode: "manual",
        enablePhotoReview: true,
        autoApproveAfter: null,
        
        // Setting MBG
        mbgSettings: {
            required: true,
            maxCount: 10,
            minCount: 1,
            enableMbgTracking: true
        }
    },
    
    accounts: [
        {
            id: "owner001",
            username: "jhofandev",
            password: window.MBG_UTILS.hashPassword("ayambakar123"),
            role: "owner",
            name: "Jhofan Amandu Margani",
            email: "owner@sekolah.sch.id",
            isActive: true,
            lastLogin: window.MBG_UTILS.getLocalDateTimeString(),
            createdAt: window.MBG_UTILS.nowISO()
        },
        {
            id: "owner002",
            username: "owner",
            password: window.MBG_UTILS.hashPassword("owner123"),
            role: "owner",
            name: "Pemilik Sekolah",
            email: "owner@sekolah.sch.id",
            isActive: true,
            lastLogin: window.MBG_UTILS.getLocalDateTimeString(),
            createdAt: window.MBG_UTILS.nowISO()
        },
        {
            id: "guru001",
            username: "guru",
            password: window.MBG_UTILS.hashPassword("guru123"),
            role: "guru",
            name: "Guru Wali Kelas",
            email: "guru@sekolah.sch.id",
            classIDs: [],
            isActive: true,
            lastLogin: null,
            createdAt: window.MBG_UTILS.nowISO()
        },
        {
            id: "siswa001",
            username: "siswa1",
            password: window.MBG_UTILS.hashPassword("siswa123"),
            role: "siswa",
            name: "Siswa Contoh 1",
            email: "siswa1@sekolah.sch.id",
            nis: "20250001",
            classID: "KLS_DEMO",
            profilePic: null,
            isActive: true,
            lastLogin: null,
            createdAt: window.MBG_UTILS.nowISO()
        },
        {
            id: "siswa002",
            username: "siswa2",
            password: window.MBG_UTILS.hashPassword("siswa123"),
            role: "siswa",
            name: "Siswa Contoh 2",
            email: "siswa2@sekolah.sch.id",
            nis: "20250002",
            classID: "KLS_DEMO",
            profilePic: null,
            isActive: true,
            lastLogin: null,
            createdAt: window.MBG_UTILS.nowISO()
        }
    ],
    
    classes: [
        {
            classID: "KLS_DEMO",
            name: "X IPA 1",
            studentCount: 2
        },
        {
            classID: "KLS_DEMO2",
            name: "X IPS 1",
            studentCount: 0
        }
    ],
    
    uploads: {
        "2025-01-21": {
            "siswa001": {
                id: window.MBG_UTILS.genID(),
                studentID: "siswa001",
                image: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAA+ABcDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=",
                description: "Nasi, sayur, dan telur",

                // Data MBG
                mbgCount: 2,
                mbgApprovedCount: null,
                mbgStatus: "pending",
                mbgNotes: "",
                mbgApprovedAt: null,
                mbgApprovedBy: null,
                mbgRejectedReason: null,
                mbgHistory: [],

                // Existing fields
                timestamp: window.MBG_UTILS.nowISO(),
                status: "pending",
                notes: null,
                needsApproval: true,
                approved: false,
                approvedBy: null,
                approvedAt: null,
                rejectedBy: null,
                rejectedAt: null,
                rejectionReason: null,
                qualityRating: null,
                qualityNotes: null
            },
            "siswa002": {
                id: window.MBG_UTILS.genID(),
                studentID: "siswa002",
                image: null,
                description: "",

                // Data MBG
                mbgCount: 3,
                mbgApprovedCount: null,
                mbgStatus: "pending",
                mbgNotes: "",
                mbgApprovedAt: null,
                mbgApprovedBy: null,
                mbgRejectedReason: null,
                mbgHistory: [],

                // Existing fields
                timestamp: window.MBG_UTILS.nowISO(),
                status: "pending",
                notes: null,
                needsApproval: true,
                approved: false,
                approvedBy: null,
                approvedAt: null,
                rejectedBy: null,
                rejectedAt: null,
                rejectionReason: null,
                qualityRating: null,
                qualityNotes: null
            }
        }
    },

    // Data statistik MBG harian
    mbgDailyStats: {
        "2025-01-21": {
            totalApproved: 0,
            totalPending: 5,
            totalRejected: 0,
            byClass: {
                "KLS_DEMO": {
                    approved: 0,
                    pending: 5,
                    rejected: 0,
                    students: ["siswa001", "siswa002"]
                },
                "KLS_DEMO2": {
                    approved: 0,
                    pending: 0,
                    rejected: 0,
                    students: []
                }
            }
        }
    },
    
    broadcasts: [
        {
            id: window.MBG_UTILS.genBroadcastID(),
            title: "Selamat Datang di Sistem MBG",
            message: "Selamat datang di sistem Makanan Bergizi Gratis. Silakan gunakan sistem ini untuk melaporkan makanan harian Anda.",
            sender: "owner001",
            targets: {
                type: "global",
                classIDs: [],
                roles: []
            },
            popupEnabled: true,
            status: "sent",
            sentAt: window.MBG_UTILS.getLocalDateTimeString(),
            readBy: [],
            createdAt: window.MBG_UTILS.nowISO()
        }
    ],
    
    activityLogs: [
        {
            id: window.MBG_UTILS.genID(),
            type: "system",
            message: "Sistem MBG diinisialisasi",
            timestamp: window.MBG_UTILS.nowISO(),
            user: "system"
        },
        {
            id: window.MBG_UTILS.genID(),
            type: "user_created",
            message: "Akun siswa baru: Siswa Contoh 1 - Kelas: X IPA 1",
            timestamp: window.MBG_UTILS.nowISO(),
            user: "system"
        },
        {
            id: window.MBG_UTILS.genID(),
            type: "user_created",
            message: "Akun siswa baru: Siswa Contoh 2 - Kelas: X IPA 1",
            timestamp: window.MBG_UTILS.nowISO(),
            user: "system"
        },
        {
            id: window.MBG_UTILS.genID(),
            type: "meal_uploaded_pending",
            message: "Siswa Contoh 1 mengupload foto makanan (Menunggu approval)",
            timestamp: window.MBG_UTILS.nowISO(),
            user: "Siswa Contoh 1"
        },
        {
            id: window.MBG_UTILS.genID(),
            type: "mbg_uploaded",
            message: "Siswa Contoh 1 menginput 2 ompreng MBG (Pending)",
            timestamp: window.MBG_UTILS.nowISO(),
            user: "Siswa Contoh 1"
        },
        {
            id: window.MBG_UTILS.genID(),
            type: "mbg_uploaded",
            message: "Siswa Contoh 2 menginput 3 ompreng MBG (Pending)",
            timestamp: window.MBG_UTILS.nowISO(),
            user: "Siswa Contoh 2"
        }
    ]
};

// Add user notifications to accounts
window.MBG_SEED.accounts.forEach(account => {
    account.notifications = [];
    account.unreadNotifications = 0;
});

// ✅ TAMBAHKAN DI data.js - setelah window.MBG_SEED

// Extend MBG_UTILS dengan fungsi MBG counter
window.MBG_UTILS = {
    ...window.MBG_UTILS,
    
    // ✅ FUNGSI BARU: Generate MBG ID
    genMBGID: function() {
        return 'MBG_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
    },
    
    // ✅ FUNGSI BARU: Hitung total MBG dari upload yang approved
    calculateTotalMBG: function(data, date = null) {
        const targetDate = date || this.getLocalDateString();
        const uploads = data.uploads[targetDate] || {};
        
        let total = 0;
        let classTotals = {};
        let pendingCount = 0;
        let approvedCount = 0;
        
        Object.values(uploads).forEach(upload => {
            // Cek apakah upload memiliki MBG data
            if (upload.mbg && upload.mbg.quantity > 0) {
                switch (upload.mbg.status) {
                    case 'approved':
                        total += upload.mbg.quantity;
                        approvedCount++;
                        
                        // Hitung per kelas
                        const student = data.accounts.find(s => s.id === upload.studentID);
                        if (student && student.classID) {
                            classTotals[student.classID] = (classTotals[student.classID] || 0) + upload.mbg.quantity;
                        }
                        break;
                        
                    case 'pending':
                        pendingCount++;
                        break;
                }
            }
        });
        
        return {
            total: total,
            classTotals: classTotals,
            pendingCount: pendingCount,
            approvedCount: approvedCount,
            date: targetDate
        };
    },
    
    // ✅ FUNGSI BARU: Get MBG stats untuk dashboard
    getMBGStats: function(data, period = 'today') {
        const today = this.getLocalDateString();
        let date = today;
        
        if (period === 'yesterday') {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            date = this.getLocalDateString(yesterday);
        } else if (period === 'week') {
            // Return stats untuk 7 hari terakhir
            const stats = [];
            for (let i = 6; i >= 0; i--) {
                const day = new Date();
                day.setDate(day.getDate() - i);
                const dateStr = this.getLocalDateString(day);
                const dayStats = this.calculateTotalMBG(data, dateStr);
                stats.push({
                    date: dateStr,
                    total: dayStats.total,
                    label: this.formatDate(dateStr).split(',')[0]
                });
            }
            return stats;
        }
        
        return this.calculateTotalMBG(data, date);
    }
};

// Update MBG_SEED dengan data MBG contoh
window.MBG_SEED.uploads = {
    // ... data upload yang ada ...
    
    "2025-01-21": {
        "siswa001": {
            id: window.MBG_UTILS.genID(),
            studentID: "siswa001",
            image: "data:image/jpeg;base64,/9j/4AAQ...",
            description: "Nasi, sayur, dan telur",
            timestamp: window.MBG_UTILS.nowISO(),
            status: "pending",
            notes: null,
            needsApproval: true,
            approved: false,
            approvedBy: null,
            approvedAt: null,
            rejectedBy: null,
            rejectedAt: null,
            rejectionReason: null,
            qualityRating: null,
            qualityNotes: null,
            // ✅ TAMBAH DATA MBG
            mbg: {
                id: window.MBG_UTILS.genMBGID(),
                quantity: 5, // Jumlah ompreng
                status: "pending", // pending, approved, rejected
                studentQuantity: 5, // Jumlah yang diinput siswa
                approvedQuantity: null, // Jumlah yang diapprove guru
                approvedBy: null,
                approvedAt: null,
                notes: null,
                submittedAt: window.MBG_UTILS.nowISO()
            }
        }
    }
};

// Tambah activity log untuk MBG
window.MBG_SEED.activityLogs.unshift({
    id: window.MBG_UTILS.genID(),
    type: "mbg_submitted",
    message: "Siswa Contoh 1 mengirim data MBG: 5 ompreng",
    timestamp: window.MBG_UTILS.nowISO(),
    user: "Siswa Contoh 1"
});

// Initialize localStorage with seed data if empty
if (!localStorage.getItem('mbg_data')) {
    localStorage.setItem('mbg_data', JSON.stringify(window.MBG_SEED));
    console.log('Data MBG berhasil diinisialisasi dengan seed data');
}

// Clear all MBG data (for development/testing)
window.MBG_CLEAR_DATA = function() {
    if (confirm('Yakin ingin menghapus semua data MBG? Ini akan reset semua data ke kondisi awal.')) {
        localStorage.removeItem('mbg_data');
        localStorage.removeItem('mbg_currentUser');
        localStorage.setItem('mbg_data', JSON.stringify(window.MBG_SEED));
        alert('Data berhasil direset! Silakan refresh halaman.');
        window.location.reload();
    }
};

// Export data utility (for debugging)
window.MBG_EXPORT_DATA = function() {
    const data = localStorage.getItem('mbg_data');
    if (!data) {
        alert('Tidak ada data untuk diexport!');
        return;
    }
    
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mbg_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

// Import data utility (for debugging)
window.MBG_IMPORT_DATA = function() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const data = JSON.parse(e.target.result);
                // Validasi data
                if (!data.settings || !data.accounts) {
                    throw new Error('File tidak valid: Format data salah');
                }
                localStorage.setItem('mbg_data', JSON.stringify(data));
                alert('Data berhasil diimport! Silakan refresh halaman.');
                window.location.reload();
            } catch (error) {
                alert('Error: ' + error.message);
            }
        };
        reader.readAsText(file);
    };
    input.click();
};

// Debug utility untuk melihat data saat ini
window.MBG_DEBUG_DATA = function() {
    const data = JSON.parse(localStorage.getItem('mbg_data') || '{}');
    console.log('=== MBG DEBUG DATA ===');
    console.log('Settings:', data.settings);
    console.log('Accounts:', data.accounts?.length || 0);
    console.log('Classes:', data.classes?.length || 0);
    console.log('Uploads dates:', Object.keys(data.uploads || {}).length);
    console.log('MBG Daily Stats:', data.mbgDailyStats ? Object.keys(data.mbgDailyStats).length : 0);
    console.log('Broadcasts:', data.broadcasts?.length || 0);
    console.log('Activity logs:', data.activityLogs?.length || 0);
    console.log('=====================');
    return data;
};

// Test function untuk memverifikasi formatDate fix
window.MBG_TEST_FORMATDATE = function() {
    console.log('=== TEST FORMATDATE FIX ===');
    
    const testDates = [
        '2025-11-21',
        '2025-11-22', 
        '2025-11-23',
        new Date().toISOString()
    ];
    
    testDates.forEach(dateStr => {
        const formatted = window.MBG_UTILS.formatDate(dateStr);
        console.log(`Input: ${dateStr} → Output: ${formatted}`);
    });
    
    console.log('==========================');
};

// Test function untuk MBG utilities
window.MBG_TEST_MBG_UTILS = function() {
    console.log('=== TEST MBG UTILITIES ===');
    
    const testData = window.MBG_SEED;
    
    // Test calculateDailyMbgTotals
    const totals = window.MBG_UTILS.calculateDailyMbgTotals('2025-01-21', testData);
    console.log('MBG Totals for 2025-01-21:', totals);
    
    // Test updateMbgDailyStats
    const stats = window.MBG_UTILS.updateMbgDailyStats('2025-01-21', testData);
    console.log('Updated MBG Stats:', stats);
    
    // Test badge functions
    console.log('MBG Badge Class (pending):', window.MBG_UTILS.getMbgBadgeClass('pending'));
    console.log('MBG Badge Text (pending, 2):', window.MBG_UTILS.getMbgBadgeText('pending', 2));
    console.log('MBG Badge Text (approved, 2, 2):', window.MBG_UTILS.getMbgBadgeText('approved', 2, 2));
    
    console.log('==========================');
};

// Auto-debug on load in development
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    console.log('MBG System Loaded - Development Mode');
    console.log('Available debug commands:');
    console.log('- MBG_DEBUG_DATA(): Lihat data saat ini');
    console.log('- MBG_TEST_FORMATDATE(): Test format date fix');
    console.log('- MBG_TEST_MBG_UTILS(): Test MBG utilities');
    console.log('- MBG_CLEAR_DATA(): Reset semua data');
    console.log('- MBG_EXPORT_DATA(): Export backup data');
    console.log('- MBG_IMPORT_DATA(): Import data dari file');
}