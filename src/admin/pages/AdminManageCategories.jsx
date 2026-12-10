// src/admin/pages/AdminManageCategories.jsx

import { useState, useEffect, useMemo, useRef } from 'react';
import styles from '../layouts/AdminManageCategories.module.css';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../../services/categoryService';
import CategoryForm from '../../admin/components/CategoryForm';
import { FaPlus, FaSlidersH } from 'react-icons/fa';

function AdminManageCategories() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);

    // State cho ẩn/hiện cột
    const [visibleColumns, setVisibleColumns] = useState({
        label: true,
        value: true,
        actions: true
    });
    const [showColumnDropdown, setShowColumnDropdown] = useState(false);
    const dropdownRef = useRef(null);

    // State cho bộ lọc từng cột
    const [colFilters, setColFilters] = useState({
        label: '',
        value: ''
    });

    // Đóng dropdown khi click ngoài
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowColumnDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchCategories = async () => {
        setLoading(true);
        try {
            const data = await getCategories();
            setCategories(data);
        } catch (error) {
            console.error("Lỗi khi tải danh mục:", error);
        }
        setLoading(false);
    };

    useEffect(() => { fetchCategories(); }, []);

    const handleSave = async (categoryData) => {
        setLoading(true);
        try {
            if (editingCategory) {
                await updateCategory(editingCategory.id, categoryData);
                alert("Cập nhật thành công!");
            } else {
                await createCategory(categoryData);
                alert("Thêm mới thành công!");
            }
            setShowForm(false);
            setEditingCategory(null);
            await fetchCategories();
        } catch (error) {
            alert("Thao tác thất bại!");
        }
        setLoading(false);
    };

    const handleDelete = async (categoryId, categoryLabel) => {
        if (window.confirm(`XÓA vĩnh viễn danh mục "${categoryLabel}"?`)) {
            try {
                await deleteCategory(categoryId);
                await fetchCategories();
            } catch (error) { alert("Xóa thất bại!"); }
        }
    };

    // Logic lọc từng cột
    const filteredCategories = useMemo(() => {
        let result = categories;
        if (colFilters.label) {
            result = result.filter(cat => (cat.label || '').toLowerCase().includes(colFilters.label.toLowerCase()));
        }
        if (colFilters.value) {
            result = result.filter(cat => (cat.value || '').toLowerCase().includes(colFilters.value.toLowerCase()));
        }
        return result;
    }, [categories, colFilters]);

    const handleToggleColumn = (colKey) => {
        setVisibleColumns(prev => ({
            ...prev,
            [colKey]: !prev[colKey]
        }));
    };

    const handleSelectAllColumns = () => {
        const allVisible = Object.keys(visibleColumns).reduce((acc, key) => {
            acc[key] = true;
            return acc;
        }, {});
        setVisibleColumns(allVisible);
    };

    const isAllColumnsVisible = Object.values(visibleColumns).every(val => val);
    
    if (loading) return <div>Đang tải dữ liệu...</div>;

    return (
        <div className={styles.adminPage}>
            {showForm ? (
                <CategoryForm 
                    key={editingCategory ? editingCategory.id : 'new'} // Thêm key để React reset form
                    initialData={editingCategory}
                    onSave={handleSave}
                    onCancel={() => { setShowForm(false); setEditingCategory(null); }}
                />
            ) : (
                <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
                        <h1 style={{ margin: 0 }}>Quản lý Danh mục ({filteredCategories.length})</h1>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <button onClick={() => { setEditingCategory(null); setShowForm(true); }} className={styles.addButton} style={{ margin: 0 }}>
                                <FaPlus /> Thêm Danh mục mới
                            </button>

                            {/* Menu Tùy chỉnh ẩn/hiện cột */}
                            <div className={styles.columnSelectorWrapper} ref={dropdownRef}>
                                <button onClick={() => setShowColumnDropdown(!showColumnDropdown)} className={styles.columnSelectorBtn}>
                                    <FaSlidersH /> Hiển thị cột
                                </button>
                                {showColumnDropdown && (
                                    <div className={styles.columnSelectorDropdown}>
                                        <div className={styles.dropdownOption} onClick={handleSelectAllColumns}>
                                            <input type="checkbox" checked={isAllColumnsVisible} readOnly />
                                            <span style={{ fontWeight: 'bold' }}>Tất cả</span>
                                        </div>
                                        <hr />
                                        <div className={styles.dropdownOption} onClick={() => handleToggleColumn('label')}>
                                            <input type="checkbox" checked={visibleColumns.label} readOnly />
                                            <span>Tên danh mục</span>
                                        </div>
                                        <div className={styles.dropdownOption} onClick={() => handleToggleColumn('value')}>
                                            <input type="checkbox" checked={visibleColumns.value} readOnly />
                                            <span>Slug (ID)</span>
                                        </div>
                                        <div className={styles.dropdownOption} onClick={() => handleToggleColumn('actions')}>
                                            <input type="checkbox" checked={visibleColumns.actions} readOnly />
                                            <span>Hành động</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                    
                    <div className={styles.tableContainer} style={{marginTop: '20px'}}>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    {visibleColumns.label && <th>Tên danh mục</th>}
                                    {visibleColumns.value && <th>Slug (ID)</th>}
                                    {visibleColumns.actions && <th>Hành động</th>}
                                </tr>
                                <tr className={styles.filterRow}>
                                    {visibleColumns.label && (
                                        <td>
                                            <input 
                                                type="text" 
                                                placeholder="Lọc tên..." 
                                                value={colFilters.label} 
                                                onChange={e => setColFilters({ ...colFilters, label: e.target.value })}
                                                className={styles.colFilterInput}
                                            />
                                        </td>
                                    )}
                                    {visibleColumns.value && (
                                        <td>
                                            <input 
                                                type="text" 
                                                placeholder="Lọc slug..." 
                                                value={colFilters.value} 
                                                onChange={e => setColFilters({ ...colFilters, value: e.target.value })}
                                                className={styles.colFilterInput}
                                            />
                                        </td>
                                    )}
                                    {visibleColumns.actions && <td></td>}
                                </tr>
                            </thead>
                            <tbody>
                                {filteredCategories.map(cat => (
                                    <tr key={cat.id}>
                                        {visibleColumns.label && <td>{cat.label}</td>}
                                        {visibleColumns.value && <td>{cat.value}</td>}
                                        {visibleColumns.actions && (
                                            <td>
                                                <button onClick={() => { setEditingCategory(cat); setShowForm(true); }} className={styles.editButton}>Sửa</button>
                                                <button onClick={() => handleDelete(cat.id, cat.label)} className={styles.deleteButton}>Xóa</button>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
}

export default AdminManageCategories;