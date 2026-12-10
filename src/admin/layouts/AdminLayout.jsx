// src/admin/layouts/AdminLayout.jsx

import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import styles from './AdminLayout.module.css';
import { FaTachometerAlt, FaRegListAlt, FaUsers, FaArrowLeft, FaUserCircle, FaSignOutAlt, FaChevronDown, FaHome, FaTags, FaClipboardList, FaSearch, FaCoins } from 'react-icons/fa';
import appLogo from '../../assets/raovat24h_header_logo.png'; 

// --- IMPORT USEAUTH VÀ FIREBASE ---
import { useAuth } from '../../contexts/AuthContext';
import { auth } from '../../firebase/config';
import { FaDollarSign } from 'react-icons/fa'; 
import { FaHistory } from 'react-icons/fa'; 

// --- COMPONENT MENU DROPDOWN CHO ADMIN (ĐÃ RÚT GỌN) ---
const AdminMenuDropdown = ({ adminInfo, onLogout, onGoHome, onOpenTokenModal }) => {
    
    // Kiểm tra adminInfo để hiển thị loading/fallback nếu chưa tải xong
    if (!adminInfo.id) {
        return (
            <div className={styles.dropdownMenu} style={{padding: '20px', textAlign: 'center'}}>
                Đang tải thông tin...
            </div>
        );
    }
    
    return (
        <div className={styles.dropdownMenu}>
            
            {/* 1. KHU VỰC THÔNG TIN PROFILE ADMIN */}
            <div className={styles.dropdownProfileInfo}>
                <div className={styles.dropdownAvatarWrapper}>
                    <img 
                        src={adminInfo.avatarUrl} 
                        alt="Avatar" 
                        className={styles.dropdownAvatar} 
                    />
                </div>
                <div className={styles.userInfoRow}>
                    <span className={styles.userName}>{adminInfo.name}</span>
                </div>
            </div>

            {/* 2. KHU VỰC HÀNH ĐỘNG */}
            <div className={styles.cardContainer}>
                
               {/* Quay về Trang chủ THƯỜNG */}
                <Link 
                    to="/" 
                    className={`${styles.dropdownItem} ${styles.dropdownHomeItem}`}
                    onClick={onGoHome}
                >
                    <FaHome style={{marginRight: '10px'}} /> 
                    Trang chủ thường
                </Link>

                {/* Ủy quyền truy cập API */}
                <button 
                    onClick={onOpenTokenModal} 
                    className={styles.dropdownItem}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'flex-start' }}
                >
                    <FaCoins style={{marginRight: '10px'}} /> 
                    Uỷ quyền truy cập API
                </button>

                {/* Đăng xuất */}
                <button 
                  data-testid="admin-logout-btn"
                    onClick={onLogout} 
                    className={`${styles.dropdownItem} ${styles.logoutItem}`}
                >
                    <FaSignOutAlt style={{marginRight: '10px'}} /> 
                    Đăng xuất
                </button>
            </div>
        </div>
    );
};


const AdminLayout = () => {
    const { userProfile } = useAuth(); // Lấy thông tin user profile
    const firebaseUser = auth.currentUser; // Lấy user từ Firebase Auth
    const navigate = useNavigate();
    
    const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);
    const [idToken, setIdToken] = useState('');

    const handleOpenTokenModal = async () => {
        if (auth.currentUser) {
            try {
                const token = await auth.currentUser.getIdToken(true);
                setIdToken(token);
                setIsTokenModalOpen(true);
            } catch (err) {
                console.error("Lỗi lấy ID Token:", err);
                alert("Không thể lấy ID Token");
            }
        }
    };
    
    // --- TÍNH TOÁN DỮ LIỆU ADMIN THỰC TẾ ---
    const currentAdminInfo = {
        id: firebaseUser?.uid || 'ADMIN_ID_NULL', // Sử dụng Firebase UID làm ID định danh
        name: userProfile?.displayName || firebaseUser?.displayName || 'Quản trị viên',
        avatarUrl: userProfile?.avatarUrl || firebaseUser?.photoURL || 'https://i.pravatar.cc/150?img=68',
    };
    // ----------------------------------------
    
    const [sidebarWidth, setSidebarWidth] = useState(250);
    const [isDragging, setIsDragging] = useState(false);
    const layoutRef = useRef(null);
    
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef(null);
    const buttonRef = useRef(null);

    // --- QUẢN LÝ VỊ TRÍ MENU CỦA SIDEBAR ---
    const [menuPosition, setMenuPosition] = useState(() => {
        return localStorage.getItem('admin_menu_position') || 'left';
    });

    const changeMenuPosition = (pos) => {
        setMenuPosition(pos);
        localStorage.setItem('admin_menu_position', pos);
    };
    
    // HÀM ĐĂNG XUẤT THỰC TẾ
    const handleLogout = async () => {
        try {
            await auth.signOut(); // Sử dụng hàm signOut từ Firebase
            alert("Đăng xuất thành công!");
            navigate('/'); // Chuyển hướng về trang chủ
        } catch (error) {
            console.error("Lỗi đăng xuất admin:", error);
            alert("Đăng xuất thất bại!");
        }
    };

    // 1. Dùng useEffect để đảm bảo chỉ admin được truy cập layout này (Logic bổ sung)
    useEffect(() => {
        if (!firebaseUser || userProfile?.role !== 'admin') {
            console.warn("Người dùng không có quyền admin. Chuyển hướng.");
            // Giả định nếu không phải admin thì chuyển về trang chủ
            navigate('/'); 
        }
    }, [firebaseUser, userProfile, navigate]);

    // Hỏi xác nhận trước khi reload hoặc đóng trang admin
    useEffect(() => {
        const handleBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = 'Bạn có thực sự muốn rời khỏi trang quản trị? Các thay đổi chưa lưu có thể bị mất.';
            return e.returnValue;
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, []);

    // 2. HÀM XỬ LÝ KÉO THẢ (Không đổi)
    const startDragging = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const stopDragging = () => {
        setIsDragging(false);
    };

    const onDragging = (e) => {
        if (!isDragging || !layoutRef.current) return;

        const newWidth = e.clientX - layoutRef.current.getBoundingClientRect().left;
        
        if (newWidth >= 150 && newWidth <= 400) {
            setSidebarWidth(newWidth);
            layoutRef.current.style.setProperty('--sidebar-width', `${newWidth}px`);
        }
    };

    // 3. EFFECT GẮN LISTENER CHO KÉO THẢ (Không đổi)
    useEffect(() => {
        document.addEventListener('mousemove', onDragging);
        document.addEventListener('mouseup', stopDragging);
        
        return () => {
            document.removeEventListener('mousemove', onDragging);
            document.removeEventListener('mouseup', stopDragging);
        };
    }, [isDragging]); 

    // 4. Effect đóng menu khi click ra ngoài (Không đổi)
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target) && 
                buttonRef.current && !buttonRef.current.contains(event.target)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
    
    // Hiển thị loading/fallback nếu đang tải thông tin user
    if (!firebaseUser && !userProfile) {
        return <div style={{textAlign: 'center', padding: '50px'}}>Đang kiểm tra quyền truy cập...</div>;
    }

    return (
        <div 
            ref={layoutRef}
            className={`${styles.layout} ${styles[`menu-${menuPosition}`]} ${isDragging ? styles.dragging : ''}`}
            style={{ '--sidebar-width': `${sidebarWidth}px` }}
        >
            <aside className={styles.sidebar}>
                
                {/* THANH ĐIỀU HƯỚNG */}
                <nav style={{ marginTop: '10px' }}>
                    <NavLink 
                        to="/admin/dashboard" 
                        className={({ isActive }) => isActive ? styles.active : ''}
                    >
                        <FaTachometerAlt /> Tổng quan
                    </NavLink>
                    <NavLink 
                        to="/admin/posts" 
                        className={({ isActive }) => isActive ? styles.active : ''}
                    >
                        <FaRegListAlt /> Quản lý tin đăng
                    </NavLink>
                    <NavLink 
                        to="/admin/users" 
                        className={({ isActive }) => isActive ? styles.active : ''}
                    >
                        <FaUsers /> Quản lý người dùng
                    </NavLink>
                    
                    {/* --- MỤC QUẢN LÝ DANH MỤC MỚI ĐƯỢC THÊM --- */}
                    <NavLink 
                        to="/admin/categories" 
                        className={({ isActive }) => isActive ? styles.active : ''}
                    >
                        <FaClipboardList /> Quản lý Danh mục 
                    </NavLink>
                    {/* ------------------------------------------ */}
                    
                    <NavLink 
                        to="/admin/revenue"
                        data-testid="nav-revenue" 
                        className={({ isActive }) => isActive ? styles.active : ''}
                    >
                        <FaDollarSign /> Quản lý doanh thu
                    </NavLink>
                     <NavLink 
                        to="/admin/history" 
                          data-testid="nav-history"
                        className={({ isActive }) => isActive ? styles.active : ''}
                    >
                        <FaHistory /> Lịch sử kiểm duyệt
                    </NavLink>
                     <NavLink 
                        to="/admin/search-stats" 
                          data-testid="nav-search-stats"
                        className={({ isActive }) => isActive ? styles.active : ''}
                    >
                        <FaSearch /> Thống kê tìm kiếm
                    </NavLink>
                </nav>
                
                {/* THANH RESIZE KÉO THẢ */}
                <div 
                    className={styles.resizer}
                    onMouseDown={startDragging}
                    onTouchStart={startDragging}
                />
            </aside>
            
            <div className={styles.mainWrapper}>
                
                {/* --- HEADER RIÊNG CHO ADMIN --- */}
                <header className={styles.adminHeader}>
                    {/* LOGO RAOVAT TRỰC TIẾP TRÊN HEADER */}
                    <div className={styles.headerLeft}>
                        <Link to="/admin/dashboard" className={styles.appLogoLinkHeader}>
                            <img 
                                src={appLogo} 
                                alt="Raovat24h Logo" 
                                className={styles.logoImageHeader} 
                            />
                        </Link>
                        <div className={styles.headerTitle}>Hệ Thống Quản Trị</div>
                    </div>
                    
                    {/* PHẦN ĐIỀU KHIỂN HEADER TRUNG TÂM / PHẢI */}
                    <div className={styles.headerControls}>
                        {/* ID Tài khoản Admin */}
                        <div className={styles.headerAdminId}>
                            <span className={styles.idLabel}>ID Admin:</span>
                            <span className={styles.idValue}>{currentAdminInfo.id}</span>
                        </div>

                        {/* Dropdown thay đổi vị trí menu */}
                        <div className={styles.menuPositionSelector}>
                            <select 
                                value={menuPosition} 
                                onChange={(e) => changeMenuPosition(e.target.value)}
                                className={styles.positionSelect}
                                title="Vị trí menu"
                            >
                                <option value="left">Menu: Bên trái</option>
                                <option value="right">Menu: Bên phải</option>
                                <option value="top">Menu: Phía trên</option>
                                <option value="bottom">Menu: Phía dưới</option>
                            </select>
                        </div>

                        {/* KHU VỰC AVATAR VÀ MENU */}
                        <div className={styles.userMenuWrapper}>
                            <button 
                             data-testid="admin-avatar-menu"
                                ref={buttonRef}
                                className={styles.userMenu}
                                onClick={() => setIsMenuOpen(!isMenuOpen)}
                            >
                                <img src={currentAdminInfo.avatarUrl} alt="Avatar" className={styles.avatar} />
                                <FaChevronDown className={`${styles.dropdownIcon} ${isMenuOpen ? styles.open : ''}`} />
                            </button>

                            {isMenuOpen && (
                                <div ref={menuRef}>
                                    <AdminMenuDropdown 
                                        adminInfo={currentAdminInfo}
                                        onLogout={handleLogout}
                                        onGoHome={() => setIsMenuOpen(false)}
                                        onOpenTokenModal={() => {
                                            setIsMenuOpen(false);
                                            handleOpenTokenModal();
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                <main className={styles.content}>
                    <Outlet />
                    {/* --- FOOTER BẢO MẬT ADMIN --- */}
                    <footer className={styles.adminFooter}>
                        <span>Trang web quản trị nội bộ RaoVat24h. Nghiêm cấm công khai, chia sẻ hoặc xuất dữ liệu trái phép ra ngoài hệ thống.</span>
                    </footer>
                </main>
            </div>

            {/* DIALOG HIỂN THỊ ID TOKEN CHO SWAGGER */}
            {isTokenModalOpen && (
                <div style={{
                    position: 'fixed',
                    top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: 9999
                }}>
                    <div style={{
                        backgroundColor: '#ffffff',
                        padding: '24px',
                        borderRadius: '4px',
                        width: '500px',
                        maxWidth: '90%',
                        border: '1px solid rgba(4, 32, 69, 0.1)',
                        boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                        fontFamily: 'Inter, sans-serif'
                    }}>
                        <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', fontWeight: 600 }}>Uỷ quyền truy cập API</h3>
                        <p style={{ fontSize: '0.85rem', color: '#626976', marginBottom: '12px' }}>
                            Sao chép mã ID Token bên dưới để dán vào Swagger UI Authorize nhằm thực hiện các yêu cầu kiểm thử API.
                        </p>
                        <textarea
                            readOnly
                            value={idToken}
                            style={{
                                width: '100%',
                                height: '150px',
                                fontFamily: 'monospace',
                                fontSize: '0.78rem',
                                padding: '8px',
                                border: '1px solid #cccccc',
                                borderRadius: '3px',
                                resize: 'none',
                                boxSizing: 'border-box',
                                marginBottom: '16px',
                                backgroundColor: '#f6f8fb'
                            }}
                            onClick={(e) => e.target.select()}
                        />
                        <div style={{ display: 'flex', justifyContent: 'end', gap: '10px' }}>
                            <button
                                onClick={() => {
                                    navigator.clipboard.writeText(idToken);
                                    alert('Đã sao chép ID Token!');
                                }}
                                style={{
                                    backgroundColor: '#206bc4',
                                    color: '#ffffff',
                                    border: 'none',
                                    padding: '8px 16px',
                                    borderRadius: '3px',
                                    cursor: 'pointer',
                                    fontSize: '0.85rem',
                                    fontWeight: 600
                                }}
                            >
                                Sao chép
                            </button>
                            <button
                                onClick={() => setIsTokenModalOpen(false)}
                                style={{
                                    backgroundColor: '#f6f8fb',
                                    border: '1px solid #cccccc',
                                    padding: '8px 16px',
                                    borderRadius: '3px',
                                    cursor: 'pointer',
                                    fontSize: '0.85rem',
                                    color: '#1d273b'
                                }}
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminLayout;