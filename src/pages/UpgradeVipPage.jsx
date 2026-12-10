import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useConfig } from '../contexts/ConfigContext';
import { useAuth } from '../contexts/AuthContext'; // Thêm useAuth để check VIP
import { createPaymentSession } from '../services/paymentService';
import styles from '../components/UpgradeVipPage.module.css'; // Tạo file CSS mới cho đẹp

const UpgradeVipPage = () => {
    const navigate = useNavigate();
    const config = useConfig();
    const { userProfile } = useAuth(); // Lấy thông tin user
    
    const [selectedPackageId, setSelectedPackageId] = useState('vip_3m'); // Mặc định chọn gói 3 tháng
    const [loading, setLoading] = useState(false);

    const vipPackages = config?.prices?.vipPackages || [];

    const handleSelectPackage = (packageId) => {
        setSelectedPackageId(packageId);
    };

   const handleUpgrade = async () => {
        if (!selectedPackageId) {
            alert("Vui lòng chọn một gói VIP.");
            return;
        }
        setLoading(true);
        try {
            // Tham số thứ 2 là relatedId (cho đẩy tin), để là null
            // Tham số thứ 3 là packageId
            const { sessionId } = await createPaymentSession('upgrade_vip', null, selectedPackageId);
            
            navigate(`/thanh-toan/${sessionId}`);
        } catch (error) {
            const errorMessage = error.response?.data?.message || "Không thể tạo phiên thanh toán. Vui lòng thử lại.";
            alert(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    // --- NẾU ĐÃ LÀ VIP ---
    if (userProfile?.isVip) {
        const currentPackage = vipPackages.find(p => p.id === userProfile.vipPackageId);
        const expiryDate = userProfile.vipExpiresAt?.toDate().toLocaleDateString('vi-VN');

        return (
            <div className={styles.container}>
                <div className={styles.alreadyVipCard} data-testid="already-vip-card"> 
                    <h2>Bạn đã là thành viên VIP!</h2>
                    <p>Gói hiện tại của bạn: <strong>{currentPackage?.name || 'Không rõ'}</strong></p>
                    <p>Ngày hết hạn: <strong>{expiryDate || 'Không rõ'}</strong></p>
                    <p>Cảm ơn bạn đã đồng hành cùng chúng tôi!</p>
                    <button onClick={() => navigate('/')}>Quay về trang chủ</button>
                </div>
            </div>
        );
    }

    // --- NẾU CHƯA LÀ VIP ---
    return (
        <div className={styles.container}>
            <h1>Nâng Cấp Tài Khoản VIP</h1>
            <p className={styles.subtitle}>Mở khóa các tính năng đặc biệt và đăng tin không giới hạn!</p>
            
            <div className={styles.packageGrid}>
                {vipPackages.map((pkg) => {
                    const isSelected = pkg.id === selectedPackageId;
                    return (
                        <div 
                            key={pkg.id} 
                             data-testid={`vip-package-${pkg.id}`} 
                            className={`${styles.packageCard} ${isSelected ? styles.selected : ''}`}
                            onClick={() => handleSelectPackage(pkg.id)}
                        >
                            {pkg.discount > 0 && <div className={styles.discountBadge}>- {pkg.discount}%</div>}
                            <h3>{pkg.name}</h3>
                            <p className={styles.price}>{pkg.price.toLocaleString()} VNĐ</p>
                            <p className={styles.pricePerMonth}>Chỉ {(pkg.price / pkg.durationMonths).toLocaleString()} VNĐ/tháng</p>
                            <p className={styles.description}>{pkg.description}</p>
                        </div>
                    );
                })}
            </div>

            <button 
                className={styles.checkoutButton} 
                 data-testid="btn-checkout-vip" 
                onClick={handleUpgrade}
                disabled={loading}
            >
                {loading ? 'Đang xử lý...' : 'Tiến hành thanh toán'}
            </button>
        </div>
    );
};

export default UpgradeVipPage;