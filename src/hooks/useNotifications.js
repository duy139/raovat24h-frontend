import { useState, useEffect, useCallback, useRef } from 'react';
import apiClient from '../api/api';
import { useAuth } from '../contexts/AuthContext';

/**
 * Custom Hook: useNotifications
 * @description Quản lý trạng thái thông báo đẩy (Pull-based) của người dùng hiện tại.
 * Thực hiện kỹ thuật Polling (gọi API định kỳ) để lấy tin đăng mới thuộc các danh mục đăng ký theo dõi.
 * Tích hợp API Notification của trình duyệt để hiển thị Popup Windows thông báo.
 * 
 * @param {number} pollingIntervalMs - Khoảng thời gian định kỳ (miliseconds) để gọi API kiểm tra tin mới. Mặc định là 60000ms (1 phút).
 * @returns {object} { unreadCount, newProducts, isLoading, markAsRead, fetchNotifications }
 */
export const useNotifications = (pollingIntervalMs = 60000) => {
    const { currentUser } = useAuth();
    const [unreadCount, setUnreadCount] = useState(0);
    const [newProducts, setNewProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    
    // Lưu lại thời điểm thông báo tin mới nhất để tránh bắn HTML5 Notification lặp lại nhiều lần cho cùng 1 tin
    const lastNotifiedTimeRef = useRef(0);

    const fetchNotifications = useCallback(async (showBrowserNotification = false) => {
        if (!currentUser) return;
        try {
            const res = await apiClient.get('/notifications');
            const { unreadCount: count, newProducts: products } = res.data;
            setUnreadCount(count);
            setNewProducts(products);

            // Bắn Browser Notification nếu có tin mới và chưa được bắn
            if (showBrowserNotification && count > 0 && products.length > 0) {
                const latestProduct = products[0]; // tin mới nhất
                if (latestProduct.createdAtMillis > lastNotifiedTimeRef.current) {
                    lastNotifiedTimeRef.current = latestProduct.createdAtMillis;
                    
                    // Kiểm tra và xin quyền nếu chưa có
                    if (Notification.permission === 'granted') {
                        new Notification('RaoVat24H - Tin mới', {
                            body: `Có ${count} tin đăng mới liên quan đến danh mục bạn theo dõi! Tin mới nhất: ${latestProduct.name}`,
                            icon: '/favicon.ico'
                        });
                    } else if (Notification.permission !== 'denied') {
                        Notification.requestPermission().then(permission => {
                            if (permission === 'granted') {
                                new Notification('RaoVat24H - Tin mới', {
                                    body: `Có ${count} tin đăng mới liên quan đến danh mục bạn theo dõi!`,
                                    icon: '/favicon.ico'
                                });
                            }
                        });
                    }
                }
            }
        } catch (error) {
            console.error("Lỗi lấy thông báo:", error);
        } finally {
            setIsLoading(false);
        }
    }, [currentUser]);

    useEffect(() => {
        // Hỏi quyền Notification ngay khi hook mount (nếu user đăng nhập)
        if (currentUser && 'Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }

        // Fetch lần đầu ngay khi mount
        fetchNotifications(false); // Lần đầu không bắn popup để tránh phiền

        // Thiết lập Polling
        if (currentUser) {
            const interval = setInterval(() => {
                fetchNotifications(true); // Các lần sau có thể bắn popup
            }, pollingIntervalMs);
            return () => clearInterval(interval);
        }
    }, [currentUser, fetchNotifications, pollingIntervalMs]);

    const markAsRead = async () => {
        if (!currentUser) return;
        try {
            await apiClient.post('/notifications/read');
            setUnreadCount(0);
            // newProducts vẫn giữ để hiển thị trong list
        } catch (error) {
            console.error("Lỗi khi đánh dấu đã đọc:", error);
        }
    };

    return { unreadCount, newProducts, isLoading, markAsRead, fetchNotifications };
};
