import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { getModerationLogs } from '../../services/adminService';
import styles from './AdminPages.module.css'; // Tái sử dụng style chung
import { FaFilter, FaSort, FaSortUp, FaSortDown, FaSlidersH, FaHistory, FaChartPie } from 'react-icons/fa';
import { 
    Chart as ChartJS, 
    ArcElement, 
    Tooltip, 
    Legend 
} from 'chart.js';
import { Pie } from 'react-chartjs-2';

// Đăng ký thành phần biểu đồ
ChartJS.register(ArcElement, Tooltip, Legend);

const ACTION_TYPES = {
    ban_user: 'Cấm người dùng',
    hide_post: 'Ẩn tin đăng',
    reject_new_post: 'Từ chối tin mới',
    reject_edit: 'Từ chối sửa đổi',
};

const TARGET_TYPES = {
    user: 'Người dùng',
    product: 'Tin đăng'
};

const AdminModerationLogs = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterAction, setFilterAction] = useState('all');
    const [sortConfig, setSortConfig] = useState({ key: 'createdAt', direction: 'desc' });

    // State cho ẩn/hiện cột
    const [visibleColumns, setVisibleColumns] = useState({
        createdAt: true,
        action: true,
        targetType: true,
        targetId: true,
        reason: true,
        moderatorId: true,
        moderatorName: true
    });
    const [showColumnDropdown, setShowColumnDropdown] = useState(false);
    const dropdownRef = useRef(null);

    // State cho bộ lọc từng cột
    const [colFilters, setColFilters] = useState({
        createdAt: '',
        action: '',
        targetType: '',
        targetId: '',
        reason: '',
        moderatorId: '',
        moderatorName: ''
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
        const fetchLogs = async () => {
            setLoading(true);
            try {
                const data = await getModerationLogs();
                setLogs(data);
            } catch (error) {
                console.error("Lỗi khi tải lịch sử kiểm duyệt:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchLogs();
    }, []);

    // Phân tích thống kê hành động kiểm duyệt để vẽ biểu đồ
    const moderationChartData = useMemo(() => {
        const counts = {
            ban_user: 0,
            hide_post: 0,
            reject_new_post: 0,
            reject_edit: 0,
            other: 0
        };
        logs.forEach(log => {
            if (counts[log.action] !== undefined) {
                counts[log.action]++;
            } else {
                counts.other++;
            }
        });
        return {
            labels: ['Cấm người dùng', 'Ẩn tin đăng', 'Từ chối tin mới', 'Từ chối sửa đổi', 'Khác'],
            datasets: [{
                data: [counts.ban_user, counts.hide_post, counts.reject_new_post, counts.reject_edit, counts.other],
                backgroundColor: ['#d63939', '#f76707', '#ffc107', '#206bc4', '#626976'],
                borderWidth: 1,
                borderColor: '#ffffff'
            }]
        };
    }, [logs]);

    const processedLogs = useMemo(() => {
        let filtered = [...logs];

        // Lọc theo hành động
        if (filterAction !== 'all') {
            filtered = filtered.filter(log => log.action === filterAction);
        }

        // Tìm kiếm
        if (searchTerm) {
            const lowercasedTerm = searchTerm.toLowerCase();
            filtered = filtered.filter(log =>
                log.targetId.toLowerCase().includes(lowercasedTerm) ||
                log.moderatorName?.toLowerCase().includes(lowercasedTerm) ||
                (log.moderatorId || '').toLowerCase().includes(lowercasedTerm) ||
                log.reason?.toLowerCase().includes(lowercasedTerm)
            );
        }

        // Lọc theo từng cột
        if (colFilters.createdAt) {
            filtered = filtered.filter(log => formatDate(log.createdAt).toLowerCase().includes(colFilters.createdAt.toLowerCase()));
        }
        if (colFilters.action) {
            filtered = filtered.filter(log => log.action === colFilters.action);
        }
        if (colFilters.targetType) {
            filtered = filtered.filter(log => log.targetType === colFilters.targetType);
        }
        if (colFilters.targetId) {
            filtered = filtered.filter(log => log.targetId.toLowerCase().includes(colFilters.targetId.toLowerCase()));
        }
        if (colFilters.reason) {
            filtered = filtered.filter(log => (log.reason || '').toLowerCase().includes(colFilters.reason.toLowerCase()));
        }
        if (colFilters.moderatorId) {
            filtered = filtered.filter(log => (log.moderatorId || '').toLowerCase().includes(colFilters.moderatorId.toLowerCase()));
        }
        if (colFilters.moderatorName) {
            filtered = filtered.filter(log => (log.moderatorName || '').toLowerCase().includes(colFilters.moderatorName.toLowerCase()));
        }
        
        // Sắp xếp
       if (sortConfig.key) {
            filtered.sort((a, b) => {
                let aValue = a[sortConfig.key];
                let bValue = b[sortConfig.key];
                
                if (sortConfig.key === 'createdAt') {
                    aValue = aValue?._seconds || aValue?.seconds || 0;
                    bValue = bValue?._seconds || bValue?.seconds || 0;
                }

                if (aValue < bValue) {
                    return sortConfig.direction === 'asc' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'asc' ? 1 : -1;
                }
                return 0;
            });
        }
        
        return filtered;
    }, [logs, searchTerm, filterAction, sortConfig, colFilters]);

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

    const requestSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const getSortIcon = (key) => {
        if (sortConfig.key !== key) return <FaSort />;
        if (sortConfig.direction === 'asc') return <FaSortUp style={{opacity: 1}} />;
        return <FaSortDown style={{opacity: 1}} />;
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return '—';
        const seconds = timestamp._seconds || timestamp.seconds;
        if (typeof seconds !== 'number') return '—';
        return new Date(seconds * 1000).toLocaleString('vi-VN');
    };

    if (loading) return <div className={styles.loading}>Đang tải lịch sử kiểm duyệt...</div>;

    return (
        <div className={styles.adminPage} style={{ padding: '24px', backgroundColor: '#f6f8fb', minHeight: '100vh' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600 }}>Lịch sử kiểm duyệt</h1>
                
                {/* Menu Tùy chỉnh ẩn/hiện cột */}
                <div className={styles.columnSelectorWrapper} ref={dropdownRef} style={{ position: 'relative' }}>
                    <button onClick={() => setShowColumnDropdown(!showColumnDropdown)} className={styles.columnSelectorBtn} style={{ padding: '8px 16px', fontSize: '0.85rem', border: '1px solid rgba(4, 32, 69, 0.15)', borderRadius: '4px', background: '#ffffff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <FaSlidersH /> Hiển thị cột
                    </button>
                    {showColumnDropdown && (
                        <div className={styles.columnSelectorDropdown} style={{ position: 'absolute', right: 0, top: '40px', backgroundColor: '#ffffff', border: '1px solid rgba(4, 32, 69, 0.15)', borderRadius: '4px', padding: '12px', zIndex: 100, width: '200px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
                            <div className={styles.dropdownOption} onClick={handleSelectAllColumns} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '6px' }}>
                                <input type="checkbox" checked={isAllColumnsVisible} readOnly />
                                <span style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>Tất cả</span>
                            </div>
                            <hr style={{ border: 'none', borderTop: '1px solid rgba(4, 32, 69, 0.08)', margin: '8px 0' }} />
                            {Object.keys(visibleColumns).map(key => (
                                <div key={key} className={styles.dropdownOption} onClick={() => handleToggleColumn(key)} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '6px', fontSize: '0.85rem' }}>
                                    <input type="checkbox" checked={visibleColumns[key]} readOnly />
                                    <span>
                                        {key === 'createdAt' ? 'Thời gian' :
                                         key === 'action' ? 'Hành động' :
                                         key === 'targetType' ? 'Đối tượng' :
                                         key === 'targetId' ? 'ID Đối tượng' :
                                         key === 'reason' ? 'Lý do' :
                                         key === 'moderatorId' ? 'ID Người xử lý' : 'Tên Người xử lý'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* BIỂU ĐỒ THỐNG KÊ KIỂM DUYỆT KIỂU TABLER */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px', marginBottom: '24px' }}>
                <div style={{ backgroundColor: '#ffffff', border: '1px solid rgba(4, 32, 69, 0.1)', borderRadius: '4px', padding: '24px', display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ margin: '0 0 16px 0', fontSize: '0.95rem', fontWeight: 600, borderBottom: '1px solid rgba(4, 32, 69, 0.08)', paddingBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <FaChartPie /> Tỷ lệ Hành động
                    </h3>
                    <div style={{ height: '200px', display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
                        <Pie data={moderationChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} />
                    </div>
                </div>
                
                <div style={{ backgroundColor: '#ffffff', border: '1px solid rgba(4, 32, 69, 0.1)', borderRadius: '4px', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <h3 style={{ margin: '0 0 12px 0', fontSize: '0.95rem', fontWeight: 600 }}>Tóm tắt hoạt động</h3>
                    <p style={{ fontSize: '0.85rem', color: '#626976', margin: '0 0 20px 0', lineHeight: 1.5 }}>
                        Biểu đồ phân tích tỷ lệ các quyết định kiểm duyệt của quản trị viên (cấm tài khoản, ẩn hoặc từ chối các tin đăng vi phạm điều khoản dịch vụ).
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
                        <div style={{ borderLeft: '3px solid #d63939', paddingLeft: '12px' }}>
                            <div style={{ fontSize: '0.75rem', color: '#626976', textTransform: 'uppercase', fontWeight: 600 }}>Cấm User</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{logs.filter(l => l.action === 'ban_user').length}</div>
                        </div>
                        <div style={{ borderLeft: '3px solid #f76707', paddingLeft: '12px' }}>
                            <div style={{ fontSize: '0.75rem', color: '#626976', textTransform: 'uppercase', fontWeight: 600 }}>Ẩn Tin</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{logs.filter(l => l.action === 'hide_post').length}</div>
                        </div>
                        <div style={{ borderLeft: '3px solid #ffc107', paddingLeft: '12px' }}>
                            <div style={{ fontSize: '0.75rem', color: '#626976', textTransform: 'uppercase', fontWeight: 600 }}>Từ Chối Mới</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{logs.filter(l => l.action === 'reject_new_post').length}</div>
                        </div>
                        <div style={{ borderLeft: '3px solid #206bc4', paddingLeft: '12px' }}>
                            <div style={{ fontSize: '0.75rem', color: '#626976', textTransform: 'uppercase', fontWeight: 600 }}>Từ Chối Sửa</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{logs.filter(l => l.action === 'reject_edit').length}</div>
                        </div>
                    </div>
                </div>
            </div>
            
            <div className={styles.controlsHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', gap: '16px' }}>
                <input
                    type="text"
                    placeholder="Tìm kiếm ID đối tượng, tên người xử lý, lý do..."
                    className={styles.searchInput}
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    style={{ margin: 0, maxWidth: '400px', padding: '8px 12px', fontSize: '0.88rem', border: '1px solid rgba(4, 32, 69, 0.15)', borderRadius: '4px' }}
                />
                <div className={styles.filterGroup} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: '#626976' }}>
                    <FaFilter />
                    <select
                        value={filterAction}
                        onChange={e => setFilterAction(e.target.value)}
                        className={styles.filterSelect}
                        style={{ padding: '8px 12px', border: '1px solid rgba(4, 32, 69, 0.15)', borderRadius: '4px', backgroundColor: '#ffffff' }}
                    >
                        <option value="all">Tất cả hành động</option>
                        {Object.entries(ACTION_TYPES).map(([key, value]) => (
                            <option key={key} value={key}>{value}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className={styles.tableContainer}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            {visibleColumns.createdAt && <th onClick={() => requestSort('createdAt')}>Thời gian {getSortIcon('createdAt')}</th>}
                            {visibleColumns.action && <th onClick={() => requestSort('action')}>Hành động {getSortIcon('action')}</th>}
                            {visibleColumns.targetType && <th onClick={() => requestSort('targetType')}>Đối tượng {getSortIcon('targetType')}</th>}
                            {visibleColumns.targetId && <th>ID Đối tượng</th>}
                            {visibleColumns.reason && <th>Lý do</th>}
                            {visibleColumns.moderatorId && <th onClick={() => requestSort('moderatorId')}>ID Người xử lý {getSortIcon('moderatorId')}</th>}
                            {visibleColumns.moderatorName && <th onClick={() => requestSort('moderatorName')}>Người xử lý {getSortIcon('moderatorName')}</th>}
                        </tr>
                        <tr className={styles.filterRow}>
                            {visibleColumns.createdAt && (
                                <td>
                                    <input 
                                        type="text" 
                                        placeholder="Lọc thời gian..." 
                                        value={colFilters.createdAt} 
                                        onChange={e => setColFilters({ ...colFilters, createdAt: e.target.value })}
                                        className={styles.colFilterInput}
                                        style={{ width: '100%', padding: '4px 8px', fontSize: '0.8rem', border: '1px solid rgba(4, 32, 69, 0.1)', borderRadius: '3px' }}
                                    />
                                </td>
                            )}
                            {visibleColumns.action && (
                                <td>
                                    <select 
                                        value={colFilters.action} 
                                        onChange={e => setColFilters({ ...colFilters, action: e.target.value })}
                                        className={styles.colFilterSelect}
                                        style={{ width: '100%', padding: '4px 8px', fontSize: '0.8rem', border: '1px solid rgba(4, 32, 69, 0.1)', borderRadius: '3px' }}
                                    >
                                        <option value="">Tất cả</option>
                                        {Object.entries(ACTION_TYPES).map(([key, value]) => (
                                            <option key={key} value={key}>{value}</option>
                                        ))}
                                    </select>
                                </td>
                            )}
                            {visibleColumns.targetType && (
                                <td>
                                    <select 
                                        value={colFilters.targetType} 
                                        onChange={e => setColFilters({ ...colFilters, targetType: e.target.value })}
                                        className={styles.colFilterSelect}
                                        style={{ width: '100%', padding: '4px 8px', fontSize: '0.8rem', border: '1px solid rgba(4, 32, 69, 0.1)', borderRadius: '3px' }}
                                    >
                                        <option value="">Tất cả</option>
                                        {Object.entries(TARGET_TYPES).map(([key, value]) => (
                                            <option key={key} value={key}>{value}</option>
                                        ))}
                                    </select>
                                </td>
                            )}
                            {visibleColumns.targetId && (
                                <td>
                                    <input 
                                        type="text" 
                                        placeholder="Lọc ID..." 
                                        value={colFilters.targetId} 
                                        onChange={e => setColFilters({ ...colFilters, targetId: e.target.value })}
                                        className={styles.colFilterInput}
                                        style={{ width: '100%', padding: '4px 8px', fontSize: '0.8rem', border: '1px solid rgba(4, 32, 69, 0.1)', borderRadius: '3px' }}
                                    />
                                </td>
                            )}
                            {visibleColumns.reason && (
                                <td>
                                    <input 
                                        type="text" 
                                        placeholder="Lọc lý do..." 
                                        value={colFilters.reason} 
                                        onChange={e => setColFilters({ ...colFilters, reason: e.target.value })}
                                        className={styles.colFilterInput}
                                        style={{ width: '100%', padding: '4px 8px', fontSize: '0.8rem', border: '1px solid rgba(4, 32, 69, 0.1)', borderRadius: '3px' }}
                                    />
                                </td>
                            )}
                            {visibleColumns.moderatorId && (
                                <td>
                                    <input 
                                        type="text" 
                                        placeholder="Lọc ID..." 
                                        value={colFilters.moderatorId} 
                                        onChange={e => setColFilters({ ...colFilters, moderatorId: e.target.value })}
                                        className={styles.colFilterInput}
                                        style={{ width: '100%', padding: '4px 8px', fontSize: '0.8rem', border: '1px solid rgba(4, 32, 69, 0.1)', borderRadius: '3px' }}
                                    />
                                </td>
                            )}
                            {visibleColumns.moderatorName && (
                                <td>
                                    <input 
                                        type="text" 
                                        placeholder="Lọc tên..." 
                                        value={colFilters.moderatorName} 
                                        onChange={e => setColFilters({ ...colFilters, moderatorName: e.target.value })}
                                        className={styles.colFilterInput}
                                        style={{ width: '100%', padding: '4px 8px', fontSize: '0.8rem', border: '1px solid rgba(4, 32, 69, 0.1)', borderRadius: '3px' }}
                                    />
                                </td>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {processedLogs.length > 0 ? (
                            processedLogs.map(log => (
                                <tr key={log.id}>
                                    {visibleColumns.createdAt && <td>{formatDate(log.createdAt)}</td>}
                                    {visibleColumns.action && (
                                        <td>
                                            <span style={{
                                                display: 'inline-block',
                                                padding: '2px 8px',
                                                borderRadius: '3px',
                                                fontSize: '0.78rem',
                                                fontWeight: 600,
                                                backgroundColor: log.action === 'ban_user' ? 'rgba(214, 57, 57, 0.1)' :
                                                                 log.action === 'hide_post' ? 'rgba(247, 103, 7, 0.1)' :
                                                                 log.action === 'reject_new_post' ? 'rgba(255, 193, 7, 0.15)' : 'rgba(32, 107, 196, 0.1)',
                                                color: log.action === 'ban_user' ? '#d63939' :
                                                       log.action === 'hide_post' ? '#f76707' :
                                                       log.action === 'reject_new_post' ? '#b58105' : '#206bc4',
                                            }}>
                                                {ACTION_TYPES[log.action] || log.action}
                                            </span>
                                        </td>
                                    )}
                                    {visibleColumns.targetType && <td>{TARGET_TYPES[log.targetType] || log.targetType}</td>}
                                    {visibleColumns.targetId && (
                                        <td>
                                            {log.targetType === 'user' && <Link to={`/user/${log.targetId}`} target="_blank" style={{ color: '#206bc4', textDecoration: 'none' }}>{log.targetId}</Link>}
                                            {log.targetType === 'product' && <Link to={`/san-pham/${log.targetId}`} target="_blank" style={{ color: '#206bc4', textDecoration: 'none' }}>{log.targetId}</Link>}
                                        </td>
                                    )}
                                    {visibleColumns.reason && <td style={{maxWidth: '300px', whiteSpace: 'pre-wrap'}}>{log.reason}</td>}
                                    {visibleColumns.moderatorId && <td><small>{log.moderatorId || '—'}</small></td>}
                                    {visibleColumns.moderatorName && <td>{log.moderatorName}</td>}
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="7" style={{ textAlign: 'center', color: '#626976' }}>Không tìm thấy biên bản nào.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AdminModerationLogs;