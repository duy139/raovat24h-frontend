// src/components/SearchableSelectionDialog.jsx

import React, { useState, useEffect } from 'react';
import { FaSearch, FaTimes } from 'react-icons/fa';
import styles from './SearchableSelectionDialog.module.css';

const SearchableSelectionDialog = ({
    isOpen,
    onClose,
    title,
    options = [],
    selectedValue,
    onSelect
}) => {
    const [searchTerm, setSearchTerm] = useState('');

    // Reset từ khóa tìm kiếm mỗi khi mở/đóng dialog
    useEffect(() => {
        if (isOpen) {
            setSearchTerm('');
        }
    }, [isOpen]);

    if (!isOpen) return null;

    // Lọc các tùy chọn dựa trên từ khóa tìm kiếm tiếng Việt không phân biệt hoa thường
    const filteredOptions = options.filter(opt => {
        const label = typeof opt === 'object' ? opt.label : opt;
        return label.toLowerCase().includes(searchTerm.toLowerCase());
    });

    const handleSelect = (opt) => {
        onSelect(opt);
        onClose();
    };

    return (
        <div className={styles.dialogOverlay} onClick={onClose}>
            <div className={styles.dialogContent} onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className={styles.dialogHeader}>
                    <h3 className={styles.dialogTitle}>{title}</h3>
                    <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Đóng">
                        <FaTimes />
                    </button>
                </div>

                {/* Search Bar */}
                <div className={styles.searchContainer}>
                    <FaSearch className={styles.searchIcon} />
                    <input
                        type="text"
                        placeholder="Tìm kiếm nhanh..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={styles.searchInput}
                        autoFocus
                    />
                </div>

                {/* Options List */}
                <div className={styles.optionsList}>
                    {filteredOptions.length > 0 ? (
                        filteredOptions.map((opt, index) => {
                            const optVal = typeof opt === 'object' ? opt.value : opt;
                            const optLabel = typeof opt === 'object' ? opt.label : opt;
                            const isSelected = selectedValue === optVal;

                            return (
                                <div
                                    key={optVal || index}
                                    className={`${styles.optionItem} ${isSelected ? styles.optionItemSelected : ''}`}
                                    onClick={() => handleSelect(opt)}
                                >
                                    <span className={styles.optionLabel}>{optLabel}</span>
                                    {isSelected && <span className={styles.checkIcon}>✓</span>}
                                </div>
                            );
                        })
                    ) : (
                        <div className={styles.noResults}>Không tìm thấy kết quả phù hợp</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SearchableSelectionDialog;
