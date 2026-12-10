import { useState, useEffect, useMemo, useRef } from 'react';
import { getAllUsersForAdmin, updateUserBanStatus } from '../../services/adminService';
import styles from '../layouts/AdminManageUsers.module.css';
import chartStyles from '../pages/AdminPages.module.css';
import { FaSlidersH, FaFlag, FaTimes, FaUsers, FaUserCheck, FaUserSlash, FaUserPlus, FaChartPie, FaChartLine } from 'react-icons/fa';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { RejectionModal } from '../components/PostModals';

// ChartJS imports
import { 
    Chart as ChartJS, 
    ArcElement, 
    Tooltip, 
    Legend, 
    CategoryScale, 
    LinearScale, 
    PointElement, 
    LineElement, 
    BarElement, 
    Title,
    Filler
} from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Filler);

function AdminManageUsers() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isBanModalOpen, setIsBanModalOpen] = useState(false);
    const [userToBan, setUserToBan] = useState(null);

    // --- THỐNG KÊ NGƯỜI DÙNG CHO ADMIN ---
    const userStats = useMemo(() => {
        let total = users.length;
        let vip = 0;
        let banned = 0;
        let active = 0;
        let newUsers7d = 0;
        
        const now = new Date();
        const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);

        users.forEach(u => {
            if (u.isBanned) banned++;
            else if (u.isVip) vip++;
            else active++;

            if (u.createdAt) {
                let date;
                if (u.createdAt.toDate) date = u.createdAt.toDate();
                else if (u.createdAt._seconds) date = new Date(u.createdAt._seconds * 1000);
                else date = new Date(u.createdAt);
                
                if (date >= sevenDaysAgo) newUsers7d++;
            }
        });

        const vipRate = total > 0 ? ((vip / total) * 100).toFixed(1) : 0;
        const banRate = total > 0 ? ((banned / total) * 100).toFixed(1) : 0;

        return {
            total,
            vip,
            banned,
            active,
            newUsers7d,
            vipRate,
            banRate
        };
    }, [users]);

    const userDistData = useMemo(() => {
        return {
            labels: ['VIP', 'Thường', 'Bị cấm'],
            datasets: [{
                data: [userStats.vip, userStats.active, userStats.banned],
                backgroundColor: ['#ffba00', '#007bff', '#dc3545'],
                borderColor: '#ffffff',
                borderWidth: 2
            }]
        };
    }, [userStats]);

    const usersDailyGrowth = useMemo(() => {
        const counts = {};
        const labels = [];
        const now = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
            const dateStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
            labels.push(dateStr);
            counts[dateStr] = 0;
        }
        
        users.forEach(u => {
            if (!u.createdAt) return;
            let date;
            if (u.createdAt.toDate) date = u.createdAt.toDate();
            else if (u.createdAt._seconds) date = new Date(u.createdAt._seconds * 1000);
            else date = new Date(u.createdAt);
            
            const dateStr = date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
            if (counts[dateStr] !== undefined) {
                counts[dateStr]++;
            }
        });
        
        return {
            labels,
            datasets: [{
                label: 'Thành viên mới',
                data: labels.map(l => counts[l]),
                borderColor: '#007bff',
                backgroundColor: 'rgba(0, 123, 255, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#007bff',
                pointRadius: 4
            }]
        };
    }, [users]);

    // State mới cho Báo cáo người dùng
    const [reports, setReports] = useState([]);
    const [selectedUserReports, setSelectedUserReports] = useState([]);
    const [selectedUserForReports, setSelectedUserForReports] = useState(null);
    const [isReportDetailModalOpen, setIsReportDetailModalOpen] = useState(false);
    const [reportFilter, setReportFilter] = useState('all'); // 'all' hoặc 'reported'

    // State cho ẩn/hiện cột
    const [visibleColumns, setVisibleColumns] = useState(() => {
        const saved = localStorage.getItem('admin_manage_users_columns');
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error("Lỗi parse visibleColumns từ localStorage:", e);
            }
        }
        return {
            id: true,
            displayName: true,
            email: true,
            createdAt: true,
            phoneNumber: true,
            role: true,
            status: true,
            reports: true,
            actions: true
        };
    });

    useEffect(() => {
        localStorage.setItem('admin_manage_users_columns', JSON.stringify(visibleColumns));
    }, [visibleColumns]);

    const [showColumnDropdown, setShowColumnDropdown] = useState(false);
    const dropdownRef = useRef(null);

    // State cho bộ lọc từng cột
    const [colFilters, setColFilters] = useState({
        id: '',
        displayName: '',
        email: '',
        createdAt: '',
        phoneNumber: '',
        role: '',
        status: ''
    });

    // Đóng dropdown khi click ngoài
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowColumnDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const allUsers = await getAllUsersForAdmin();
                setUsers(allUsers);

                // Tải tất cả báo cáo từ Firestore
                const reportsRef = collection(db, 'user_reports');
                const reportsQuery = query(reportsRef, orderBy('createdAt', 'desc'));
                const reportsSnapshot = await getDocs(reportsQuery);
                const reportsData = reportsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setReports(reportsData);
            } catch (error) {
                console.error("Lỗi khi tải danh sách người dùng và báo cáo:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);


    // Bước 1: Mở modal và lưu thông tin user bị cấm
    const openBanModal = (user) => {
        setUserToBan(user);
        setIsBanModalOpen(true);
    };

    // Bước 2: Sau khi admin xác nhận lý do trong modal
    const confirmBanUser = async (reason) => {
        if (!userToBan) return;
        try {
            // Gọi service với isBanned = true và lý do
            await updateUserBanStatus(userToBan.id, true, reason);
            
            // Cập nhật UI
            setUsers(users.map(u => u.id === userToBan.id ? { ...u, isBanned: true } : u));
            
            // Dọn dẹp
            setIsBanModalOpen(false);
            setUserToBan(null);
            alert("Đã cấm người dùng thành công.");
        } catch (error) {
            alert("Cấm người dùng thất bại!");
            console.error("Lỗi khi cấm user:", error); 
        }
    };


    // --- HÀM GỠ CẤM (UNBAN) ---
    const handleUnbanUser = async (userId) => {
        if (window.confirm(`Bạn có chắc muốn GỠ CẤM người dùng này không?`)) {
            try {
                // Gọi API với isBanned = false, không cần lý do
                await updateUserBanStatus(userId, false);
                setUsers(users.map(u => u.id === userId ? { ...u, isBanned: false } : u));
            } catch (error) { 
                alert("Thao tác thất bại!");
                console.error("Lỗi khi gỡ cấm user:", error); 
            }
        }
    };
    
    // Khớp danh sách báo cáo với từng người dùng
    const usersWithReports = useMemo(() => {
        const reportsMap = {};
        reports.forEach(r => {
            if (!reportsMap[r.reportedUserId]) {
                reportsMap[r.reportedUserId] = [];
            }
            reportsMap[r.reportedUserId].push(r);
        });
        return users.map(u => ({
            ...u,
            userReports: reportsMap[u.id] || []
        }));
    }, [users, reports]);

    // Logic tìm kiếm và lọc từng cột
    const filteredUsers = useMemo(() => {
        let result = usersWithReports;

        // Lọc theo bộ lọc báo cáo
        if (reportFilter === 'reported') {
            result = result.filter(user => user.userReports.length > 0);
        }

        if (searchTerm) {
            result = result.filter(user => 
                user.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.email?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        if (colFilters.id) {
            result = result.filter(user => user.id?.toLowerCase().includes(colFilters.id.toLowerCase()));
        }
        if (colFilters.displayName) {
            result = result.filter(user => (user.displayName || '(chưa cập nhật)').toLowerCase().includes(colFilters.displayName.toLowerCase()));
        }
        if (colFilters.email) {
            result = result.filter(user => (user.email || '').toLowerCase().includes(colFilters.email.toLowerCase()));
        }
        if (colFilters.phoneNumber) {
            result = result.filter(user => (user.phoneNumber || '(chưa có)').toLowerCase().includes(colFilters.phoneNumber.toLowerCase()));
        }
        if (colFilters.role) {
            result = result.filter(user => (user.role || '').toLowerCase().includes(colFilters.role.toLowerCase()));
        }
        if (colFilters.status) {
            result = result.filter(user => {
                const isBannedStr = user.isBanned ? 'banned' : 'active';
                return isBannedStr === colFilters.status;
            });
        }
        if (colFilters.createdAt) {
            result = result.filter(user => {
                const dateStr = user.createdAt ? (user.createdAt._seconds ? new Date(user.createdAt._seconds * 1000) : new Date(user.createdAt)).toLocaleDateString('vi-VN') : 'n/a';
                return dateStr.toLowerCase().includes(colFilters.createdAt.toLowerCase());
            });
        }

        return result;
    }, [usersWithReports, searchTerm, colFilters, reportFilter]);

    const formatDate = (timestamp) => {
        if (!timestamp) return '(chưa có)';
        const seconds = timestamp._seconds || timestamp.seconds;
        if (typeof seconds === 'number') {
            return new Date(seconds * 1000).toLocaleDateString('vi-VN');
        }
        const date = new Date(timestamp);
        return isNaN(date.getTime()) ? '(chưa có)' : date.toLocaleDateString('vi-VN');
    };

    const [revealedEmails, setRevealedEmails] = useState({});
    const [revealedPhones, setRevealedPhones] = useState({});

    const toggleEmail = (userId) => {
        setRevealedEmails(prev => ({
            ...prev,
            [userId]: !prev[userId]
        }));
    };

    const togglePhone = (userId) => {
        setRevealedPhones(prev => ({
            ...prev,
            [userId]: !prev[userId]
        }));
    };

    const renderEmail = (user) => {
        const email = user.email || '';
        if (!email) return '';
        if (revealedEmails[user.id]) {
            return <span onClick={() => toggleEmail(user.id)} style={{ cursor: 'pointer' }}>{email}</span>;
        }
        const parts = email.split('@');
        if (parts.length < 2) return email;
        const username = parts[0];
        const domain = parts[1];
        let maskedUsername = '';
        if (username.length <= 2) {
            maskedUsername = username + '***';
        } else {
            maskedUsername = username.substring(0, 2) + '***' + username.substring(username.length - 1);
        }
        return (
            <span onClick={() => toggleEmail(user.id)} style={{ cursor: 'pointer' }} title="Click để xem">
                {maskedUsername}@{domain}
            </span>
        );
    };

    const renderPhone = (user) => {
        const phone = user.phoneNumber || '';
        if (!phone) return '(chưa có)';
        if (revealedPhones[user.id]) {
            return <span onClick={() => togglePhone(user.id)} style={{ cursor: 'pointer' }}>{phone}</span>;
        }
        if (phone.length <= 5) {
            return <span onClick={() => togglePhone(user.id)} style={{ cursor: 'pointer' }}>{phone}</span>;
        }
        const start = phone.substring(0, 3);
        const end = phone.substring(phone.length - 2);
        const stars = '*'.repeat(phone.length - 5);
        return (
            <span onClick={() => togglePhone(user.id)} style={{ cursor: 'pointer' }} title="Click để xem">
                {start}{stars}{end}
            </span>
        );
    };

    const handleToggleColumn = (colKey) => {
        setVisibleColumns(prev => ({
            ...prev,
            [colKey]: !prev[colKey]
        }));
    };

    const handleSelectAllColumns = () => {
        const allVisible = Object.keys(visibleColumns).reduce((acc, key) => {
            acc[key] = true;
            return acc;
        }, {});
        setVisibleColumns(allVisible);
    };

    const isAllColumnsVisible = Object.values(visibleColumns).every(val => val);

    if (loading) return <div>Đang tải danh sách người dùng...</div>;

    return (
        <>
            <RejectionModal 
                isOpen={isBanModalOpen}
                title={`Lý do cấm người dùng: ${userToBan?.displayName || userToBan?.email}`}
                onConfirm={confirmBanUser}
                onCancel={() => {
                    setIsBanModalOpen(false);
                    setUserToBan(null);
                }}
            />

            <div className={styles.adminPage} data-testid="admin-manage-users-page"> 
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
                    <h1 style={{ margin: 0 }}>Quản lý người dùng ({filteredUsers.length})</h1>
                    
                    {/* Menu Tùy chỉnh ẩn/hiện cột */}
                    <div className={styles.columnSelectorWrapper} ref={dropdownRef}>
                        <button onClick={() => setShowColumnDropdown(!showColumnDropdown)} className={styles.columnSelectorBtn}>
                            <FaSlidersH /> Hiển thị cột
                        </button>
                        {showColumnDropdown && (
                            <div className={styles.columnSelectorDropdown}>
                                <div className={styles.dropdownOption} onClick={handleSelectAllColumns}>
                                    <input type="checkbox" checked={isAllColumnsVisible} readOnly />
                                    <span style={{ fontWeight: 'bold' }}>Tất cả</span>
                                </div>
                                <hr />
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('id')}>
                                    <input type="checkbox" checked={visibleColumns.id} readOnly />
                                    <span>ID</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('displayName')}>
                                    <input type="checkbox" checked={visibleColumns.displayName} readOnly />
                                    <span>Họ tên</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('email')}>
                                    <input type="checkbox" checked={visibleColumns.email} readOnly />
                                    <span>Email</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('createdAt')}>
                                    <input type="checkbox" checked={visibleColumns.createdAt} readOnly />
                                    <span>Ngày tạo</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('phoneNumber')}>
                                    <input type="checkbox" checked={visibleColumns.phoneNumber} readOnly />
                                    <span>SĐT</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('role')}>
                                    <input type="checkbox" checked={visibleColumns.role} readOnly />
                                    <span>Vai trò</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('status')}>
                                    <input type="checkbox" checked={visibleColumns.status} readOnly />
                                    <span>Trạng thái</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('reports')}>
                                    <input type="checkbox" checked={visibleColumns.reports} readOnly />
                                    <span>Báo cáo</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Analytics Section - Tabler Dashboard style */}
                <div className={chartStyles.statsGrid} style={{ marginTop: '20px', marginBottom: '25px' }}>
                    <div className={chartStyles.statCard}>
                        <div className={chartStyles.cardStatusTop} style={{ backgroundColor: '#206bc4' }} />
                        <div className={chartStyles.statHeader}>
                            <span className={chartStyles.statTitle}>Tổng người dùng</span>
                            <span className={chartStyles.statIcon} style={{ color: '#206bc4' }}><FaUsers /></span>
                        </div>
                        <div className={chartStyles.statBody}>
                            <span className={chartStyles.statValue}>{userStats.total}</span>
                            <span className={chartStyles.statSubtext}>Tài khoản đã đăng ký</span>
                        </div>
                    </div>
                    <div className={chartStyles.statCard}>
                        <div className={chartStyles.cardStatusTop} style={{ backgroundColor: '#ffc107' }} />
                        <div className={chartStyles.statHeader}>
                            <span className={chartStyles.statTitle}>Thành viên VIP</span>
                            <span className={chartStyles.statIcon} style={{ color: '#ffc107' }}><FaUserCheck /></span>
                        </div>
                        <div className={chartStyles.statBody}>
                            <span className={chartStyles.statValue}>{userStats.vip}</span>
                            <span className={chartStyles.statSubtext}>Tỷ lệ: {userStats.vipRate}%</span>
                        </div>
                    </div>
                    <div className={chartStyles.statCard}>
                        <div className={chartStyles.cardStatusTop} style={{ backgroundColor: '#d63939' }} />
                        <div className={chartStyles.statHeader}>
                            <span className={chartStyles.statTitle}>Tài khoản bị cấm</span>
                            <span className={chartStyles.statIcon} style={{ color: '#d63939' }}><FaUserSlash /></span>
                        </div>
                        <div className={chartStyles.statBody}>
                            <span className={chartStyles.statValue}>{userStats.banned}</span>
                            <span className={chartStyles.statSubtext}>Tỷ lệ: {userStats.banRate}%</span>
                        </div>
                    </div>
                    <div className={chartStyles.statCard}>
                        <div className={chartStyles.cardStatusTop} style={{ backgroundColor: '#2fb344' }} />
                        <div className={chartStyles.statHeader}>
                            <span className={chartStyles.statTitle}>Thành viên mới</span>
                            <span className={chartStyles.statIcon} style={{ color: '#2fb344' }}><FaUserPlus /></span>
                        </div>
                        <div className={chartStyles.statBody}>
                            <span className={chartStyles.statValue}>{userStats.newUsers7d}</span>
                            <span className={chartStyles.statSubtext}>Trong 7 ngày qua</span>
                        </div>
                    </div>
                </div>

                <div className={chartStyles.dashboardCharts} style={{ marginBottom: '35px' }}>
                    <div className={chartStyles.chartCard} style={{ flex: 1.5 }}>
                        <h3 className={chartStyles.chartTitle}>
                            <FaChartLine style={{ color: '#007bff', marginRight: '8px' }} /> 
                            Đăng ký mới 7 ngày qua
                        </h3>
                        <div className={chartStyles.chartContainer} style={{ height: '300px' }}>
                            <Line 
                                data={usersDailyGrowth} 
                                options={{ 
                                    responsive: true, 
                                    maintainAspectRatio: false,
                                    plugins: { legend: { display: false } },
                                    scales: {
                                        y: {
                                            ticks: { stepSize: 1 }
                                        }
                                    }
                                }} 
                            />
                        </div>
                    </div>
                    <div className={chartStyles.chartCard} style={{ flex: 1 }}>
                        <h3 className={chartStyles.chartTitle}>
                            <FaChartPie style={{ color: '#ffba00', marginRight: '8px' }} /> 
                            Cơ cấu tài khoản
                        </h3>
                        <div className={chartStyles.chartContainer} style={{ height: '300px' }}>
                            <Doughnut 
                                data={userDistData} 
                                options={{ 
                                    responsive: true, 
                                    maintainAspectRatio: false,
                                    plugins: {
                                        legend: {
                                            position: 'right'
                                        }
                                    }
                                }} 
                            />
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <input 
                        type="text" 
                        placeholder="Tìm theo tên hoặc email..." 
                        className={styles.searchInput}
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        data-testid="user-search-input"
                        style={{ margin: 0, flex: 1 }}
                    />
                    <select
                        value={reportFilter}
                        onChange={e => setReportFilter(e.target.value)}
                        className={styles.filterSelectReport}
                    >
                        <option value="all">Tất cả người dùng</option>
                        <option value="reported">Đang bị báo cáo (≥ 1 báo cáo)</option>
                    </select>
                </div>
                
                <div className={styles.tableContainer}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                {visibleColumns.id && <th>ID</th>}
                                {visibleColumns.displayName && <th>Họ tên</th>}
                                {visibleColumns.email && <th>Email</th>}
                                {visibleColumns.createdAt && <th>Ngày tạo</th>}
                                {visibleColumns.phoneNumber && <th>SĐT</th>}
                                {visibleColumns.role && <th>Vai trò</th>}
                                {visibleColumns.status && <th>Trạng thái</th>}
                                {visibleColumns.reports && <th>Báo cáo</th>}
                                {visibleColumns.actions && <th>Hành động</th>}
                            </tr>
                            <tr className={styles.filterRow}>
                                {visibleColumns.id && (
                                    <td>
                                        <input 
                                            type="text" 
                                            placeholder="Lọc ID..." 
                                            value={colFilters.id} 
                                            onChange={e => setColFilters({ ...colFilters, id: e.target.value })}
                                            className={styles.colFilterInput}
                                        />
                                    </td>
                                )}
                                {visibleColumns.displayName && (
                                    <td>
                                        <input 
                                            type="text" 
                                            placeholder="Lọc tên..." 
                                            value={colFilters.displayName} 
                                            onChange={e => setColFilters({ ...colFilters, displayName: e.target.value })}
                                            className={styles.colFilterInput}
                                        />
                                    </td>
                                )}
                                {visibleColumns.email && (
                                    <td>
                                        <input 
                                            type="text" 
                                            placeholder="Lọc email..." 
                                            value={colFilters.email} 
                                            onChange={e => setColFilters({ ...colFilters, email: e.target.value })}
                                            className={styles.colFilterInput}
                                        />
                                    </td>
                                )}
                                {visibleColumns.createdAt && (
                                    <td>
                                        <input 
                                            type="text" 
                                            placeholder="Lọc ngày..." 
                                            value={colFilters.createdAt} 
                                            onChange={e => setColFilters({ ...colFilters, createdAt: e.target.value })}
                                            className={styles.colFilterInput}
                                        />
                                    </td>
                                )}
                                {visibleColumns.phoneNumber && (
                                    <td>
                                        <input 
                                            type="text" 
                                            placeholder="Lọc SĐT..." 
                                            value={colFilters.phoneNumber} 
                                            onChange={e => setColFilters({ ...colFilters, phoneNumber: e.target.value })}
                                            className={styles.colFilterInput}
                                        />
                                    </td>
                                )}
                                {visibleColumns.role && (
                                    <td>
                                        <select 
                                            value={colFilters.role} 
                                            onChange={e => setColFilters({ ...colFilters, role: e.target.value })}
                                            className={styles.colFilterSelect}
                                        >
                                            <option value="">Tất cả</option>
                                            <option value="admin">admin</option>
                                            <option value="user">user</option>
                                        </select>
                                    </td>
                                )}
                                {visibleColumns.status && (
                                    <td>
                                        <select 
                                            value={colFilters.status} 
                                            onChange={e => setColFilters({ ...colFilters, status: e.target.value })}
                                            className={styles.colFilterSelect}
                                        >
                                            <option value="">Tất cả</option>
                                            <option value="active">Hoạt động</option>
                                            <option value="banned">Bị cấm</option>
                                        </select>
                                    </td>
                                )}
                                {visibleColumns.reports && <td></td>}
                                {visibleColumns.actions && <td></td>}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.map(user => (
                                <tr key={user.id} data-testid={`user-row-${user.id}`}>
                                    {visibleColumns.id && <td><small>{user.id}</small></td>}
                                    {visibleColumns.displayName && <td>{user.displayName || '(chưa cập nhật)'}</td>}
                                    {visibleColumns.email && <td data-testid={`user-email-${user.id}`}>{renderEmail(user)}</td>}
                                    {visibleColumns.createdAt && <td>{formatDate(user.createdAt)}</td>}
                                    {visibleColumns.phoneNumber && <td>{renderPhone(user)}</td>}
                                    {visibleColumns.role && <td>{user.role}</td>}
                                    {visibleColumns.status && (
                                        <td>
                                            <span className={user.isBanned ? styles.statusBanned : styles.statusActive}>
                                                {user.isBanned ? 'Đã bị cấm' : 'Hoạt động'}
                                            </span>
                                        </td>
                                    )}
                                    {/* Render cột lượt báo cáo */}
                                    {visibleColumns.reports && (
                                        <td>
                                            {user.userReports && user.userReports.length > 0 ? (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    <span className={styles.badgeDanger}>
                                                        {user.userReports.length} báo cáo
                                                    </span>
                                                    <button 
                                                        onClick={() => {
                                                            setSelectedUserForReports(user);
                                                            setSelectedUserReports(user.userReports);
                                                            setIsReportDetailModalOpen(true);
                                                        }}
                                                        className={styles.viewDetailBtn}
                                                    >
                                                        Xem
                                                    </button>
                                                </div>
                                            ) : (
                                                <span style={{ color: '#64748b' }}>0</span>
                                            )}
                                        </td>
                                    )}
                                    {visibleColumns.actions && (
                                        <td>
                                            {user.role !== 'admin' && (
                                                user.isBanned 
                                                ? <button 
                                                    onClick={() => handleUnbanUser(user.id)}
                                                    className={`${styles.actionButton} ${styles.unbanButton}`}
                                                    data-testid={`btn-unban-${user.id}`}
                                                  >
                                                    Gỡ Cấm
                                                  </button>
                                                : <button 
                                                    onClick={() => openBanModal(user)}
                                                    className={`${styles.actionButton} ${styles.banButton}`}
                                                    data-testid={`btn-ban-${user.id}`}
                                                  >
                                                    Cấm
                                                  </button>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Xem chi tiết danh sách báo cáo */}
            {isReportDetailModalOpen && selectedUserForReports && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent} style={{ maxWidth: '600px' }}>
                        <div className={styles.modalHeader}>
                            <h3>Danh sách báo cáo: {selectedUserForReports.displayName || selectedUserForReports.email}</h3>
                            <button 
                                className={styles.closeModalBtn}
                                onClick={() => {
                                    setIsReportDetailModalOpen(false);
                                    setSelectedUserForReports(null);
                                    setSelectedUserReports([]);
                                }}
                            >
                                <FaTimes />
                            </button>
                        </div>
                        <div className={styles.modalBody}>
                            <div className={styles.reportListModalBody}>
                                {selectedUserReports.map((rep, idx) => (
                                    <div key={rep.id || idx} className={styles.reportItem}>
                                        <div className={styles.reportItemHeader}>
                                            <span>Người báo cáo: {rep.reporterName} (ID: {rep.reporterId})</span>
                                            <span>
                                                Thời gian: {rep.createdAt?.toDate 
                                                    ? rep.createdAt.toDate().toLocaleString('vi-VN') 
                                                    : 'Vừa xong'}
                                            </span>
                                        </div>
                                        <p className={styles.reportItemReason}>
                                            <strong>Lý do:</strong> {rep.reason}
                                        </p>
                                        {rep.evidenceImage && (
                                            <div className={styles.reportItemEvidence}>
                                                <strong>Bằng chứng ảnh:</strong><br />
                                                <a href={rep.evidenceImage} target="_blank" rel="noopener noreferrer">
                                                    <img 
                                                        src={rep.evidenceImage} 
                                                        alt="Bằng chứng" 
                                                        className={styles.reportEvidenceImg} 
                                                    />
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className={styles.modalFooter}>
                            <button 
                                type="button" 
                                className={styles.btnCancel}
                                onClick={() => {
                                    setIsReportDetailModalOpen(false);
                                    setSelectedUserForReports(null);
                                    setSelectedUserReports([]);
                                }}
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default AdminManageUsers;