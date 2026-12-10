// src/services/categoryService.js
import apiClient from '../api/api';

export const getCategories = async () => {
    const response = await apiClient.get('/categories');
    return response.data;
};
export const createCategory = async (data) => apiClient.post('/categories', data);
export const updateCategory = async (id, data) => apiClient.put(`/categories/${id}`, data);
export const deleteCategory = async (id) => apiClient.delete(`/categories/${id}`);