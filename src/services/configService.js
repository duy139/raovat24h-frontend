// src/services/configService.js

import apiClient from '../api/api';

// Giá mặc định, dùng làm phương án dự phòng nếu API lỗi
const defaultConfig = {
    prices: {
        boostPost: 10000,
        buyVipMonthly: 200000,
    }
};

/**
 * Lấy cấu hình ứng dụng từ API.
 * @returns {Promise<object>} - Object chứa các cấu hình.
 */
export const getAppConfig = async () => {
    try {
        const response = await apiClient.get('/config');
        return response.data;
    } catch (error) {
        console.error("Lỗi khi lấy cấu hình app, sử dụng giá trị mặc định:", error);
        return defaultConfig;
    }
};