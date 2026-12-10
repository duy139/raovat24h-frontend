import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getSearchStats } from '../../services/adminService';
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
    Title 
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2'; 
import { FaSearch, FaHistory, FaHashtag, FaChartLine, FaSlidersH, FaPercent, FaUsers, FaChartPie } from 'react-icons/fa'; 
import styles from './AdminSearchStats.module.css';
import chartStyles from './AdminPages.module.css';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title);

const StatCard = ({ title, value, icon, color, testId, subtext }) => (
    <div 
        className={chartStyles.statCard} 
        data-testid={testId}
    >
        <div className={chartStyles.cardStatusTop} style={{ backgroundColor: color }} />
        <div className={chartStyles.statHeader}>
            <span className={chartStyles.statTitle}>{title}</span>
            <span className={chartStyles.statIcon} style={{ color }}>{icon}</span>
        </div>
        <div className={chartStyles.statBody}>
            <span className={chartStyles.statValue}>{value}</span>
            {subtext && <span className={chartStyles.statSubtext}>{subtext}</span>}
        </div>
    </div>
);

function AdminSearchStats() {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState({
        totalCount: 0,
        uniqueCount: 0,
        hotKeyword: 'Chưa có',
        hotKeywordCount: 0,
        recentSearches: []
    });
    
    const [lineData, setLineData] = useState(null);
    const [barData, setBarData] = useState(null);

    // State cho ẩn/hiện cột
    const [visibleColumns, setVisibleColumns] = useState(() => {
        const saved = localStorage.getItem('admin_search_stats_columns');
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error("Lỗi parse visibleColumns từ localStorage:", e);
            }
        }
        return {
            createdAt: true,
            query: true,
            category: true,
            userName: true
        };
    });

    useEffect(() => {
        localStorage.setItem('admin_search_stats_columns', JSON.stringify(visibleColumns));
    }, [visibleColumns]);

    const [showColumnDropdown, setShowColumnDropdown] = useState(false);
    const dropdownRef = useRef(null);

    // State cho bộ lọc từng cột
    const [colFilters, setColFilters] = useState({
        createdAt: '',
        query: '',
        category: '',
        userName: ''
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
        const fetchStats = async () => {
            setLoading(true);
            try {
                const res = await getSearchStats();
                
                const topKeywordInfo = res.topKeywords && res.topKeywords.length > 0
                    ? res.topKeywords[0]
                    : { keyword: 'Không có', count: 0 };

                setData({
                    totalCount: res.totalCount || 0,
                    uniqueCount: res.uniqueCount || 0,
                    hotKeyword: topKeywordInfo.keyword,
                    hotKeywordCount: topKeywordInfo.count,
                    recentSearches: res.recentSearches || []
                });

                // 1. Line Chart: Lượng tìm kiếm 7 ngày qua
                if (res.dailyGrowth) {
                    setLineData({
                        labels: res.dailyGrowth.labels,
                        datasets: [{
                            label: 'Lượt tìm kiếm',
                            data: res.dailyGrowth.data,
                            borderColor: '#ffba00',
                            backgroundColor: 'rgba(255, 186, 0, 0.1)',
                            tension: 0.4,
                            fill: true
                        }]
                    });
                }

                // 2. Bar Chart: Top 10 từ khóa tìm kiếm nhiều nhất
                if (res.topKeywords) {
                    setBarData({
                        labels: res.topKeywords.map(k => k.keyword),
                        datasets: [{
                            label: 'Số lần tìm kiếm',
                            data: res.topKeywords.map(k => k.count),
                            backgroundColor: '#007bff',
                            borderRadius: 6
                        }]
                    });
                }

            } catch (error) {
                console.error("Lỗi lấy thống kê tìm kiếm:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, []);

    // Format thời gian hiển thị
    const formatSearchTime = (timestamp) => {
        if (!timestamp) return 'Không rõ';
        const d = new Date(timestamp);
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        return `${hours}:${minutes} ${day}/${month}/${year}`;
    };

    // Tính toán tỷ lệ tìm kiếm của khách vãng lai và thành viên
    const searchMetrics = useMemo(() => {
        const total = data.recentSearches.length;
        let guestCount = 0;
        let memberCount = 0;
        
        data.recentSearches.forEach(s => {
            if (s.userName === 'Khách vãng lai') {
                guestCount++;
            } else {
                memberCount++;
            }
        });
        
        const guestRatio = total > 0 ? ((guestCount / total) * 100).toFixed(1) : 0;
        const memberRatio = total > 0 ? ((memberCount / total) * 100).toFixed(1) : 0;
        
        return {
            guestCount,
            memberCount,
            guestRatio,
            memberRatio
        };
    }, [data.recentSearches]);

    const guestMemberDoughnutData = useMemo(() => {
        return {
            labels: ['Khách vãng lai', 'Thành viên'],
            datasets: [{
                data: [searchMetrics.guestCount, searchMetrics.memberCount],
                backgroundColor: ['#6c757d', '#007bff'],
                borderColor: '#ffffff',
                borderWidth: 2
            }]
        };
    }, [searchMetrics]);

    // Lọc lịch sử tìm kiếm theo từng cột
    const filteredSearches = useMemo(() => {
        let result = data.recentSearches || [];
        if (colFilters.createdAt) {
            result = result.filter(s => {
                const formattedTime = formatSearchTime(s.createdAt);
                return formattedTime.toLowerCase().includes(colFilters.createdAt.toLowerCase());
            });
        }
        if (colFilters.query) {
            result = result.filter(s => (s.query || '').toLowerCase().includes(colFilters.query.toLowerCase()));
        }
        if (colFilters.category) {
            result = result.filter(s => {
                const catVal = s.category || 'Tất cả';
                return catVal === colFilters.category;
            });
        }
        if (colFilters.userName) {
            result = result.filter(s => (s.userName || '').toLowerCase().includes(colFilters.userName.toLowerCase()));
        }
        return result;
    }, [data.recentSearches, colFilters]);

    // Lấy danh sách các category duy nhất để hiển thị trong select filter
    const uniqueCategories = useMemo(() => {
        const cats = (data.recentSearches || []).map(s => s.category || 'Tất cả');
        return Array.from(new Set(cats));
    }, [data.recentSearches]);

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

    if (loading) return <div className={styles.loading}>Đang tải thống kê tìm kiếm hệ thống...</div>;


    return (
        <div className={styles.searchStats}>
            <h1>Thống Kê Tìm Kiếm</h1>

            {/* STAT CARDS */}
            <div className={chartStyles.statsGrid}>
                <StatCard 
                    title="Tổng Lượt Tìm Kiếm" 
                    value={data.totalCount.toLocaleString()} 
                    icon={<FaSearch />} 
                    color="#ffc107" 
                    subtext="Lượt query tìm kiếm"
                />
                <StatCard 
                    title="Từ Khóa Hot Nhất" 
                    value={data.hotKeyword} 
                    icon={<FaHashtag />} 
                    color="#206bc4" 
                    subtext={`Xuất hiện: ${data.hotKeywordCount} lần`}
                />
                <StatCard 
                    title="Từ Khóa Độc Nhất" 
                    value={data.uniqueCount.toLocaleString()} 
                    icon={<FaChartLine />} 
                    color="#2fb344" 
                    subtext="Từ khóa không trùng lặp"
                />
                <StatCard 
                    title="Tỷ lệ khách vãng lai" 
                    value={`${searchMetrics.guestRatio}%`} 
                    icon={<FaUsers />} 
                    color="#e83e8c" 
                    subtext={`Khách: ${searchMetrics.guestCount} | TV: ${searchMetrics.memberCount}`}
                />
            </div>

            {/* CHARTS */}
            <div className={chartStyles.dashboardCharts} style={{ marginBottom: '35px' }}>
                <div className={chartStyles.chartCard} style={{ flex: 1.5 }}>
                    <h3 className={chartStyles.chartTitle}>
                        <FaChartLine style={{ color: '#ffba00', marginRight: '8px' }} /> 
                        Lượng tìm kiếm trong 7 ngày qua
                    </h3>
                    <div className={chartStyles.chartContainer} style={{ height: '300px' }}>
                        {lineData && <Line 
                            data={lineData} 
                            options={{ 
                                responsive: true, 
                                maintainAspectRatio: false,
                                plugins: { legend: { display: false } }
                            }} 
                        />}
                    </div>
                </div>
                <div className={chartStyles.chartCard} style={{ flex: 1 }}>
                    <h3 className={chartStyles.chartTitle}>
                        <FaChartPie style={{ color: '#e83e8c', marginRight: '8px' }} /> 
                        Tỉ lệ nguồn tìm kiếm
                    </h3>
                    <div className={chartStyles.chartContainer} style={{ height: '300px' }}>
                        <Doughnut 
                            data={guestMemberDoughnutData} 
                            options={{ 
                                responsive: true, 
                                maintainAspectRatio: false,
                                plugins: {
                                    legend: {
                                        position: 'bottom'
                                    }
                                }
                            }} 
                        />
                    </div>
                </div>
            </div>

            <div className={chartStyles.dashboardCharts} style={{ marginBottom: '35px', gridTemplateColumns: '1fr' }}>
                <div className={chartStyles.chartCard}>
                    <h3 className={chartStyles.chartTitle}>
                        <FaSearch style={{ color: '#007bff', marginRight: '8px' }} /> 
                        Top 10 từ khóa tìm kiếm nhiều nhất
                    </h3>
                    <div className={chartStyles.chartContainer} style={{ height: '320px' }}>
                        {barData && <Bar 
                            data={barData} 
                            options={{ 
                                responsive: true, 
                                maintainAspectRatio: false,
                                plugins: { legend: { display: false } }
                            }} 
                        />}
                    </div>
                </div>
            </div>

            {/* RECENT SEARCHES TABLE */}
            <div className={styles.tableSection}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '2px solid #ecf0f1', paddingBottom: '12px', flexWrap: 'wrap', gap: '15px' }}>
                    <h3 style={{ margin: 0, border: 'none', padding: 0 }}><FaHistory /> Hoạt động tìm kiếm gần đây ({filteredSearches.length})</h3>
                    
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
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('createdAt')}>
                                    <input type="checkbox" checked={visibleColumns.createdAt} readOnly />
                                    <span>Thời gian</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('query')}>
                                    <input type="checkbox" checked={visibleColumns.query} readOnly />
                                    <span>Từ khóa</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('category')}>
                                    <input type="checkbox" checked={visibleColumns.category} readOnly />
                                    <span>Bộ lọc danh mục</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('userName')}>
                                    <input type="checkbox" checked={visibleColumns.userName} readOnly />
                                    <span>Người tìm kiếm</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className={styles.tableContainer}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                {visibleColumns.createdAt && <th>Thời gian</th>}
                                {visibleColumns.query && <th>Từ khóa</th>}
                                {visibleColumns.category && <th>Bộ lọc danh mục</th>}
                                {visibleColumns.userName && <th>Người tìm kiếm</th>}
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
                                        />
                                    </td>
                                )}
                                {visibleColumns.query && (
                                    <td>
                                        <input 
                                            type="text" 
                                            placeholder="Lọc từ khóa..." 
                                            value={colFilters.query} 
                                            onChange={e => setColFilters({ ...colFilters, query: e.target.value })}
                                            className={styles.colFilterInput}
                                        />
                                    </td>
                                )}
                                {visibleColumns.category && (
                                    <td>
                                        <select
                                            value={colFilters.category}
                                            onChange={e => setColFilters({ ...colFilters, category: e.target.value })}
                                            className={styles.colFilterSelect}
                                        >
                                            <option value="">Tất cả</option>
                                            {uniqueCategories.map((cat, i) => (
                                                <option key={i} value={cat}>{cat}</option>
                                            ))}
                                        </select>
                                    </td>
                                )}
                                {visibleColumns.userName && (
                                    <td>
                                        <input 
                                            type="text" 
                                            placeholder="Lọc người tìm..." 
                                            value={colFilters.userName} 
                                            onChange={e => setColFilters({ ...colFilters, userName: e.target.value })}
                                            className={styles.colFilterInput}
                                        />
                                    </td>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredSearches.length > 0 ? (
                                filteredSearches.map((s, idx) => (
                                    <tr key={s.id || idx}>
                                        {visibleColumns.createdAt && <td>{formatSearchTime(s.createdAt)}</td>}
                                        {visibleColumns.query && <td style={{ fontWeight: 'bold', color: '#2c3e50' }}>"{s.query}"</td>}
                                        {visibleColumns.category && (
                                            <td>
                                                {s.category !== 'Tất cả' ? (
                                                    <span className={styles.categoryTag}>{s.category}</span>
                                                ) : (
                                                    <span style={{ color: '#aaa', fontStyle: 'italic' }}>Không lọc</span>
                                                )}
                                            </td>
                                        )}
                                        {visibleColumns.userName && (
                                            <td>
                                                {s.userName !== 'Khách vãng lai' ? (
                                                    <span className={styles.userBadge}>{s.userName}</span>
                                                ) : (
                                                    <span className={styles.guestBadge}>{s.userName}</span>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={Object.values(visibleColumns).filter(Boolean).length} style={{ textAlign: 'center', padding: '20px', color: '#999' }}>
                                        Chưa ghi nhận lịch sử tìm kiếm nào khớp với bộ lọc.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default AdminSearchStats;
