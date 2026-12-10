// src/admin/components/CategoryForm.jsx

import { useState, useMemo } from 'react';
import styles from '../pages/AdminPages.module.css'; // Giả định bạn có định nghĩa layout trong đây
import { FaTrash, FaPlus } from 'react-icons/fa';

// Hàm chuyển đổi state category thành JSON string với định dạng mong muốn
// Sử dụng useMemo để tối ưu hóa, chỉ tính toán lại khi category thay đổi
const formatCategoryToCode = (category, index) => {
    // Luôn đảm bảo các thuộc tính cơ bản tồn tại
    const safeCategory = {
        label: category.label || '',
        value: category.value || '',
        iconUrl: category.iconUrl || '',
        subcategories: category.subcategories || [],
        specificFields: category.specificFields || [],
    };

    // Hàm an toàn để thay thế chuỗi
    const safeReplace = (str) => (str || '').replace(/'/g, "\\'");

    // 2. Định dạng subcategories
    const subcategories = safeCategory.subcategories
        .filter(sub => sub && sub.label && sub.value)
        .map(sub => `            { label: '${safeReplace(sub.label)}', value: '${safeReplace(sub.value)}' }`);

    const subcategoriesString = subcategories.length > 0
        ? `subcategories: [\n${subcategories.join(',\n')}\n        ],`
        : `subcategories: [],`;

    // 3. Định dạng specificFields
    const specificFields = safeCategory.specificFields
        .filter(field => field && field.name && field.label)
        .map(field => {
            let fieldString = `            {\n                name: '${safeReplace(field.name)}',\n                label: '${safeReplace(field.label)}',\n                type: '${field.type || 'text'}',\n                placeholder: '${safeReplace(field.placeholder)}',`;
            
            if (field.type === 'select') {
                const options = field.options || [];
                if (Array.isArray(options) && options.length > 0) {
                    const optionsString = options
                        .filter(opt => typeof opt === 'string' && opt.trim())
                        .map(opt => `'${safeReplace(opt)}'`)
                        .join(', ');
                    fieldString += `\n                options: [\n                    ${optionsString}\n                ],`;
                } else {
                    fieldString += `\n                options: [],`;
                }
            }

            const validationRules = Object.entries(field.validation || {})
                .filter(([, value]) => value !== '' && value !== null && value !== undefined)
                .map(([key, value]) => {
                    const val = typeof value === 'string' ? `'${value}'` : value;
                    return `${key}: ${val}`;
                })
                .join(', ');
            
            fieldString += `\n                validation: { ${validationRules} }\n            }`;
            return fieldString;
        });

    const specificFieldsString = specificFields.length > 0
        ? `specificFields: [\n${specificFields.join(',\n')}\n        ]`
        : `specificFields: []`;

    // 4. Kết hợp tất cả
    const categoryJson = [
        `// ${index ? `${index}. ` : ''}${safeCategory.label || 'Danh mục chưa đặt tên'}`,
        `    {`,
        `        label: '${safeReplace(safeCategory.label)}',`,
        `        value: '${safeReplace(safeCategory.value)}',`,
        `        iconUrl: '${safeReplace(safeCategory.iconUrl)}',`,
        `        ${subcategoriesString}`,
        `        ${specificFieldsString}`,
        `    },`
    ].join('\n');

    return categoryJson;
};


function CategoryForm({ initialData, onSave, onCancel }) {
    const [category, setCategory] = useState(initialData || {
        label: '', value: '', iconUrl: '', subcategories: [], specificFields: []
    });

    const handleChange = (e) => {
        setCategory({ ...category, [e.target.name]: e.target.value });
    };

    // --- LOGIC QUẢN LÝ CÁC MẢNG ĐỘNG (Subcategories) ---
    const handleSubcategoryChange = (index, field, value) => {
        const newSubcategories = [...category.subcategories];
        newSubcategories[index][field] = value;
        setCategory({ ...category, subcategories: newSubcategories });
    };
    const addSubcategory = () => {
        setCategory({ ...category, subcategories: [...category.subcategories, { label: '', value: '' }] });
    };
    const removeSubcategory = (index) => {
        setCategory({ ...category, subcategories: category.subcategories.filter((_, i) => i !== index) });
    };

    // --- LOGIC CHO SPECIFIC FIELDS ĐÃ ĐƯỢC NÂNG CẤP ---
    const handleFieldChange = (index, fieldName, value) => {
        const newFields = [...category.specificFields];
        newFields[index][fieldName] = value;
        if (fieldName === 'type' && value !== 'select') {
             newFields[index].options = [];
        } 
        if (fieldName === 'type' && value === 'select' && !newFields[index].options) {
             newFields[index].options = [];
        }
        setCategory({ ...category, specificFields: newFields });
    };

    const addField = () => {
        setCategory({ 
            ...category, 
            specificFields: [
                ...category.specificFields, 
                { name: '', label: '', type: 'text', placeholder: '', options: [], validation: {} } 
            ] 
        });
    };

    const removeField = (index) => {
        setCategory({ ...category, specificFields: category.specificFields.filter((_, i) => i !== index) });
    };
    
    // --- LOGIC MỚI CHO OPTIONS CỦA SELECT ---
    const handleOptionChange = (fieldIndex, optionIndex, value) => {
        const newFields = [...category.specificFields];
        if (!Array.isArray(newFields[fieldIndex].options)) {
             newFields[fieldIndex].options = [];
        }
        newFields[fieldIndex].options[optionIndex] = value;
        setCategory({ ...category, specificFields: newFields });
    };
    
    const addOption = (fieldIndex) => {
        const newFields = [...category.specificFields];
        if (!Array.isArray(newFields[fieldIndex].options)) {
             newFields[fieldIndex].options = [];
        }
        newFields[fieldIndex].options.push('');
        setCategory({ ...category, specificFields: newFields });
    };
    
    const removeOption = (fieldIndex, optionIndex) => {
        const newFields = [...category.specificFields];
        newFields[fieldIndex].options = newFields[fieldIndex].options.filter((_, i) => i !== optionIndex);
        setCategory({ ...category, specificFields: newFields });
    };
    
    // Xử lý thay đổi cho Validation của một field (KHÔNG ĐỔI)
    const handleValidationChange = (fieldIndex, ruleName, value) => {
        const newFields = [...category.specificFields];
        const currentValidation = newFields[fieldIndex].validation || {};
        // Đảm bảo Number được lưu đúng kiểu
        const finalValue = ['min', 'max', 'minLength', 'maxLength'].includes(ruleName) ? (value === '' ? '' : Number(value)) : value;
        newFields[fieldIndex].validation = { ...currentValidation, [ruleName]: finalValue };
        setCategory({ ...category, specificFields: newFields });
    };

    // Tối ưu hóa việc tạo code preview
    const codePreview = useMemo(() => formatCategoryToCode(category), [category]);

    // **********************************************
    // THAY ĐỔI Ở ĐÂY: Thêm container bao ngoài để chia 2 cột
    return (
        <div className={styles.categoryFormContainer}> {/* CONTAINER MỚI */}
            
            {/* CỘT FORM */}
            <div className={styles.formColumn}> 
                <h2>{initialData ? `Chỉnh sửa: ${initialData.label}` : 'Tạo Danh Mục Mới'}</h2>
                
                {/* THÔNG TIN CƠ BẢN */}
                <div className={styles.formSection}>
                    <h3>Thông tin cơ bản</h3>
                    <div className={styles.inputGroup}><label>Tên hiển thị</label><input name="label" value={category.label} onChange={handleChange} /></div>
                    <div className={styles.inputGroup}><label>Slug (ID)</label><input name="value" value={category.value} onChange={handleChange} /></div>
                    <div className={styles.inputGroup}><label>Link Icon</label><input name="iconUrl" value={category.iconUrl} onChange={handleChange} /></div>
                </div>

                {/* DANH MỤC CON */}
                <div className={styles.formSection}>
                    <h3>Danh mục con</h3>
                    {category.subcategories.map((sub, index) => (
                        <div key={index} className={styles.dynamicRow}>
                            <input placeholder="Label (VD: Xe máy)" value={sub.label} onChange={(e) => handleSubcategoryChange(index, 'label', e.target.value)} />
                            <input placeholder="Value (VD: xe-may)" value={sub.value} onChange={(e) => handleSubcategoryChange(index, 'value', e.target.value)} />
                            <button onClick={() => removeSubcategory(index)} className={styles.deleteButton}><FaTrash /></button>
                        </div>
                    ))}
                    <button onClick={addSubcategory} className={styles.addButton}><FaPlus /> Thêm danh mục con</button>
                </div>

                {/* CÁC TRƯỜNG ĐẶC THÙ (ĐÃ ĐƯỢC NÂNG CẤP) */}
                <div className={styles.formSection}>
                    <h3>Các trường của Form</h3>
                    {category.specificFields.map((field, index) => (
                        <div key={index} className={styles.fieldBuilder}>
                            <h4>Trường #{index + 1} <button onClick={() => removeField(index)} className={styles.deleteButton}><FaTrash /></button></h4>
                            <div className={styles.grid}>
                                <input placeholder="name (VD: soKmDaDi)" value={field.name} onChange={(e) => handleFieldChange(index, 'name', e.target.value)} />
                                <input placeholder="label (VD: Số km đã đi)" value={field.label} onChange={(e) => handleFieldChange(index, 'label', e.target.value)} />
                                <select value={field.type} onChange={(e) => handleFieldChange(index, 'type', e.target.value)}>
                                    <option value="text">Text</option><option value="number">Number</option>
                                    <option value="price">Price</option><option value="select">Select</option>
                                    <option value="textarea">Textarea</option>
                                </select>
                                <input placeholder="placeholder" value={field.placeholder} onChange={(e) => handleFieldChange(index, 'placeholder', e.target.value)} />
                            </div>
                            
                            {/* === GIAO DIỆN QUẢN LÝ OPTIONS MỚI === */}
                            {field.type === 'select' && (
                                <div className={styles.optionsBuilder}>
                                    <h5>Các lựa chọn (Options)</h5>
                                    {(field.options || []).map((option, optIndex) => (
                                        <div key={optIndex} className={styles.dynamicRow}>
                                            <input 
                                                placeholder={`Lựa chọn ${optIndex + 1}`} 
                                                value={option}
                                                onChange={(e) => handleOptionChange(index, optIndex, e.target.value)}
                                            />
                                            <button onClick={() => removeOption(index, optIndex)} className={styles.deleteButton}><FaTrash /></button>
                                        </div>
                                    ))}
                                    <button onClick={() => addOption(index)} className={styles.addButtonSmall}>
                                        <FaPlus size={12} /> Thêm lựa chọn
                                    </button>
                                </div>
                            )}

                            <h5>Validation Rules</h5>
                            <div className={styles.grid}>
                                <label><input type="checkbox" checked={field.validation?.required || false} onChange={(e) => handleValidationChange(index, 'required', e.target.checked)} /> Required</label>
                                <input type="number" placeholder="Min Length" value={field.validation?.minLength === undefined ? '' : field.validation?.minLength} onChange={(e) => handleValidationChange(index, 'minLength', e.target.value)} />
                                <input type="number" placeholder="Min Value" value={field.validation?.min === undefined ? '' : field.validation?.min} onChange={(e) => handleValidationChange(index, 'min', e.target.value)} />
                                <input type="number" placeholder="Max Value" value={field.validation?.max === undefined ? '' : field.validation?.max} onChange={(e) => handleValidationChange(index, 'max', e.target.value)} />
                            </div>
                        </div>
                    ))}
                    <button onClick={addField} className={styles.addButton}><FaPlus /> Thêm trường</button>
                </div>

                <div className={styles.formActions}>
                    <button onClick={onCancel} className={styles.secondaryButton}>Hủy</button>
                    <button onClick={() => onSave(category)} className={styles.approveButton}>Lưu Danh Mục</button>
                </div>
            </div>

            {/* CỘT PREVIEW */}
            <div className={styles.previewColumn}>
                <h3>✨ Preview Code JSON</h3>
                <pre className={styles.codeBlock}>
                    {codePreview}
                </pre>
            </div>
        </div>
    );
}

export default CategoryForm;