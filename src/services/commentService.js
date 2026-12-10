import apiClient from '../api/api';

export const getCommentsByPostId = async (postId) => {
    try {
        const response = await apiClient.get(`/comments/${postId}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi lấy bình luận:", error);
        return [];
    }
};

export const addComment = async (postId, content) => {
    try {
        const response = await apiClient.post('/comments', { postId, content });
        return response.data;
    } catch (error) {
        console.error("Lỗi đăng bình luận:", error);
        throw error;
    }
};

export const updateComment = async (commentId, content) => {
    try {
        const response = await apiClient.put(`/comments/${commentId}`, { content });
        return response.data;
    } catch (error) {
        console.error("Lỗi sửa bình luận:", error);
        throw error;
    }
};

export const deleteComment = async (commentId) => {
    try {
        const response = await apiClient.delete(`/comments/${commentId}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi xóa bình luận:", error);
        throw error;
    }
};