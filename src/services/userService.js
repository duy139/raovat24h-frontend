// src/services/userService.js

import apiClient from '../api/api';

import { db, auth } from '../firebase/config';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { doc, getDoc, updateDoc, collection, getDocs } from 'firebase/firestore';

// =================================================================
// === HÀM ĐỌC DỮ LIỆU (GET) - CHUYỂN SANG API-FIRST (DÙNG apiClient)
// =================================================================

/**
 * LẤY THÔNG TIN HỒ SƠ CÔNG KHAI CỦA MỘT USER TỪ API.
 */
export const getPublicUserProfile = async (userId) => {
    if (!userId) return null;
    try {
        // THAY axios.get BẰNG apiClient.get
        const response = await apiClient.get(`/users/${userId}`);
        return response.data;
    } catch (error) {
        // Log lỗi (ví dụ: 404 Not Found)
        console.error(`Lỗi khi lấy hồ sơ user ${userId} từ API:`, error.response?.data || error.message);
        return null;
    }
};

// =================================================================
// === HÀM GHI DỮ LIỆU (POST/PUT) - CHUYỂN SANG API-FIRST (DÙNG apiClient)
// =================================================================

/**
 * USER TỰ CẬP NHẬT HỒ SƠ CỦA MÌNH QUA API.
 * @param {object} updates - Dữ liệu cần cập nhật (displayName, phoneNumber, bio...).
 * @returns {Promise<void>}
 */
export const updateUserProfile = async (updates) => {
    try {
        // GỌI API THAY VÌ UPDATE DOC (apiClient sẽ tự thêm token)
        await apiClient.put('/users', updates);
    } catch (error) {
        console.error("Lỗi khi cập nhật hồ sơ qua API:", error.response?.data || error.message);
        throw error;
    }
}


// =================================================================
// === CÁC HÀM GHI VÀ BẢO MẬT - GIỮ LẠI FIRESTORE/FIREBASE SDK (CHƯA CHUYỂN)
// =================================================================

/**
 * Cập nhật lại địa chỉ sử dụng lần cuối của người dùng.
 * (Vẫn dùng Firestore vì đây là thao tác GHI dữ liệu)
 * @param {string} userId - ID của người dùng cần cập nhật.
 * @param {object} addressData - Object chứa thông tin địa chỉ.
 */
export const updateLastUsedAddress = async (userId, addressData) => {
    if (!userId || !addressData) return;

    try {
        const userRef = doc(db, 'users', userId);
        await updateDoc(userRef, {
            lastUsedAddress: addressData
        });
        console.log("Đã cập nhật địa chỉ lần cuối cho user:", userId);
    } catch (error) {
        console.error("Lỗi khi cập nhật địa chỉ lần cuối:", error);
    }
};


/**
 * THAY ĐỔI MẬT KHẨU (VẪN DÙNG SDK VÌ LÝ DO BẢO MẬT CAO).
 */
export const changeUserPassword = async (currentPassword, newPassword) => {
    const user = auth.currentUser;
    if (!user) throw new Error("Không tìm thấy người dùng. Vui lòng đăng nhập lại.");

    const credential = EmailAuthProvider.credential(user.email, currentPassword);

    try {
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, newPassword);
        
    } catch (error) {
        console.error("Lỗi khi đổi mật khẩu:", error.code);
        if (error.code === 'auth/invalid-credential') {
            throw new Error("Mật khẩu hiện tại không chính xác.");
        } else if (error.code === 'auth/too-many-requests') {
            throw new Error("Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.");
        }
        throw new Error("Đã có lỗi không mong muốn xảy ra. Vui lòng thử lại.");
    }
};

/**
 * LẤY TẤT CẢ USER (DÀNH CHO ADMIN).
 * (Vẫn dùng Firestore - có thể sẽ chuyển sang API Admin sau này)
 */
export const getAllUsers = async () => {
    // Giữ nguyên logic cũ của admin, có thể chuyển sang API sau
    const usersCollection = await getDocs(collection(db, 'users'));
    return usersCollection.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};


export const likePost = (postId) => {
    return apiClient.post('/users/like', { postId });
};

export const unlikePost = (postId) => {
    return apiClient.post('/users/unlike', { postId });
};