import { useState, useEffect, useMemo, useRef } from 'react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../../firebase/config';
import styles from './AdminPages.module.css';
import { Link } from 'react-router-dom';
import { FaSlidersH, FaCalendarAlt, FaFilter, FaChartBar, FaChartLine, FaExchangeAlt, FaCoins, FaArrowUp, FaArrowDown, FaPercent } from 'react-icons/fa';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

// Đăng ký các thành phần cho ChartJS
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

// Hàm tính dự báo doanh thu sử dụng hồi quy tuyến tính giống backend
const calcForecast = (transactions) => {
    const now = new Date();
    
    // 1. Gom nhóm doanh thu 6 tháng qua (giống backend)
    const months = [];
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthKey = `${d.getMonth() + 1}/${d.getFullYear()}`;
        months.push(monthKey);
        monthlyData.push(0);
    }

    transactions.forEach(t => {
        if (!t.createdAt) return;
        let date;
        if (t.createdAt.toDate) {
            date = t.createdAt.toDate();
        } else if (t.createdAt._seconds) {
            date = new Date(t.createdAt._seconds * 1000);
        } else {
            date = new Date(t.createdAt);
        }
        
        const itemMonthKey = `${date.getMonth() + 1}/${date.getFullYear()}`;
        const index = months.indexOf(itemMonthKey);
        if (index !== -1) {
            monthlyData[index] += (t.amount || 0);
        }
    });

    // 2. Chạy hồi quy tuyến tính giống backend forecastRevenue
    const n = monthlyData.length;
    let forecastNextMonth = 0;
    let growthRate = 0;

    if (n >= 2) {
        const x = Array.from({ length: n }, (_, i) => i);
        const y = monthlyData;

        const meanX = x.reduce((sum, val) => sum + val, 0) / n;
        const meanY = y.reduce((sum, val) => sum + val, 0) / n;

        let num = 0;
        let den = 0;
        for (let i = 0; i < n; i++) {
            num += (x[i] - meanX) * (y[i] - meanY);
            den += (x[i] - meanX) ** 2;
        }

        const slope = den === 0 ? 0 : num / den;
        const intercept = meanY - slope * meanX;

        // Dự báo tháng tiếp theo (x = n)
        const predicted = slope * n + intercept;
        forecastNextMonth = Math.max(0, Math.round(predicted));
    } else {
        forecastNextMonth = n === 1 ? monthlyData[0] : 0;
    }

    // Doanh thu thực tế tháng trước (index 4) và tháng này (index 5)
    const revenueLastMonth = monthlyData[4] || 0;
    const revenueThisMonth = monthlyData[5] || 0;

    // Chiếu tháng này (projected): Ước tính cả tháng theo tốc độ hiện tại
    const dayOfMonth = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const projectedThisMonth = dayOfMonth > 0 ? Math.round(revenueThisMonth / dayOfMonth * daysInMonth) : 0;

    // Tốc độ tăng trưởng dự báo tháng tới so với tháng trước
    growthRate = revenueLastMonth > 0 ? (forecastNextMonth - revenueLastMonth) / revenueLastMonth : 0;

    return {
        revenueLastMonth,
        revenueThisMonth,
        projectedThisMonth,
        forecastNextMonth,
        growthRate,
        daysElapsed: dayOfMonth,
        daysInMonth
    };
};

function AdminRevenue() {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all'); // 'all', 'upgrade_vip', 'boost_post' 
    const [timeFilter, setTimeFilter] = useState('all'); // 'all', 'week', 'month', 'quarter', 'year', 'custom'
    const [customStartDate, setCustomStartDate] = useState('');
    const [customEndDate, setCustomEndDate] = useState('');
    const [chartType, setChartType] = useState('stacked_bar'); // 'stacked_bar', 'grouped_bar', 'line', 'area'

    // State cho ẩn/hiện cột
    const [visibleColumns, setVisibleColumns] = useState(() => {
        const saved = localStorage.getItem('admin_revenue_columns');
        if (saved) {
            try {
                return JSON.parse(saved);
            } catch (e) {
                console.error("Lỗi parse visibleColumns từ localStorage:", e);
            }
        }
        return {
            createdAt: true,
            id: true,
            userId: true,
            type: true,
            details: true,
            amount: true
        };
    });

    useEffect(() => {
        localStorage.setItem('admin_revenue_columns', JSON.stringify(visibleColumns));
    }, [visibleColumns]);

    const [showColumnDropdown, setShowColumnDropdown] = useState(false);
    const dropdownRef = useRef(null);

    // State cho bộ lọc từng cột
    const [colFilters, setColFilters] = useState({
        createdAt: '',
        id: '',
        userId: '',
        type: '',
        details: '',
        amount: ''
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
        const fetchTransactions = async () => {
            setLoading(true);
            try {
                const transRef = collection(db, 'transactions');
                const q = query(transRef, orderBy('createdAt', 'desc'));
                const snapshot = await getDocs(q);
                setTransactions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
            } catch (error) {
                console.error("Lỗi khi tải giao dịch:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchTransactions();
    }, []);

    // --- CẬP NHẬT LOGIC LỌC: Dùng startsWith cho VIP ---
    // --- LỌC DOANH THU THEO THỜI GIAN ---
    const timeFilteredTrans = useMemo(() => {
        return transactions.filter(t => {
            let tDate;
            if (t.createdAt?.toDate) {
                tDate = t.createdAt.toDate();
            } else {
                tDate = new Date(t.createdAt);
            }

            if (timeFilter === 'custom') {
                if (customStartDate) {
                    const start = new Date(customStartDate);
                    start.setHours(0, 0, 0, 0);
                    if (tDate < start) return false;
                }
                if (customEndDate) {
                    const end = new Date(customEndDate);
                    end.setHours(23, 59, 59, 999);
                    if (tDate > end) return false;
                }
                return true;
            }
            
            if (timeFilter === 'all') return true;
            
            const now = new Date();
            const diffDays = (now.getTime() - tDate.getTime()) / (1000 * 60 * 60 * 24);
            
            if (timeFilter === 'week') return diffDays <= 7;
            if (timeFilter === 'month') return diffDays <= 30;
            if (timeFilter === 'quarter') return diffDays <= 90;
            if (timeFilter === 'year') return diffDays <= 365;
            
            return true;
        });
    }, [transactions, timeFilter, customStartDate, customEndDate]);

    // --- CẬP NHẬT LOGIC LỌC: Dùng startsWith cho VIP & Lọc theo từng cột ---
    const filteredTransactions = useMemo(() => {
        let result = timeFilteredTrans;
        
        // Lọc theo loại giao dịch
        if (filter !== 'all') {
            if (filter === 'upgrade_vip') {
                result = result.filter(t => t.type.startsWith('upgrade_vip'));
            } else {
                result = result.filter(t => t.type === filter);
            }
        }

        // Lọc theo từng cột
        if (colFilters.createdAt) {
            result = result.filter(t => formatDate(t.createdAt).toLowerCase().includes(colFilters.createdAt.toLowerCase()));
        }
        if (colFilters.id) {
            result = result.filter(t => 
                t.id?.toLowerCase().includes(colFilters.id.toLowerCase()) || 
                (t.paymentSessionId || '').toLowerCase().includes(colFilters.id.toLowerCase())
            );
        }
        if (colFilters.userId) {
            result = result.filter(t => t.userId?.toLowerCase().includes(colFilters.userId.toLowerCase()));
        }
        if (colFilters.type) {
            result = result.filter(t => {
                const typeStr = t.type.startsWith('upgrade_vip') ? 'upgrade_vip' : 'boost_post';
                return typeStr === colFilters.type;
            });
        }
        if (colFilters.details) {
            result = result.filter(t => {
                const detailStr = t.type === 'boost_post' ? String(t.relatedId) : getVipPackageDetails(t.type);
                return detailStr.toLowerCase().includes(colFilters.details.toLowerCase());
            });
        }
        if (colFilters.amount) {
            result = result.filter(t => String(t.amount || '').includes(colFilters.amount));
        }

        return result;
    }, [timeFilteredTrans, filter, colFilters]);

    // Giữ nguyên tổng doanh thu đã lọc
    const totalRevenueFiltered = useMemo(() => {
        return filteredTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
    }, [filteredTransactions]);

    // --- CẬP NHẬT LOGIC TÍNH DOANH THU VIP: Theo thời gian đã lọc ---
    const vipRevenue = useMemo(() => 
        timeFilteredTrans
            .filter(t => t.type.startsWith('upgrade_vip')) // Dùng startsWith để tính tổng tất cả các gói VIP
            .reduce((sum, t) => sum + (t.amount || 0), 0)
    , [timeFilteredTrans]);
    
    // Logic tính boostRevenue theo thời gian đã lọc
    const boostRevenue = useMemo(() => 
        timeFilteredTrans.filter(t => t.type === 'boost_post').reduce((sum, t) => sum + (t.amount || 0), 0)
    , [timeFilteredTrans]);

    // Tính toán các chỉ số TMĐT nâng cao
    const ecomStats = useMemo(() => {
        const count = filteredTransactions.length;
        const total = totalRevenueFiltered;
        const aov = count > 0 ? Math.round(total / count) : 0;
        const max = count > 0 ? Math.max(...filteredTransactions.map(t => t.amount || 0)) : 0;
        
        return {
            count,
            aov,
            max
        };
    }, [filteredTransactions, totalRevenueFiltered]);

    // Gom nhóm dữ liệu và cấu hình cho biểu đồ doanh thu (Xu hướng)
    const chartData = useMemo(() => {
        const vipDataMap = {};
        const boostDataMap = {};
        const labels = [];
        const now = new Date();
        
        let isDaily = true;
        let startPoint = new Date();
        let endPoint = new Date();
        
        if (timeFilter === 'week') {
            startPoint.setDate(now.getDate() - 6);
            isDaily = true;
        } else if (timeFilter === 'month') {
            startPoint.setDate(now.getDate() - 29);
            isDaily = true;
        } else if (timeFilter === 'quarter') {
            startPoint.setDate(now.getDate() - 89);
            isDaily = true;
        } else if (timeFilter === 'year') {
            startPoint = new Date(now.getFullYear(), now.getMonth() - 11, 1);
            isDaily = false;
        } else if (timeFilter === 'custom') {
            const start = customStartDate ? new Date(customStartDate) : null;
            const end = customEndDate ? new Date(customEndDate) : now;
            
            if (start) {
                startPoint = new Date(start);
            } else {
                if (timeFilteredTrans.length > 0) {
                    const dates = timeFilteredTrans.map(t => t.createdAt?.toDate ? t.createdAt.toDate() : new Date(t.createdAt));
                    startPoint = new Date(Math.min(...dates));
                } else {
                    startPoint.setDate(now.getDate() - 29);
                }
            }
            
            endPoint = new Date(end);
            
            const diffDays = Math.ceil(Math.abs(endPoint - startPoint) / (1000 * 60 * 60 * 24));
            isDaily = diffDays <= 90;
        } else {
            // 'all'
            isDaily = false;
            if (timeFilteredTrans.length > 0) {
                const dates = timeFilteredTrans.map(t => t.createdAt?.toDate ? t.createdAt.toDate() : new Date(t.createdAt));
                startPoint = new Date(Math.min(...dates));
            } else {
                startPoint = new Date(now.getFullYear(), now.getMonth() - 11, 1);
            }
            endPoint = now;
        }
        
        // Thiết lập các điểm dữ liệu bằng 0 cho toàn bộ nhãn thời gian trong khoảng lọc
        if (isDaily) {
            let current = new Date(startPoint.getFullYear(), startPoint.getMonth(), startPoint.getDate());
            const end = new Date(endPoint.getFullYear(), endPoint.getMonth(), endPoint.getDate());
            
            let limit = 0;
            while (current <= end && limit < 366) {
                const dateStr = current.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
                labels.push(dateStr);
                vipDataMap[dateStr] = 0;
                boostDataMap[dateStr] = 0;
                current.setDate(current.getDate() + 1);
                limit++;
            }
            
            timeFilteredTrans.forEach(t => {
                let tDate;
                if (t.createdAt?.toDate) {
                    tDate = t.createdAt.toDate();
                } else {
                    tDate = new Date(t.createdAt);
                }
                const dateStr = tDate.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
                if (vipDataMap[dateStr] !== undefined) {
                    if (t.type.startsWith('upgrade_vip')) {
                        vipDataMap[dateStr] += (t.amount || 0);
                    } else if (t.type === 'boost_post') {
                        boostDataMap[dateStr] += (t.amount || 0);
                    }
                }
            });
        } else {
            // Gom theo tháng
            let current = new Date(startPoint.getFullYear(), startPoint.getMonth(), 1);
            const end = new Date(endPoint.getFullYear(), endPoint.getMonth(), 1);
            
            let limit = 0;
            while (current <= end && limit < 120) {
                const monthStr = current.toLocaleDateString('vi-VN', { month: '2-digit', year: 'numeric' });
                labels.push(monthStr);
                vipDataMap[monthStr] = 0;
                boostDataMap[monthStr] = 0;
                current.setMonth(current.getMonth() + 1);
                limit++;
            }
            
            timeFilteredTrans.forEach(t => {
                let tDate;
                if (t.createdAt?.toDate) {
                    tDate = t.createdAt.toDate();
                } else {
                    tDate = new Date(t.createdAt);
                }
                const monthStr = tDate.toLocaleDateString('vi-VN', { month: '2-digit', year: 'numeric' });
                if (vipDataMap[monthStr] !== undefined) {
                    if (t.type.startsWith('upgrade_vip')) {
                        vipDataMap[monthStr] += (t.amount || 0);
                    } else if (t.type === 'boost_post') {
                        boostDataMap[monthStr] += (t.amount || 0);
                    }
                }
            });
        }
        
        const isArea = chartType === 'area';
        const isLine = chartType === 'line';
        
        return {
            labels,
            datasets: [
                {
                    label: 'Nâng cấp VIP',
                    data: labels.map(l => vipDataMap[l] || 0),
                    backgroundColor: isArea 
                        ? 'rgba(255, 193, 7, 0.15)' 
                        : isLine ? 'transparent' : 'rgba(255, 193, 7, 0.65)',
                    borderColor: 'rgba(255, 193, 7, 1)',
                    borderWidth: isArea || isLine ? 3 : 2,
                    fill: isArea,
                    tension: 0.4,
                    pointBackgroundColor: 'rgba(255, 193, 7, 1)',
                    pointHoverBackgroundColor: '#ffffff',
                    pointHoverBorderColor: 'rgba(255, 193, 7, 1)',
                    pointHoverBorderWidth: 2,
                    pointRadius: labels.length > 31 ? 0 : 4,
                    pointHoverRadius: 6,
                },
                {
                    label: 'Đẩy tin',
                    data: labels.map(l => boostDataMap[l] || 0),
                    backgroundColor: isArea 
                        ? 'rgba(23, 162, 184, 0.15)' 
                        : isLine ? 'transparent' : 'rgba(23, 162, 184, 0.65)',
                    borderColor: 'rgba(23, 162, 184, 1)',
                    borderWidth: isArea || isLine ? 3 : 2,
                    fill: isArea,
                    tension: 0.4,
                    pointBackgroundColor: 'rgba(23, 162, 184, 1)',
                    pointHoverBackgroundColor: '#ffffff',
                    pointHoverBorderColor: 'rgba(23, 162, 184, 1)',
                    pointHoverBorderWidth: 2,
                    pointRadius: labels.length > 31 ? 0 : 4,
                    pointHoverRadius: 6,
                }
            ]
        };
    }, [timeFilteredTrans, timeFilter, customStartDate, customEndDate, chartType]);

    // Gom nhóm dữ liệu cho biểu đồ tròn (Doughnut Chart) cơ cấu doanh thu
    const doughnutData = useMemo(() => {
        let boostAmount = 0;
        let vip1mAmount = 0;
        let vip3mAmount = 0;
        let vip6mAmount = 0;
        let vip12mAmount = 0;
        let otherVipAmount = 0;

        timeFilteredTrans.forEach(t => {
            if (t.type === 'boost_post') {
                boostAmount += (t.amount || 0);
            } else if (t.type.startsWith('upgrade_vip:')) {
                const packageId = t.type.split(':')[1];
                if (packageId === 'vip_1m') vip1mAmount += (t.amount || 0);
                else if (packageId === 'vip_3m') vip3mAmount += (t.amount || 0);
                else if (packageId === 'vip_6m') vip6mAmount += (t.amount || 0);
                else if (packageId === 'vip_12m') vip12mAmount += (t.amount || 0);
                else otherVipAmount += (t.amount || 0);
            } else if (t.type.startsWith('upgrade_vip')) {
                otherVipAmount += (t.amount || 0);
            }
        });

        const labels = ['Đẩy tin', 'VIP 1 Tháng', 'VIP 3 Tháng', 'VIP 6 Tháng', 'VIP 12 Tháng'];
        const data = [boostAmount, vip1mAmount, vip3mAmount, vip6mAmount, vip12mAmount];
        
        if (otherVipAmount > 0) {
            labels.push('VIP Khác');
            data.push(otherVipAmount);
        }

        return {
            labels,
            datasets: [
                {
                    data,
                    backgroundColor: [
                        '#17a2b8', // Xanh ngọc - Đẩy tin
                        '#ffc107', // Vàng - VIP 1m
                        '#fd7e14', // Cam - VIP 3m
                        '#e83e8c', // Hồng - VIP 6m
                        '#28a745', // Xanh lá - VIP 12m
                        '#6c757d'  // Xám - VIP Khác
                    ],
                    borderColor: '#ffffff',
                    borderWidth: 2,
                }
            ]
        };
    }, [timeFilteredTrans]);

    const chartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
                labels: {
                    font: {
                        family: 'Inter, sans-serif',
                        size: 11,
                        weight: '500'
                    },
                    color: '#475569'
                }
            },
            tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                titleFont: {
                    family: 'Inter, sans-serif',
                    size: 12,
                    weight: '600'
                },
                bodyFont: {
                    family: 'Inter, sans-serif',
                    size: 12
                },
                padding: 12,
                cornerRadius: 8,
                callbacks: {
                    label: function(context) {
                        let label = context.dataset.label || '';
                        if (label) {
                            label += ': ';
                        }
                        if (context.parsed.y !== null) {
                            label += new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(context.parsed.y);
                        }
                        return label;
                    }
                }
            }
        },
        scales: {
            x: {
                stacked: chartType === 'stacked_bar',
                grid: {
                    display: false
                },
                ticks: {
                    font: {
                        family: 'Inter, sans-serif',
                        size: 10
                    },
                    color: '#64748b',
                    autoSkip: true,
                    maxTicksLimit: 15
                }
            },
            y: {
                stacked: chartType === 'stacked_bar',
                grid: {
                    color: '#f1f5f9'
                },
                ticks: {
                    font: {
                        family: 'Inter, sans-serif',
                        size: 10
                    },
                    color: '#64748b',
                    callback: function(value) {
                        if (value >= 1e6) {
                            return (value / 1e6).toFixed(1) + ' Tr';
                        }
                        if (value >= 1e3) {
                            return (value / 1e3).toFixed(0) + ' K';
                        }
                        return value;
                    }
                }
            }
        }
    }), [chartType]);

    const doughnutOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'right',
                labels: {
                    font: {
                        family: 'Inter, sans-serif',
                        size: 11
                    },
                    boxWidth: 12,
                    color: '#475569'
                }
            },
            tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                titleFont: {
                    family: 'Inter, sans-serif',
                    size: 12,
                    weight: '600'
                },
                bodyFont: {
                    family: 'Inter, sans-serif',
                    size: 12
                },
                padding: 10,
                callbacks: {
                    label: function(context) {
                        const label = context.label || '';
                        const value = context.parsed || 0;
                        const total = context.dataset.data.reduce((sum, val) => sum + val, 0);
                        const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                        return ` ${label}: ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)} (${percentage}%)`;
                    }
                }
            }
        },
        cutout: '60%' // Đồ thị dạng donut rỗng giữa hiện đại
    }), []);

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

    const formatDate = (timestamp) => timestamp?.toDate().toLocaleString('vi-VN') || 'N/A';

    // --- THÊM HÀM CHI TIẾT GÓI VIP ---
    const getVipPackageDetails = (type) => {
        if (!type || !type.startsWith('upgrade_vip:')) return 'Nâng cấp tài khoản';
        // Phân tích chuỗi 'upgrade_vip:vip_1m' -> 'vip_1m'
        const packageId = type.split(':')[1];
        switch (packageId) {
            case 'vip_1m': return 'Nâng cấp VIP (Gói 1 Tháng)';
            case 'vip_3m': return 'Nâng cấp VIP (Gói 3 Tháng)';
            case 'vip_6m': return 'Nâng cấp VIP (Gói 6 Tháng)';
            case 'vip_12m': return 'Nâng cấp VIP (Gói 1 Năm)';
            default: return 'Nâng cấp tài khoản VIP';
        }
    };

    if (loading) return <div>Đang tải dữ liệu doanh thu...</div>;

    return (
        <div className={styles.adminPage}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
                <h1 style={{ margin: 0 }}>Quản lý doanh thu 💰</h1>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    {/* Bộ lọc loại giao dịch */}
                    <div className={styles.filterGroup}>
                        <FaFilter />
                        <select value={filter} onChange={e => setFilter(e.target.value)} className={styles.filterSelect}>
                            <option value="all">Tất cả giao dịch</option>
                            <option value="upgrade_vip">Nâng cấp VIP</option>
                            <option value="boost_post">Đẩy tin</option>
                        </select>
                    </div>

                    {/* Bộ lọc thời gian mở rộng */}
                    <div className={styles.filterGroup}>
                        <FaCalendarAlt style={{ color: '#ffba00' }} />
                        <select value={timeFilter} onChange={e => setTimeFilter(e.target.value)} className={styles.filterSelect}>
                            <option value="all">Toàn bộ thời gian</option>
                            <option value="week">7 ngày qua</option>
                            <option value="month">30 ngày qua</option>
                            <option value="quarter">90 ngày qua</option>
                            <option value="year">365 ngày qua</option>
                            <option value="custom">Tùy chọn khoảng ngày</option>
                        </select>
                    </div>

                    {/* Lọc khoảng ngày tùy chọn */}
                    {timeFilter === 'custom' && (
                        <div className={styles.customDateWrapper} style={{ display: 'flex', gap: '10px', alignItems: 'center', padding: '4px 10px', borderRadius: '6px', backgroundColor: '#f8fafc', border: '1px dashed #cbd5e1' }}>
                            <div className={styles.dateInputGroup} style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                                <label style={{ fontSize: '12px' }}>Từ:</label>
                                <input 
                                    type="date" 
                                    value={customStartDate} 
                                    onChange={e => setCustomStartDate(e.target.value)}
                                    className={styles.dateInput}
                                    style={{ padding: '4px 8px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                />
                            </div>
                            <div className={styles.dateInputGroup} style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                                <label style={{ fontSize: '12px' }}>Đến:</label>
                                <input 
                                    type="date" 
                                    value={customEndDate} 
                                    onChange={e => setCustomEndDate(e.target.value)}
                                    className={styles.dateInput}
                                    style={{ padding: '4px 8px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                                />
                            </div>
                        </div>
                    )}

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
                                    <span>Ngày giao dịch</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('id')}>
                                    <input type="checkbox" checked={visibleColumns.id} readOnly />
                                    <span>Mã GD / Phiên TT</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('userId')}>
                                    <input type="checkbox" checked={visibleColumns.userId} readOnly />
                                    <span>Người dùng (ID)</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('type')}>
                                    <input type="checkbox" checked={visibleColumns.type} readOnly />
                                    <span>Loại giao dịch</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('details')}>
                                    <input type="checkbox" checked={visibleColumns.details} readOnly />
                                    <span>Chi tiết</span>
                                </div>
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('amount')}>
                                    <input type="checkbox" checked={visibleColumns.amount} readOnly />
                                    <span>Số tiền</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            
            <div className={styles.revenueHeader} style={{ display: 'block', border: 'none', padding: 0, boxShadow: 'none', backgroundColor: 'transparent' }}>
                {/* --- THỐNG KÊ TỔNG QUAN - TABLER STYLE --- */}
                <div className={styles.statsGrid} style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                    <div className={styles.statCard}>
                        <div className={styles.cardStatusTop} style={{ backgroundColor: '#ffc107' }} />
                        <div className={styles.statHeader}>
                            <span className={styles.statTitle}>Tổng doanh thu ({timeFilter === 'all' ? 'Toàn bộ' : timeFilter === 'week' ? 'Tuần' : timeFilter === 'month' ? 'Tháng' : timeFilter === 'quarter' ? 'Quý' : 'Năm'})</span>
                            <span className={styles.statIcon} style={{ color: '#ffc107' }}><FaCoins /></span>
                        </div>
                        <div className={styles.statBody}>
                            <span className={styles.statValue}>{(vipRevenue + boostRevenue).toLocaleString()} đ</span>
                            <span className={styles.statSubtext}>Tổng từ các giao dịch đã lọc</span>
                        </div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.cardStatusTop} style={{ backgroundColor: '#f76707' }} />
                        <div className={styles.statHeader}>
                            <span className={styles.statTitle}>Từ nâng cấp VIP</span>
                            <span className={styles.statIcon} style={{ color: '#f76707' }}><FaArrowUp /></span>
                        </div>
                        <div className={styles.statBody}>
                            <span className={styles.statValue}>{vipRevenue.toLocaleString()} đ</span>
                            <span className={styles.statSubtext}>Chiếm {((vipRevenue / (vipRevenue + boostRevenue || 1)) * 100).toFixed(1)}% nguồn thu</span>
                        </div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.cardStatusTop} style={{ backgroundColor: '#17a2b8' }} />
                        <div className={styles.statHeader}>
                            <span className={styles.statTitle}>Từ đẩy tin</span>
                            <span className={styles.statIcon} style={{ color: '#17a2b8' }}><FaPercent /></span>
                        </div>
                        <div className={styles.statBody}>
                            <span className={styles.statValue}>{boostRevenue.toLocaleString()} đ</span>
                            <span className={styles.statSubtext}>Chiếm {((boostRevenue / (vipRevenue + boostRevenue || 1)) * 100).toFixed(1)}% nguồn thu</span>
                        </div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.cardStatusTop} style={{ backgroundColor: '#206bc4' }} />
                        <div className={styles.statHeader}>
                            <span className={styles.statTitle}>Số giao dịch (Volume)</span>
                            <span className={styles.statIcon} style={{ color: '#206bc4' }}><FaExchangeAlt /></span>
                        </div>
                        <div className={styles.statBody}>
                            <span className={styles.statValue}>{ecomStats.count}</span>
                            <span className={styles.statSubtext}>Đơn hàng phát sinh</span>
                        </div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.cardStatusTop} style={{ backgroundColor: '#2fb344' }} />
                        <div className={styles.statHeader}>
                            <span className={styles.statTitle}>Giá trị đơn TB (AOV)</span>
                            <span className={styles.statIcon} style={{ color: '#2fb344' }}><FaCoins /></span>
                        </div>
                        <div className={styles.statBody}>
                            <span className={styles.statValue}>{ecomStats.aov.toLocaleString()} đ</span>
                            <span className={styles.statSubtext}>Doanh thu trên mỗi đơn</span>
                        </div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.cardStatusTop} style={{ backgroundColor: '#e83e8c' }} />
                        <div className={styles.statHeader}>
                            <span className={styles.statTitle}>Giao dịch lớn nhất</span>
                            <span className={styles.statIcon} style={{ color: '#e83e8c' }}><FaArrowUp /></span>
                        </div>
                        <div className={styles.statBody}>
                            <span className={styles.statValue}>{ecomStats.max.toLocaleString()} đ</span>
                            <span className={styles.statSubtext}>Giá trị đơn hàng kỷ lục</span>
                        </div>
                    </div>
                </div>

                {/* --- DỰ BÁO DOANH THU --- */}
                {(() => {
                    const fc = calcForecast(transactions);
                    const growthPct = (fc.growthRate * 100).toFixed(1);
                    const isPositiveGrowth = fc.growthRate >= 0;
                    return (
                        <div style={{ marginBottom: '24px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                                <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: '#1d273b' }}>📈 Dự báo doanh thu</h3>
                                <span style={{ fontSize: '0.78rem', color: '#626976', fontStyle: 'italic' }}>Dự báo dựa trên xu hướng thực tế ({fc.daysElapsed}/{fc.daysInMonth} ngày tháng này)</span>
                            </div>
                            <div className={styles.statsGrid} style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                                <div className={styles.statCard}>
                                    <div className={styles.cardStatusTop} style={{ backgroundColor: '#626976' }} />
                                    <div className={styles.statHeader}>
                                        <span className={styles.statTitle}>Tháng trước</span>
                                        <span className={styles.statIcon} style={{ color: '#626976' }}><FaArrowDown /></span>
                                    </div>
                                    <div className={styles.statBody}>
                                        <span className={styles.statValue}>{fc.revenueLastMonth.toLocaleString()} đ</span>
                                        <span className={styles.statSubtext}>Doanh thu tháng qua (thực tế)</span>
                                    </div>
                                </div>
                                <div className={styles.statCard}>
                                    <div className={styles.cardStatusTop} style={{ backgroundColor: '#206bc4' }} />
                                    <div className={styles.statHeader}>
                                        <span className={styles.statTitle}>Tháng này (thực tế)</span>
                                        <span className={styles.statIcon} style={{ color: '#206bc4' }}><FaCoins /></span>
                                    </div>
                                    <div className={styles.statBody}>
                                        <span className={styles.statValue}>{fc.revenueThisMonth.toLocaleString()} đ</span>
                                        <span className={styles.statSubtext}>{fc.daysElapsed} ngày đầu tháng</span>
                                    </div>
                                </div>
                                <div className={styles.statCard}>
                                    <div className={styles.cardStatusTop} style={{ backgroundColor: '#ffc107' }} />
                                    <div className={styles.statHeader}>
                                        <span className={styles.statTitle}>Chiếu tháng này</span>
                                        <span className={styles.statIcon} style={{ color: '#ffc107' }}><FaChartBar /></span>
                                    </div>
                                    <div className={styles.statBody}>
                                        <span className={styles.statValue}>{fc.projectedThisMonth.toLocaleString()} đ</span>
                                        <span className={styles.statSubtext}>Ước tính cả tháng (theo tốc độ hiện tại)</span>
                                    </div>
                                </div>
                                <div className={styles.statCard} style={{ border: '1px solid rgba(47, 179, 68, 0.35)', background: 'rgba(47, 179, 68, 0.03)' }}>
                                    <div className={styles.cardStatusTop} style={{ backgroundColor: isPositiveGrowth ? '#2fb344' : '#d63939' }} />
                                    <div className={styles.statHeader}>
                                        <span className={styles.statTitle}>Dự báo tháng tới</span>
                                        <span className={styles.statIcon} style={{ color: isPositiveGrowth ? '#2fb344' : '#d63939' }}>
                                            {isPositiveGrowth ? <FaArrowUp /> : <FaArrowDown />}
                                        </span>
                                    </div>
                                    <div className={styles.statBody}>
                                        <span className={styles.statValue} style={{ color: isPositiveGrowth ? '#2fb344' : '#d63939' }}>
                                            {fc.forecastNextMonth.toLocaleString()} đ
                                        </span>
                                        <span className={styles.statSubtext}>
                                            {isPositiveGrowth ? '▲' : '▼'} {Math.abs(parseFloat(growthPct))}% so với tháng trước
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })()}

                {/* Khu vực Dashboard Biểu đồ */}
                <div className={styles.dashboardCharts}>
                    {/* Biểu đồ xu hướng (Bên trái) */}
                    <div className={styles.chartCard}>
                        <div className={styles.chartHeader}>
                            <h3 className={styles.chartTitle}>
                                <FaChartLine style={{ color: '#ffba00' }} /> Xu hướng doanh thu ({timeFilter === 'all' ? 'Toàn thời gian' : timeFilter === 'week' ? '7 ngày qua' : timeFilter === 'month' ? '30 ngày qua' : timeFilter === 'quarter' ? '90 ngày qua' : timeFilter === 'year' ? '365 ngày qua' : 'Khoảng ngày tùy chọn'})
                            </h3>
                            <div className={styles.chartToggleGroup}>
                                <button 
                                    className={`${styles.chartToggleBtn} ${chartType === 'stacked_bar' ? styles.chartToggleBtnActive : ''}`}
                                    onClick={() => setChartType('stacked_bar')}
                                    title="Biểu đồ cột chồng"
                                >
                                    Cột chồng
                                </button>
                                <button 
                                    className={`${styles.chartToggleBtn} ${chartType === 'grouped_bar' ? styles.chartToggleBtnActive : ''}`}
                                    onClick={() => setChartType('grouped_bar')}
                                    title="Biểu đồ cột nhóm"
                                >
                                    Cột nhóm
                                </button>
                                <button 
                                    className={`${styles.chartToggleBtn} ${chartType === 'line' ? styles.chartToggleBtnActive : ''}`}
                                    onClick={() => setChartType('line')}
                                    title="Biểu đồ đường"
                                >
                                    Đường
                                </button>
                                <button 
                                    className={`${styles.chartToggleBtn} ${chartType === 'area' ? styles.chartToggleBtnActive : ''}`}
                                    onClick={() => setChartType('area')}
                                    title="Biểu đồ miền"
                                >
                                    Miền
                                </button>
                            </div>
                        </div>
                        <div className={styles.chartContainer}>
                            {(chartType === 'stacked_bar' || chartType === 'grouped_bar') ? (
                                <Bar data={chartData} options={chartOptions} />
                            ) : (
                                <Line data={chartData} options={chartOptions} />
                            )}
                        </div>
                    </div>

                    {/* Biểu đồ tròn cơ cấu doanh thu (Bên phải) */}
                    <div className={styles.chartCard}>
                        <div className={styles.chartHeader}>
                            <h3 className={styles.chartTitle}>
                                <FaChartBar style={{ color: '#17a2b8' }} /> Cơ cấu nguồn thu
                            </h3>
                        </div>
                        <div className={styles.chartContainer}>
                            <Doughnut data={doughnutData} options={doughnutOptions} />
                        </div>
                    </div>
                </div>
            </div>

                <div className={styles.controlsHeader} style={{ justifyContent: 'flex-end', marginTop: '20px', marginBottom: '20px' }}>
                    <div className={styles.totalRevenue}>
                        Tổng doanh thu **(đang hiển thị)**: <span>{totalRevenueFiltered.toLocaleString()} VNĐ</span>
                    </div>
                </div>

            <div className={styles.tableContainer}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            {visibleColumns.createdAt && <th>Ngày giao dịch</th>}
                            {visibleColumns.id && <th>Mã GD / Phiên TT</th>}
                            {visibleColumns.userId && <th>Người dùng (ID)</th>}
                            {visibleColumns.type && <th>Loại giao dịch</th>}
                            {visibleColumns.details && <th>Chi tiết</th>}
                            {visibleColumns.amount && <th>Số tiền</th>}
                        </tr>
                        <tr className={styles.filterRow}>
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
                            {visibleColumns.id && (
                                <td>
                                    <input 
                                        type="text" 
                                        placeholder="Lọc mã..." 
                                        value={colFilters.id} 
                                        onChange={e => setColFilters({ ...colFilters, id: e.target.value })}
                                        className={styles.colFilterInput}
                                    />
                                </td>
                            )}
                            {visibleColumns.userId && (
                                <td>
                                    <input 
                                        type="text" 
                                        placeholder="Lọc người dùng..." 
                                        value={colFilters.userId} 
                                        onChange={e => setColFilters({ ...colFilters, userId: e.target.value })}
                                        className={styles.colFilterInput}
                                    />
                                </td>
                            )}
                            {visibleColumns.type && (
                                <td>
                                    <select 
                                        value={colFilters.type} 
                                        onChange={e => setColFilters({ ...colFilters, type: e.target.value })}
                                        className={styles.colFilterSelect}
                                    >
                                        <option value="">Tất cả</option>
                                        <option value="upgrade_vip">Nâng cấp VIP</option>
                                        <option value="boost_post">Đẩy tin</option>
                                    </select>
                                </td>
                            )}
                            {visibleColumns.details && (
                                <td>
                                    <input 
                                        type="text" 
                                        placeholder="Lọc chi tiết..." 
                                        value={colFilters.details} 
                                        onChange={e => setColFilters({ ...colFilters, details: e.target.value })}
                                        className={styles.colFilterInput}
                                    />
                                </td>
                            )}
                            {visibleColumns.amount && (
                                <td>
                                    <input 
                                        type="text" 
                                        placeholder="Lọc tiền..." 
                                        value={colFilters.amount} 
                                        onChange={e => setColFilters({ ...colFilters, amount: e.target.value })}
                                        className={styles.colFilterInput}
                                    />
                                </td>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {filteredTransactions.map(t => (
                            <tr key={t.id}>
                                {visibleColumns.createdAt && <td>{formatDate(t.createdAt)}</td>}
                                {visibleColumns.id && (
                                    <td>
                                        <small>GD: {t.id}</small><br/>
                                        <small>PTT: {t.paymentSessionId || 'N/A'}</small> 
                                    </td>
                                )}
                                {visibleColumns.userId && (
                                    <td>
                                        <Link to={`/user/${t.userId}`} target="_blank">{t.userId}</Link>
                                    </td>
                                )}
                                {visibleColumns.type && (
                                    <td>
                                        <span className={t.type.startsWith('upgrade_vip') ? styles.typeVip : styles.typeBoost}>
                                            {t.type.startsWith('upgrade_vip') ? 'NÂNG CẤP VIP' : 'ĐẨY TIN'}
                                        </span>
                                    </td>
                                )}
                                {visibleColumns.details && (
                                    <td>
                                        {t.type === 'boost_post' ? (
                                            <>Tin ID: <Link to={`/san-pham/${t.relatedId}`} target="_blank">{t.relatedId}</Link></>
                                        ) : (
                                            getVipPackageDetails(t.type)
                                        )}
                                    </td>
                                )}
                                {visibleColumns.amount && (
                                    <td style={{fontWeight: 'bold', color: '#28a745'}}>
                                        + {t.amount.toLocaleString()} VNĐ
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default AdminRevenue;