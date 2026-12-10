// src/services/adminService.js
import apiClient from "../api/api";

export const getDashboardStats = async () => {
  try {
    const response = await apiClient.get("/admin/stats");
    return response.data;
  } catch (error) {
    console.error("Lỗi API (getDashboardStats):", error);
    // Trả về dữ liệu rỗng để trang không bị sập
    return { userCount: 0, postCount: 0, statusCounts: {} };
  }
};

/**
 * LẤY TẤT CẢ TIN ĐĂNG ĐỂ QUẢN LÝ (CHO ADMIN).
 * @returns {Promise<object[]>}
 */
export const getAllPostsForAdmin = async () => {
  try {
    // Sau này endpoint này sẽ được bảo vệ bởi AdminRoute ở backend
    const response = await apiClient.get("/admin/posts");
    return response.data;
  } catch (error) {
    console.error(
      "Lỗi API (getAllPostsForAdmin):",
      error.response?.data || error.message
    );
    return [];
  }
};

/**
 * ADMIN CẬP NHẬT TRẠNG THÁI CỦA MỘT TIN ĐĂNG.
 * @param {string} postId - ID của tin.
 * @param {string} newStatus - Trạng thái mới ('active', 'hidden_by_admin'...).
 * @param {string} [reason] - Lý do (nếu có).
 */
export const updatePostStatusByAdmin = async (
  postId,
  newStatus,
  reason = null,
  postType = null
) => {
  try {
    const payload = { status: newStatus };
    if (reason) payload.hiddenReason = reason;
    if (postType) payload.postType = postType; // Gửi kèm postType

    // Giờ nó trả về response để đọc newStatus
    const response = await apiClient.put(
      `/admin/posts/${postId}/status`,
      payload
    );
    return response.data;
  } catch (error) {
    console.error(
      `Lỗi API (updatePostStatusByAdmin - ${postId}):`,
      error.response?.data || error.message
    );
    throw error;
  }
};

/**
 * (ADMIN) LẤY TẤT CẢ USER TỪ API.
 */
export const getAllUsersForAdmin = async () => {
  try {
    const response = await apiClient.get("/admin/users");
    return response.data;
  } catch (error) {
    console.error("Lỗi API (getAllUsersForAdmin):", error);
    return [];
  }
};

/**
 * (ADMIN) CẬP NHẬT TRẠNG THÁI CẤM CỦA USER QUA API.
 * @param {string} userId - ID của user.
 * @param {boolean} isBanned - Trạng thái cấm mới.
 * @param {string} [reason] - LÝ DO CẤM (nếu có).
 */
export const updateUserBanStatus = async (userId, isBanned, reason = null) => {
  try {
    const payload = { isBanned };
    if (isBanned && reason) {
        payload.reason = reason;
    }
    await apiClient.put(`/admin/users/${userId}/ban`, payload);
  } catch (error) {
    console.error(`Lỗi API (updateUserBanStatus - ${userId}):`, error);
    throw error;
  }
};

/**
 * (ADMIN) DUYỆT MỘT BẢN CHỈNH SỬA ĐANG CHỜ.
 * @param {string} postId - ID của tin.
 * @returns {Promise<object>} - Promise trả về object response từ API (vd: { message, newStatus })
 */
export const approvePostEdit = async (postId) => {
  try {
    const response = await apiClient.put(`/admin/posts/${postId}/approve-edit`);
    return response.data;
  } catch (error) {
    console.error(`Lỗi API (approvePostEdit - ${postId}):`, error);
    throw error;
  }
};

/**
 * (ADMIN) TỪ CHỐI MỘT BẢN CHỈNH SỬA ĐANG CHỜ.
 * @param {string} postId - ID của tin.
 * @param {string} reason - Lý do từ chối.
 */
export const rejectPostEdit = async (postId, reason) => {
  try {
    const response = await apiClient.put(`/admin/posts/${postId}/reject-edit`, { reason });
    return response.data;
  } catch (error) {
    console.error(`Lỗi API (rejectPostEdit - ${postId}):`, error);
    throw error;
  }
};

/**
 * (ADMIN) LẤY TOÀN BỘ LỊCH SỬ KIỂM DUYỆT TỪ API.
 * @returns {Promise<object[]>}
 */
export const getModerationLogs = async () => {
  try {
    const response = await apiClient.get("/admin/moderation-logs");
    return response.data;
  } catch (error) {
    console.error(
      "Lỗi API (getModerationLogs):",
      error.response?.data || error.message
    );
    // Trả về mảng rỗng để trang không sập
    return [];
  }
};

/**
 * LẤY DỮ LIỆU THỐNG KÊ TÌM KIẾM CHO ADMIN.
 * @returns {Promise<object>}
 */
export const getSearchStats = async () => {
  try {
    const response = await apiClient.get("/admin/search-stats");
    return response.data;
  } catch (error) {
    console.error("Lỗi API (getSearchStats):", error);
    return { topKeywords: [], categoryCounts: {}, recentSearches: [], dailyGrowth: { labels: [], data: [] } };
  }
};