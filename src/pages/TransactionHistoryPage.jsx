import React, { useState, useEffect } from 'react';
import { getPaymentHistory } from '../services/paymentService';
import { Link } from 'react-router-dom';
import styles from '../components/TransactionHistoryPage.module.css'; // Tạo file CSS mới

const TransactionHistoryPage = () => {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const data = await getPaymentHistory();
                setHistory(data);
            } catch (error) {
                // Lỗi đã được log trong service, ở đây chỉ cần thông báo cho user
                alert("Không thể tải lịch sử giao dịch.");
            } finally {
                setLoading(false);
            }
        };
        fetchHistory();
    }, []);

     const formatDate = (timestamp) => {
        if (!timestamp) return 'N/A';

        // Ưu tiên check format từ API (_seconds), rồi mới đến format gốc (seconds)
        const seconds = timestamp._seconds || timestamp.seconds;

        // Nếu không tìm thấy hoặc không phải là số, thì trả về N/A
        if (typeof seconds !== 'number') return 'N/A';
        
        return new Date(seconds * 1000).toLocaleString('vi-VN');
    };

    if (loading) {
        return <div className={styles.container}>Đang tải lịch sử giao dịch...</div>;
    }

    return (
        <div className={styles.container}>
            <h1>Lịch sử Giao dịch</h1>
            {history.length === 0 ? (
                 <p data-testid="empty-history-msg">Bạn chưa có giao dịch nào.</p>
            ) : (
                   <table className={styles.historyTable} data-testid="history-table">
                    <thead>
                        <tr>
                            <th>Thời gian</th>
                            <th>Loại Giao dịch</th>
                            <th>Chi tiết</th>
                            <th>Số tiền</th>
                            <th>Mã Giao dịch</th>
                        </tr>
                    </thead>
                    <tbody>
                        {history.map((item) => (
                            <tr key={item.id} data-testid="history-row">
                                <td>{formatDate(item.createdAt)}</td>
                                <td>
                                    <span className={item.type.startsWith('upgrade_vip') ? styles.typeVip : styles.typeBoost}>
                                        {item.type.startsWith('upgrade_vip') ? 'Nâng cấp VIP' : 'Đẩy tin'}
                                    </span>
                                </td>
                                <td>
                                    {item.type === 'boost_post' ? (
                                        <>Tin đăng: <Link to={`/san-pham/${item.relatedId}`}>{item.relatedId}</Link></>
                                    ) : (
                                        `Mua ${item.type.split(':')[1] || 'gói'}` // Hiển thị chi tiết gói VIP
                                    )}
                                </td>
                                <td className={styles.amount}>{item.amount.toLocaleString()} VNĐ</td>
                                <td className={styles.transactionId}>{item.id}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default TransactionHistoryPage;