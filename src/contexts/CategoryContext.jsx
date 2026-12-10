// src/contexts/CategoryContext.jsx

import React, { createContext, useState, useEffect, useContext } from 'react';
import { getCategories } from '../services/categoryService';

// 1. Tạo "Không gian"
const CategoryContext = createContext(null);

// 2. Tạo "Nhà cung cấp"
export const CategoryProvider = ({ children }) => {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                // Chỉ gọi API đúng MỘT lần duy nhất khi app khởi động
                const data = await getCategories();
                setCategories(data);
            } catch (error) {
                console.error("Không thể tải danh sách danh mục:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchCategories();
    }, []); // [] = Chạy 1 lần

    // Dữ liệu sẽ được truyền xuống là: { categories: [...], loading: false }
    const value = { categories, loading };

    // Chỉ render các con khi đã tải xong, tránh lỗi
    return (
        <CategoryContext.Provider value={value}>
            {!loading && children}
        </CategoryContext.Provider>
    );
};

// 3. Tạo "Người tiêu dùng"
export const useCategories = () => {
    return useContext(CategoryContext);
};