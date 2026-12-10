import React, { useState, useEffect } from 'react';
import apiClient from '../api/api';
import styles from './UserProfile.module.css';

const NotificationSettingsTab = () => {
    const [categories, setCategories] = useState([]);
    const [subscribed, setSubscribed] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    // Lấy danh sách category và trạng thái theo dõi hiện tại
    useEffect(() => {
        const fetchData = async () => {
            try {
                // Lấy tất cả danh mục (public)
                const catRes = await apiClient.get('/categories');
                setCategories(catRes.data || []);

                // Lấy mảng sub từ profile
                const subRes = await apiClient.get('/users/profile/subscriptions');
                setSubscribed(subRes.data.subscribedCategories || []);
            } catch (err) {
                console.error(err);
                setError('Không thể tải dữ liệu danh mục.');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleCheckboxChange = (catId) => {
        setSubscribed(prev => {
            if (prev.includes(catId)) {
                return prev.filter(id => id !== catId);
            } else {
                return [...prev, catId];
            }
        });
    };

    const handleSave = async () => {
        setSaving(true);
        setError(null);
        try {
            await apiClient.put('/users/profile/subscriptions', {
                subscribedCategories: subscribed
            });
            alert('Lưu cài đặt thông báo thành công!');
        } catch (err) {
            console.error(err);
            setError('Lỗi khi lưu cài đặt.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div style={{ padding: '20px' }}>Đang tải dữ liệu...</div>;

    return (
        <div>
            <h2 className={styles.contentTitle} style={{ marginBottom: '10px' }}>Cài đặt thông báo tin mới</h2>
            <p style={{ color: '#666', marginBottom: '20px' }}>
                Chọn các danh mục mà bạn quan tâm. Hệ thống sẽ tự động thông báo cho bạn khi có tin đăng mới liên quan.
            </p>

            {error && <div style={{ color: 'red', marginBottom: '15px' }}>{error}</div>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '30px', maxHeight: '400px', overflowY: 'auto', border: '1px solid #eee', padding: '15px', borderRadius: '8px' }}>
                {categories.length === 0 ? (
                    <div>Không có danh mục nào.</div>
                ) : (
                    categories.map(cat => (
                        <label key={cat.id} style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: '1rem' }}>
                            <input 
                                type="checkbox" 
                                checked={subscribed.includes(cat.id)}
                                onChange={() => handleCheckboxChange(cat.id)}
                                style={{ marginRight: '10px', width: '18px', height: '18px' }}
                            />
                            {cat.label || cat.name || cat.value}
                        </label>
                    ))
                )}
            </div>

            <button 
                onClick={handleSave} 
                disabled={saving}
                className={styles.submitButton}
                style={{ width: 'auto', padding: '10px 30px' }}
            >
                {saving ? 'Đang lưu...' : 'Lưu Cài Đặt'}
            </button>
        </div>
    );
};

export default NotificationSettingsTab;
