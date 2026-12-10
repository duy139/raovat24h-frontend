import { useState, useEffect } from 'react';
import { getDashboardStats } from '../../services/adminService';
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
import { Pie, Line, Bar } from 'react-chartjs-2'; 
import styles from './DashboardPage.module.css';
import { FaUsers, FaNewspaper, FaMoneyBillWave, FaCoins, FaPercent, FaArrowUp, FaArrowDown, FaChartBar, FaChartPie, FaBrain } from 'react-icons/fa'; 

// Đăng ký các thành phần biểu đồ
ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Filler);

// Thẻ thống kê chuẩn Tabler (card status top)
const StatCard = ({ title, value, icon, color, subtext, testId }) => (
    <div className={styles.statCard} data-testid={testId}>
        <div className={styles.cardStatusTop} style={{ backgroundColor: color }} />
        <div className={styles.statHeader}>
            <span className={styles.statTitle}>{title}</span>
            <span className={styles.statIcon} style={{ color: color }}>{icon}</span>
        </div>
        <div className={styles.statBody}>
            <span className={styles.statValue}>{value}</span>
            {subtext && <span className={styles.statSubtext}>{subtext}</span>}
        </div>
    </div>
);

function DashboardPage() {
    const [stats, setStats] = useState({ 
        userCount: 0, 
        postCount: 0, 
        totalRevenue: 0,
        arpu: 0,
        vipConvRate: 0,
        revenueMomGrowth: 0,
        revenueMomGrowthDirection: 'up',
        forecastR2: 0
    });
    const [loading, setLoading] = useState(true);
    
    // States cho các biểu đồ
    const [userLineData, setUserLineData] = useState(null);
    const [postLineData, setPostLineData] = useState(null);
    const [revenueLineData, setRevenueLineData] = useState(null); 
    const [catBarData, setCatBarData] = useState(null);
    const [pieData, setPieData] = useState(null);
    const [userPieData, setUserPieData] = useState(null); 

    // Các tùy chọn cấu hình đồ thị tối giản kiểu Tabler
    const cleanChartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { color: '#626976', font: { family: 'Inter', size: 11 } }
            },
            y: {
                grid: { color: 'rgba(4, 32, 69, 0.04)' },
                ticks: { color: '#626976', font: { family: 'Inter', size: 11 } }
            }
        }
    };

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const data = await getDashboardStats();

                // Tính ARPU
                const arpuVal = data.userCount > 0 ? Math.round(data.totalRevenue / data.userCount) : 0;
                // Tính VIP Conversion Rate
                const vipConvRateVal = data.userCount > 0 
                    ? ((data.userTypeCounts.vip / data.userCount) * 100).toFixed(1)
                    : 0;

                // Tính tăng trưởng doanh thu MoM
                let revGrowthRate = 0;
                let revGrowthDir = 'up';
                if (data.revenueGrowth && data.revenueGrowth.data && data.revenueGrowth.data.length >= 2) {
                    const len = data.revenueGrowth.data.length;
                    const curMonth = data.revenueGrowth.data[len - 1] || 0;
                    const prevMonth = data.revenueGrowth.data[len - 2] || 0;
                    if (prevMonth > 0) {
                        revGrowthRate = ((curMonth - prevMonth) / prevMonth * 100).toFixed(1);
                        revGrowthDir = curMonth >= prevMonth ? 'up' : 'down';
                    } else if (curMonth > 0) {
                        revGrowthRate = 100;
                        revGrowthDir = 'up';
                    }
                }

                setStats({ 
                    userCount: data.userCount, 
                    postCount: data.postCount,
                    totalRevenue: data.totalRevenue,
                    arpu: arpuVal,
                    vipConvRate: vipConvRateVal,
                    revenueMomGrowth: Math.abs(revGrowthRate),
                    revenueMomGrowthDirection: revGrowthDir,
                    forecastR2: data.revenueForecast?.r2 || 0
                });

                // 1. Biểu đồ đường Tăng trưởng User
                setUserLineData({
                    labels: data.userGrowth.labels,
                    datasets: [{
                        data: data.userGrowth.data,
                        borderColor: '#206bc4',
                        backgroundColor: 'rgba(32, 107, 196, 0.05)',
                        tension: 0.35,
                        fill: true,
                        pointRadius: 3
                    }]
                });

                // 2. Biểu đồ đường Tăng trưởng Tin đăng
                setPostLineData({
                    labels: data.postGrowth.labels,
                    datasets: [{
                        data: data.postGrowth.data,
                        borderColor: '#2fb344',
                        backgroundColor: 'rgba(47, 179, 68, 0.05)',
                        tension: 0.35,
                        fill: true,
                        pointRadius: 3
                    }]
                });

                // 3. Biểu đồ đường Tăng trưởng Doanh thu + Kết hợp Dự báo nét đứt
                if (data.revenueGrowth && data.revenueForecast) {
                    const histLabels = data.revenueGrowth.labels;
                    const foreLabels = data.revenueForecast.labels;
                    const combinedLabels = [...histLabels, ...foreLabels];

                    const histLen = data.revenueGrowth.data.length;
                    const foreLen = data.revenueForecast.data.length;

                    // Mảng doanh thu thực tế (được nối thêm null)
                    const historicalExtended = [...data.revenueGrowth.data, ...Array(foreLen).fill(null)];

                    // Mảng doanh thu dự báo (bắt đầu bằng null, điểm giao nhau là điểm cuối thực tế để đường vẽ được nối liền)
                    const forecastExtended = [
                        ...Array(histLen - 1).fill(null),
                        data.revenueGrowth.data[histLen - 1], // Nối điểm giao nhau
                        ...data.revenueForecast.data
                    ];

                    setRevenueLineData({
                        labels: combinedLabels,
                        datasets: [
                            {
                                label: 'Doanh thu thực tế',
                                data: historicalExtended,
                                borderColor: '#206bc4',
                                backgroundColor: 'rgba(32, 107, 196, 0.04)',
                                tension: 0.35,
                                fill: true,
                                pointRadius: 3
                            },
                            {
                                label: 'Doanh thu dự báo (ML)',
                                data: forecastExtended,
                                borderColor: '#f76707',
                                tension: 0.35,
                                fill: false,
                                borderDash: [5, 5], // Đường nét đứt dự báo
                                pointRadius: 4,
                                pointBackgroundColor: '#f76707'
                            }
                        ]
                    });
                }

                // 4. Biểu đồ cột Thống kê theo Danh mục
                setCatBarData({
                    labels: Object.keys(data.categoryCounts),
                    datasets: [{
                        data: Object.values(data.categoryCounts),
                        backgroundColor: 'rgba(32, 107, 196, 0.85)',
                        borderRadius: 3,
                        barPercentage: 0.6
                    }]
                });

                // 5. Biểu đồ tròn Trạng thái tin
                const STATUS_LABELS_VI = {
                    active: 'Đang hiển thị',
                    pending_review: 'Chờ duyệt',
                    hidden_by_admin: 'Đã ẩn',
                    rejected: 'Bị từ chối',
                    draft: 'Bản nháp',
                    expired: 'Hết hạn',
                    pending_edit_review: 'Chờ duyệt sửa',
                };
                setPieData({
                    labels: Object.keys(data.statusCounts).map(k => STATUS_LABELS_VI[k] || k),
                    datasets: [{
                        data: Object.values(data.statusCounts),
                        backgroundColor: ['#2fb344', '#f76707', '#d63939', '#206bc4', '#626976', '#4299e1'],
                        borderWidth: 2,
                        borderColor: '#ffffff'
                    }]
                });

                // 6. Biểu đồ tròn Phân loại user
                setUserPieData({
                    labels: ['VIP', 'Thường', 'Bị Cấm'],
                    datasets: [{
                        data: [data.userTypeCounts.vip, data.userTypeCounts.regular, data.userTypeCounts.banned],
                        backgroundColor: ['#ffc107', '#206bc4', '#d63939'],
                        borderWidth: 2,
                        borderColor: '#ffffff'
                    }]
                });
                
            } catch (error) {
                console.error("Lỗi dashboard stats:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (loading) return <div className={styles.loading}>Đang tải dữ liệu tổng quan...</div>;

    return (
        <div className={styles.dashboard}>
            <div className={styles.dashboardHeader}>
                <h1>Tổng Quan Hệ Thống</h1>
            </div>
            
            {/* HÀNG 1: STAT CARDS (Tabler style) */}
            <div className={styles.statsGrid}>
                <StatCard 
                    testId="dr01-total-users" 
                    title="Tổng Người Dùng" 
                    value={stats.userCount.toLocaleString()} 
                    icon={<FaUsers />} 
                    color="#206bc4" 
                    subtext="Tài khoản đã đăng ký"
                />
                <StatCard 
                    testId="dr02-total-posts" 
                    title="Tổng Tin Đăng" 
                    value={stats.postCount.toLocaleString()} 
                    icon={<FaNewspaper />} 
                    color="#2fb344" 
                    subtext="Tin đăng đang quản lý"
                />
                <StatCard 
                    testId="dr06-total-revenue" 
                    title="Tổng Doanh Thu" 
                    value={`${stats.totalRevenue.toLocaleString()} đ`} 
                    icon={<FaMoneyBillWave />} 
                    color="#ffc107" 
                    subtext="Từ nâng cấp VIP & tin VIP"
                />
                <StatCard 
                    title="ARPU (Hiệu suất khai thác)" 
                    value={`${stats.arpu.toLocaleString()} đ`} 
                    icon={<FaCoins />} 
                    color="#e83e8c" 
                    subtext="Doanh thu bình quân / user"
                />
                <StatCard 
                    title="Tỷ lệ chuyển đổi VIP" 
                    value={`${stats.vipConvRate}%`} 
                    icon={<FaPercent />} 
                    color="#fd7e14" 
                    subtext="Thành viên nâng cấp VIP"
                />
                <StatCard 
                    title="Tăng trưởng MoM" 
                    value={`${stats.revenueMomGrowth}%`} 
                    icon={stats.revenueMomGrowthDirection === 'up' ? <FaArrowUp /> : <FaArrowDown />} 
                    color={stats.revenueMomGrowthDirection === 'up' ? '#2fb344' : '#d63939'} 
                    subtext="So với tháng trước"
                />
            </div>
            
            {/* HÀNG 2: BIỂU ĐỒ ĐƯỜNG ĐÔI (User & Post) */}
            <div className={styles.chartsRow2}>
                <div className={styles.chartCard}>
                    <div className={styles.chartCardHeader}>
                        <h3 className={styles.chartCardTitle}><FaUsers /> Tăng trưởng Người dùng (6 tháng)</h3>
                    </div>
                    <div style={{ height: '260px' }}>
                        {userLineData && <Line data={userLineData} options={cleanChartOptions} />}
                    </div>
                </div>
                <div className={styles.chartCard}>
                    <div className={styles.chartCardHeader}>
                        <h3 className={styles.chartCardTitle}><FaNewspaper /> Tăng trưởng Tin đăng (6 tháng)</h3>
                    </div>
                    <div style={{ height: '260px' }}>
                        {postLineData && <Line data={postLineData} options={cleanChartOptions} />}
                    </div>
                </div>
            </div>

            {/* HÀNG 3: BIỂU ĐỒ DOANH THU + DỰ BÁO (Full Width) */}
            <div className={styles.chartsRowFull}>
                <div className={styles.chartCard}>
                    <div className={styles.chartCardHeader}>
                        <h3 className={styles.chartCardTitle}><FaMoneyBillWave /> Dự toán Doanh thu & Tăng trưởng</h3>
                        <span className={styles.chartCardSub}>
                            Mô hình hồi quy tuyến tính (R² = {(stats.forecastR2 * 100).toFixed(1)}%)
                        </span>
                    </div>
                    <div style={{ height: '300px' }}>
                        {revenueLineData && (
                            <Line 
                                data={revenueLineData} 
                                options={{
                                    ...cleanChartOptions,
                                    plugins: {
                                        legend: { 
                                            display: true,
                                            position: 'top',
                                            labels: { font: { family: 'Inter', size: 11 }, boxWidth: 12 }
                                        }
                                    }
                                }} 
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* HÀNG 4: DANH MỤC & 2 BIỂU ĐỒ TRÒN */}
            <div className={styles.chartsRowTriple}>
                <div className={`${styles.chartCard} ${styles.barChart}`} data-testid="dr03-category-chart">
                    <div className={styles.chartCardHeader}>
                        <h3 className={styles.chartCardTitle}><FaChartBar /> Thống kê theo Danh mục</h3>
                    </div>
                    <div style={{ height: '260px', width: '100%' }}>
                        {catBarData && <Bar data={catBarData} options={cleanChartOptions} />}
                    </div>
                </div>
                <div className={styles.chartCard} data-testid="dr04-status-chart">
                    <div className={styles.chartCardHeader}>
                        <h3 className={styles.chartCardTitle}><FaChartPie /> Trạng thái Tin</h3>
                    </div>
                    <div className={styles.pieWrapper}>
                        {pieData && <Pie data={pieData} options={{ responsive: true, maintainAspectRatio: false }} />}
                    </div>
                </div>
                <div className={styles.chartCard} data-testid="dr05-usertype-chart">
                    <div className={styles.chartCardHeader}>
                        <h3 className={styles.chartCardTitle}><FaUsers /> Phân loại User</h3>
                    </div>
                    <div className={styles.pieWrapper}>
                        {userPieData && <Pie data={userPieData} options={{ responsive: true, maintainAspectRatio: false }} />}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default DashboardPage;