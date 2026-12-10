// src/components/CategoryDropdown.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdKeyboardArrowRight } from 'react-icons/md';
import styles from './CategoryDropdown.module.css';

import { useCategories } from '../../contexts/CategoryContext';

function CategoryDropdown({ isOpen, onClose }) {
    const [activeCategory, setActiveCategory] = useState(null);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();
    
    // --- BƯỚC 3: LẤY DỮ LIỆU ĐỘNG TỪ CONTEXT ---
    const { categories, loading } = useCategories();

    // Xử lý click outside để đóng menu (Giữ nguyên)
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                onClose();
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose]);
    
    if (!isOpen) return null;

    /**
     * Hàm điều hướng và đóng menu (Giữ nguyên logic điều hướng)
     * @param {string} mainCatValue - Giá trị của danh mục chính (cấp 1)
     * @param {string | null} subCatValue - Giá trị của danh mục con (cấp 2)
     */
    const handleCategoryClick = (mainCatValue, subCatValue = null) => {
        let path = `/tim-kiem?category=${mainCatValue}`;
        
        if (subCatValue) {
            path += `&subcategory=${subCatValue}`;
        }
        
        navigate(path);
        onClose();
    };

    // Hàm trả về URL cho mục cấp 1 (Không cần thiết nữa vì ta dùng handleCategoryClick)
    // const getLevel1Path = (cat) => {
    //     return `/the-loai/${cat.value}`;
    // };

    // --- XỬ LÝ TRẠNG THÁI LOADING VÀ RỖNG/LỖI ---
    if (loading) {
        return (
            <div className={styles.categoryDropdownContainer} ref={dropdownRef}>
                <div className={styles.contentWrapper} style={{ justifyContent: 'center', alignItems: 'center' }}>
                    Đang tải danh mục...
                </div>
            </div>
        );
    }
    
    if (!categories || categories.length === 0) {
        return (
             <div className={styles.categoryDropdownContainer} ref={dropdownRef}>
                <div className={styles.contentWrapper} style={{ justifyContent: 'center', alignItems: 'center' }}>
                    Không thể tải danh mục.
                </div>
            </div>
        );
    }

    return (
        <div className={styles.categoryDropdownContainer} ref={dropdownRef}>
            <div className={styles.categoryDropdownTitle}>Danh mục</div>
            <div className={styles.contentWrapper}>
                
                {/* CỘT CẤP 1: Danh mục chính */}
                {/* DÙNG BIẾN `categories` TỪ CONTEXT ĐỂ MAP */}
                <div className={styles.mainCategoryColumn}>
                    {categories.map((cat) => (
                        <div
                            key={cat.value} // Dữ liệu từ API vẫn có value
                            className={`${styles.mainCategoryItem} ${activeCategory === cat.value ? styles.active : ''}`}
                            onMouseEnter={() => setActiveCategory(cat.value)}
                            // Khi click vào danh mục chính, điều hướng đến URL cấp 1
                            onClick={() => {
                                // Nếu không có subcategory hoặc click để xem tất cả
                                handleCategoryClick(cat.value, null);
                            }}
                        >
                            <div className={styles.mainCategoryLeft}>
                                <img src={cat.iconUrl} alt={cat.label} className={styles.categoryIcon} />
                                <span>{cat.label}</span>
                            </div>
                            {(cat.subcategories && cat.subcategories.length > 0) && (
                                <MdKeyboardArrowRight size={20} color="#888" />
                            )}
                        </div>
                    ))}
                </div>

                {/* Danh mục con */}
                <div className={styles.subCategoryColumn}>
                    {activeCategory && (() => {
                        const activeCat = categories.find(cat => cat.value === activeCategory);
                        if (activeCat && activeCat.subcategories && activeCat.subcategories.length > 0) {
                            return (
                                <>
                                    {/* Thêm link "Xem tất cả" của cấp 1 */}
                                    <div 
                                        className={`${styles.subCategoryItem} ${styles.viewAll}`}
                                        onClick={() => handleCategoryClick(activeCat.value, null)}
                                    >
                                        Xem tất cả {activeCat.label}
                                    </div>
                                    <div className={styles.subCategorySeparator} />

                                    {/* Danh sách subcategory */}
                                    {activeCat.subcategories.map(subCat => (
                                        <div 
                                            key={subCat.value} 
                                            className={styles.subCategoryItem}
                                            onClick={() => handleCategoryClick(activeCat.value, subCat.value)}
                                        >
                                            {subCat.label}
                                        </div>
                                    ))}
                                </>
                            );
                        }
                        // Trường hợp không có subcategory
                        return <div className={styles.placeholderText}>Chọn một danh mục để xem chi tiết.</div>;
                    })()}
                    
                    {!activeCategory && (
                        <div className={styles.placeholderText}>
                            Di chuột (hover) vào danh mục bên trái để xem chi tiết.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default CategoryDropdown;