// src/services/paymentService.js

import apiClient from '../api/api';

/**
 * TẠO MỘT PHIÊN THANH TOÁN MỚI.
 * @param {string} type - 'upgrade_vip' hoặc 'boost_post'.
 * @param {string|null} relatedId - ID của tin đăng (nếu là boost_post).
 * @param {string|null} packageId - ID của gói VIP (nếu là upgrade_vip).
 * @returns {Promise<{sessionId: string, expiresAt: string}>}
 */
export const createPaymentSession = async (type, relatedId = null, packageId = null) => {
    try {
        const payload = { type, relatedId, packageId };
        
        // Không gửi amount từ frontend nữa!
        const response = await apiClient.post('/payments/create-session', payload);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi tạo phiên thanh toán:", error);
        throw error;
    }
};

/**
 * LẤY CHI TIẾT CỦA MỘT PHIÊN THANH TOÁN.
 * @param {string} sessionId - ID của phiên.
 * @returns {Promise<object>}
 */
export const getSessionDetails = async (sessionId) => {
    try {
        const response = await apiClient.get(`/payments/session/${sessionId}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi lấy chi tiết phiên:", error);
        throw error;
    }
};

/**
 * HỦY MỘT PHIÊN THANH TOÁN.
 * @param {string} sessionId - ID của phiên cần hủy.
 * @returns {Promise<void>}
 */
export const cancelSession = async (sessionId) => {
    try {
        await apiClient.delete(`/payments/session/${sessionId}`);
    } catch (error) {
        console.error("Lỗi khi hủy phiên thanh toán:", error);
        throw error;
    }
};


/**
 * LẤY LỊCH SỬ GIAO DỊCH CỦA USER.
 * @returns {Promise<object[]>}
 */
export const getPaymentHistory = async () => {
    try {
        const response = await apiClient.get('/payments/history');
        return response.data;
    } catch (error) {
        console.error("Lỗi khi lấy lịch sử giao dịch:", error);
        throw error;
    }
};