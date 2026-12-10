// FILE: src/admin/components/PostModals.jsx
import React, { useState, useMemo } from 'react';
import modalStyles from '../pages/AdminModals.module.css';

// --- HÀM HELPER CHỐNG SẬP APP ---
const safeFormatString = (val) => {
    if (val === null || val === undefined) return '';
    if (typeof val === 'object') {
        // Xử lý Timestamp của Firebase nếu có
        if (val._seconds != null) {
            return new Date(val._seconds * 1000).toLocaleString('vi-VN');
        }
        // Tránh render trực tiếp Object/Array gây lỗi logic React
        return JSON.stringify(val); 
    }
    return String(val);
};

// --- MODAL TỪ CHỐI ---
export const RejectionModal = ({ isOpen, title, onConfirm, onCancel }) => {
    // Xác định lý do dựa trên ngữ cảnh (Cấm user hoặc Từ chối tin)
    const isBanUser = title && (title.toLowerCase().includes('cấm') || title.toLowerCase().includes('người dùng'));
    
    const commonReasons = isBanUser ? [
        "Spam liên tục",
        "Lừa đảo / Gian lận",
        "Ngôn từ thô tục / Xúc phạm",
        "Tài khoản giả mạo",
        "Lý do khác"
    ] : [
        "Nội dung không phù hợp",
        "Thông tin sai sự thật",
        "Spam / Trùng lặp",
        "Hình ảnh không rõ ràng",
        "Lý do khác"
    ];

    const [selectedReason, setSelectedReason] = useState(commonReasons[0]); 
    const [otherReason, setOtherReason] = useState('');
    
    if (!isOpen) return null;

    const handleSubmit = () => {
        const finalReason = selectedReason === "Lý do khác" ? otherReason.trim() : selectedReason;
        if (!finalReason) return alert("Vui lòng chọn hoặc nhập lý do.");
        onConfirm(finalReason);
    };

    return (
        <div className={modalStyles.modalOverlay}>
            <div className={modalStyles.modalContent} style={{ maxWidth: '500px' }}>
                <h3 style={{ margin: '0 0 10px 0', fontSize: '1.2rem', color: '#1e293b' }}>{title || 'Lý do từ chối'}</h3>
                
                <label style={{ fontSize: '0.9rem', fontWeight: '600', color: '#475569' }}>Lý do chọn nhanh:</label>
                <div className={modalStyles.quickReasons}>
                    {commonReasons.map((r) => (
                        <button
                            key={r}
                            type="button"
                            className={`${modalStyles.quickReasonBtn} ${selectedReason === r ? modalStyles.quickReasonBtnActive : ''}`}
                            onClick={() => setSelectedReason(r)}
                            data-testid="reject-reason-btn"
                        >
                            {r}
                        </button>
                    ))}
                </div>

                {selectedReason === "Lý do khác" && (
                    <textarea 
                        placeholder="Mô tả chi tiết lý do..." 
                        value={otherReason}
                        onChange={(e) => setOtherReason(e.target.value)}
                        className={modalStyles.textarea}
                        data-testid="reject-reason-textarea"
                    />
                )}

                <div className={modalStyles.modalActions} style={{ marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '15px' }}>
                    <button onClick={onCancel} className={modalStyles.btnCancel}>Hủy</button>
                    <button onClick={handleSubmit} className={modalStyles.btnReject} data-testid="reject-confirm-btn">Xác nhận</button>
                </div>
            </div>
        </div>
    );
};

// --- MODAL ẨN TIN ---
export const HideReasonModal = ({ isOpen, onConfirm, onCancel }) => {
    const commonReasons = [
        "Tin rác / Trùng lặp",
        "Lừa đảo",
        "Hàng cấm / Sai chuyên mục",
        "Lý do khác"
    ];

    const [selectedReason, setSelectedReason] = useState(commonReasons[0]);
    const [otherReason, setOtherReason] = useState('');

    if (!isOpen) return null;
    
    const handleSubmit = () => {
        const finalReason = selectedReason === "Lý do khác" ? otherReason.trim() : selectedReason;
        if (!finalReason) return alert("Vui lòng chọn hoặc nhập lý do.");
        onConfirm(finalReason);
    };

    return (
        <div className={modalStyles.modalOverlay}>
            <div className={modalStyles.modalContent} style={{ maxWidth: '500px' }}>
                <h3 style={{ margin: '0 0 10px 0', fontSize: '1.2rem', color: '#1e293b' }}>Lý do ẩn tin</h3>
                
                <label style={{ fontSize: '0.9rem', fontWeight: '600', color: '#475569' }}>Lý do chọn nhanh:</label>
                <div className={modalStyles.quickReasons}>
                    {commonReasons.map((r) => (
                        <button
                            key={r}
                            type="button"
                            className={`${modalStyles.quickReasonBtn} ${selectedReason === r ? modalStyles.quickReasonBtnActive : ''}`}
                            onClick={() => setSelectedReason(r)}
                            data-testid="hide-reason-btn"
                        >
                            {r}
                        </button>
                    ))}
                </div>

                {selectedReason === "Lý do khác" && (
                    <textarea 
                        placeholder="Nhập lý do cụ thể..." 
                        value={otherReason}
                        onChange={(e) => setOtherReason(e.target.value)}
                        className={modalStyles.textarea}
                        data-testid="reject-reason-textarea"
                    />
                )}

                <div className={modalStyles.modalActions} style={{ marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '15px' }}>
                    <button onClick={onCancel} className={modalStyles.btnCancel} data-testid="reject-cancel-btn">Hủy</button>
                    <button onClick={handleSubmit} className={modalStyles.btnReject} data-testid="hide-confirm-btn">Xác nhận ẩn</button>
                </div>
            </div>
        </div>
    );
};

// --- MODAL DUYỆT SỬA ĐỔI (BẢN CHỐNG ĐẠN) ---
export const EditReviewModal = ({ isOpen, post, onApprove, onReject, onClose }) => {
    // 1. LUÔN KHAI BÁO HOOKS Ở ĐẦU
    const [isRejecting, setIsRejecting] = useState(false);
    const [showJson, setShowJson] = useState(false);

    // Chuẩn bị dữ liệu để so sánh
    const currentDataRaw = useMemo(() => {
        if (!post) return {};
        return {
            ...Object.fromEntries(
                Object.keys(post).filter(key => !['id', 'imageUrls', 'pendingData', 'authorId', 'createdAt', 'updatedAt', 'status', 'editStatus', 'category', 'subcategory', 'postType', 'hiddenReason', 'reportCount'].includes(key))
                .map(key => [key, post[key]])
            ),
            name: post.name,
            price: post.price,
            description: post.description,
            streetAddress: post.streetAddress,
            provinceName: post.provinceName || post.province || '', 
            districtName: post.districtName || post.district || '',
            wardName: post.wardName || post.ward || '',
        };
    }, [post]);

    const newDataRaw = post?.pendingData || {};

    // 2. TÌM SỰ KHÁC BIỆT
    const changedFields = useMemo(() => {
        if (!post || !isOpen) return [];

        const changes = [];
        const fieldsToCheck = [
            { key: 'name', label: 'Tiêu đề' },
            { key: 'price', label: 'Giá', format: (val) => val ? Number(val).toLocaleString('vi-VN') + ' đ' : '0 đ' },
            { key: 'description', label: 'Mô tả' },
            { key: 'streetAddress', label: 'Địa chỉ chi tiết' },
            { key: 'provinceName', label: 'Tỉnh/Thành phố' },
            { key: 'districtName', label: 'Quận/Huyện' },
            { key: 'wardName', label: 'Phường/Xã' },
        ];

        const allKeys = [...new Set([...Object.keys(currentDataRaw), ...Object.keys(newDataRaw)])];
        const checkedKeys = fieldsToCheck.map(f => f.key);

        // Thêm các trường dynamic khác (ví dụ: số km, hãng xe...) vào list kiểm tra
        allKeys.filter(key => !checkedKeys.includes(key)).forEach(key => {
            fieldsToCheck.push({ key, label: key.charAt(0).toUpperCase() + key.slice(1) });
        });

        fieldsToCheck.forEach(field => {
            const oldVal = currentDataRaw[field.key];
            const newVal = newDataRaw[field.key];
            
            const oldStr = safeFormatString(oldVal);
            const newStr = safeFormatString(newVal);

            if (oldStr !== newStr) {
                changes.push({
                    label: field.label,
                    key: field.key,
                    oldVal: field.format ? field.format(oldVal) : oldStr,
                    newVal: field.format ? field.format(newVal) : newStr,
                });
            }
        });
        return changes;
    }, [currentDataRaw, newDataRaw, post, isOpen]);

    // 3. RETURN NULL SAU KHI ĐÃ GỌI HOOKS
    if (!isOpen || !post || !post.pendingData) return null;

    const handleClose = () => {
        setIsRejecting(false);
        setShowJson(false);
        onClose();
    };

    const handleRejectConfirm = (reason) => {
        setIsRejecting(false);
        onReject(reason);
    };
    
    if (isRejecting) {
        return (
            <RejectionModal 
                isOpen={true}
                title="Lý do Từ chối Sửa đổi"
                onConfirm={handleRejectConfirm}
                onCancel={() => setIsRejecting(false)} 
            />
        );
    }

    return (
        <div className={modalStyles.modalOverlay}>
            <div className={modalStyles.modalContent} style={{maxWidth: '900px'}}> 
                
                <div className={modalStyles.modalHeader}>
                    <div className={modalStyles.modalTitle}>
                        <h3>Duyệt Chỉnh Sửa</h3>
                        <p>Tin: <strong>{post.name}</strong></p>
                    </div>
                    <button 
                        className={modalStyles.jsonToggleBtn} 
                        onClick={() => setShowJson(!showJson)}
                    >
                        {showJson ? 'Xem Bảng So Sánh' : 'Xem JSON Thô'}
                    </button>
                </div>

                <div className={modalStyles.diffContainer}>
                    {showJson ? (
                        <>
                            <div className={modalStyles.diffColumn}>
                                <div className={`${modalStyles.diffHeader} ${modalStyles.old}`}>Dữ liệu CŨ</div>
                                <pre className={modalStyles.jsonPre} style={{maxHeight: '400px', overflowY: 'auto'}}>
                                    {JSON.stringify(currentDataRaw, null, 2)}
                                </pre> 
                            </div>
                            <div className={modalStyles.diffColumn}>
                                <div className={`${modalStyles.diffHeader} ${modalStyles.new}`}>Dữ liệu MỚI</div>
                                <pre className={modalStyles.jsonPre} style={{maxHeight: '400px', overflowY: 'auto'}}>
                                    {JSON.stringify(newDataRaw, null, 2)}
                                </pre>
                            </div>
                        </>
                    ) : (
                        <div style={{width: '100%', maxHeight: '500px', overflowY: 'auto'}}>
                            <table className={modalStyles.compareTable}>
                                <thead>
                                    <tr>
                                        <th style={{width: '20%'}}>Trường thông tin</th>
                                        <th style={{width: '40%', color: '#d9534f'}}>Nội dung Cũ</th>
                                        <th style={{width: '40%', color: '#28a745'}}>Nội dung Mới</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {changedFields.length > 0 ? (
                                        changedFields.map((field) => (
                                            <tr key={field.key} className={modalStyles.changedRow}>
                                                <td className={modalStyles.fieldLabel}>{field.label}</td>
                                                <td className={modalStyles.fieldValue}>{field.oldVal || <em>(Trống)</em>}</td>
                                                <td className={modalStyles.fieldValue} style={{fontWeight: 'bold'}}>{field.newVal}</td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="3" style={{textAlign: 'center', padding: '20px', color: '#888'}}>
                                                Không phát hiện thay đổi nội dung chính. <br/>(Có thể chỉ thay đổi ảnh hoặc các trường ẩn, hãy kiểm tra JSON)
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className={modalStyles.modalActions}>
                    <button onClick={handleClose} className={modalStyles.btnCancel}>Đóng</button>
                    <button onClick={() => setIsRejecting(true)} className={modalStyles.btnReject}>Từ chối</button>
                    <button onClick={onApprove} className={modalStyles.btnApprove}>Duyệt ngay</button>
                </div>
            </div>
        </div>
    );
};