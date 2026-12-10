import apiClient from '../api/api';

/**
 * Lấy danh sách tất cả Tỉnh/Thành phố từ API.
 */
export const fetchProvinces = async () => {
    try {
        const response = await apiClient.get('/locations/provinces');
        return response.data;
    } catch (error) {
        console.error("Lỗi khi lấy danh sách tỉnh/thành phố:", error);
        return [];
    }
};

/**
 * Lấy danh sách Quận/Huyện từ API của mình.
 */
export const fetchDistricts = async (provinceCode) => {
    if (!provinceCode) return [];
    try {
        const response = await apiClient.get(`/locations/districts/${provinceCode}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi lấy danh sách quận/huyện:", error);
        return [];
    }
};

/**
 * Lấy danh sách Phường/Xã từ API của mình.
 */
export const fetchWards = async (districtCode) => {
    if (!districtCode) return [];
    try {
        const response = await apiClient.get(`/locations/wards/${districtCode}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi lấy danh sách phường/xã:", error);
        return [];
    }
};