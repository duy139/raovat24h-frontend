// src/services/postService.js

import apiClient from '../api/api';
import { uploadImages } from './cloudinaryService';
import { updateLastUsedAddress } from './userService';

// Các hàm đọc dữ liệu (GET)

export const getActivePosts = async (filters = {}, lastId = null, limit = 15) => {
    try {
        const params = new URLSearchParams(filters);
        params.append('limit', limit);
        if (lastId) {
            params.append('lastId', lastId);
        }
        
        const response = await apiClient.get(`/products?${params.toString()}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi API (getActivePosts):", error.response?.data || error.message);
        return [];
    }
};


export const getPostById = async (postId) => {
    try {
        const response = await apiClient.get(`/products/${postId}`);
        return response.data;
    } catch (error) {
        console.error(`Lỗi API (getPostById - ${postId}):`, error.response?.data || error.message);
        return null;
    }
};

// =================================================================
// === CÁC HÀM GHI DỮ LIỆU (POST, PUT, DELETE) - ĐÃ PHẪU THUẬT
// =================================================================

/**
 * TẠO MỘT TIN ĐĂNG MỚI (bao gồm cả tin thường và nháp).
 */
export const createPost = async (formData, imageFiles, userProfile, wantsToPay = false, isDraft = false) => {
    if (!userProfile) throw new Error("Không tìm thấy thông tin người dùng.");
    if (imageFiles.length === 0 && !isDraft) throw new Error("Phải có ít nhất 1 ảnh.");

    const imageUrls = imageFiles.length > 0 ? await uploadImages(imageFiles) : [];
    
    // Logic quyết định postType và status giờ sẽ nằm ở backend.
    const finalData = {
        ...formData,
        price: Number(formData.rawPrice) || 0,
        imageUrls,
                isBoosted: wantsToPay, 

        isDraft,    
    };

    // Dọn dẹp
    delete finalData.rawPrice;
    delete finalData.displayPrice;

    try {
        const response = await apiClient.post('/products', finalData);
        
        // "GHI NHỚ" ĐỊA CHỈ (Vẫn cần, vì nó là logic của client)
        const addressToSave = {
            province: formData.province,
            district: formData.district,
            ward: formData.ward,
            streetAddress: formData.streetAddress,
        };
        updateLastUsedAddress(userProfile.uid, addressToSave);
        
        return response.data;
    } catch (error) {
        console.error("Lỗi API (createPost):", error.response?.data || error.message);
        throw error; 
    }
};

/**
 * LƯU MỘT TIN ĐĂNG DƯỚI DẠNG NHÁP (wrapper cho createPost).
 */
export const saveDraft = (formData, imageFiles, userProfile) => {
    return createPost(formData, imageFiles, userProfile, false, true); // Gọi createPost với isDraft = true
};

/**
 * GỬI YÊU CẦU CHỈNH SỬA CHO MỘT TIN ĐĂNG.
 * (Sử dụng logic tối giản hóa bằng cách gửi toàn bộ dữ liệu frontend)
 */
export const updatePost = async (postId, formData, existingImageUrls, newImageFiles, userProfile) => {
    let finalImageUrls = [...existingImageUrls];
    
    // 1. Upload ảnh mới và hợp nhất
    if (newImageFiles.length > 0) {
        finalImageUrls = [...finalImageUrls, ...(await uploadImages(newImageFiles))];
    }
    if (finalImageUrls.length === 0) throw new Error("Tin đăng phải có ít nhất 1 ảnh!");

    // --- BỘ NÃO MỚI SIÊU ĐƠN GIẢN: GOM DỮ LIỆU ---
    const updateData = {
        ...formData, // Ném hết các trường hiện có trong formData
        price: Number(formData.rawPrice), // Ghi đè lại price bằng giá trị đã chuyển đổi
        imageUrls: finalImageUrls,
    };
    
    // Xóa các trường tạm/không cần thiết của frontend
    delete updateData.rawPrice;
    delete updateData.displayPrice;
    delete updateData.id;
    delete updateData.createdAt;
    delete updateData.updatedAt;
    // --- HẾT BỘ NÃO MỚI ---
    
    try {
        // Vẫn gọi API PUT như cũ, backend sẽ lo phần còn lại
        const response = await apiClient.put(`/products/${postId}`, updateData);

        // 3. Ghi nhớ lại địa chỉ (nếu có sửa)
        const addressToSave = {
            province: formData.province,
            district: formData.district,
            ward: formData.ward,
            streetAddress: formData.streetAddress,
        };
        if (userProfile) {
            updateLastUsedAddress(userProfile.uid, addressToSave);
        }
        
        return response.data; // Trả về response từ backend
    } catch (error) {
        console.error(`Lỗi API (updatePost - ${postId}):`, error.response?.data || error.message);
        throw error;
    }
};

export const clearEditStatus = async (postId) => {
    try {
        const response = await apiClient.put(`/products/${postId}/clear-edit-status`);
        return response.data;
    } catch (error) {
        console.error(`Lỗi API (clearEditStatus - ${postId}):`, error.response?.data || error.message);
        throw error;
    }
};

/**
 * XÓA MỘT TIN ĐĂNG.
 */
export const deletePost = async (postId) => {
    try {
        await apiClient.delete(`/products/${postId}`);
    } catch (error) {
        console.error(`Lỗi API (deletePost - ${postId}):`, error.response?.data || error.message);
        throw error;
    }
};


// =================================================================
// === HÀM CHO ADMIN (Cũng phải qua API)
// =================================================================

export const getAllPostsForAdmin = async () => {
    try {
        // Sau này endpoint này sẽ được bảo vệ bởi AdminRoute ở backend
        const response = await apiClient.get('/admin/posts'); 
        return response.data;
    } catch (error) {
        console.error("Lỗi API (getAllPostsForAdmin):", error.response?.data || error.message);
        return [];
    }
};


/**
 * LẤY THÔNG TIN CỦA NHIỀU TIN ĐĂNG TỪ MỘT MẢNG ID.
 * @param {string[]} postIds - Mảng chứa các ID của tin đăng.
 * @returns {Promise<object[]>}
 */
export const getPostsByIds = async (postIds) => {
    if (!postIds || postIds.length === 0) {
        return []; // Trả về mảng rỗng ngay nếu không có gì để tìm
    }
    try {
        const response = await apiClient.post('/products/by-ids', { postIds });
        return response.data;
    } catch (error) {
        console.error("Lỗi API (getPostsByIds):", error.response?.data || error.message);
        return [];
    }
};