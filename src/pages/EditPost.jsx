// src/pages/EditPost.jsx
// Giao diện đồng bộ với CreatePost.jsx mới

import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCategories } from '../contexts/CategoryContext';
import styles from '../components/CreatePost.module.css';
import CustomInputField from '../components/CustomInputField';
import SearchableSelectionDialog from '../components/SearchableSelectionDialog';

import watermarkLogo from '../assets/raovat24h_header_logo_watermark.png';

// YARL - Thư viện xem ảnh (dùng chung với trang Product Detail)
import Lightbox from 'yet-another-react-lightbox';
import LightboxZoom from 'yet-another-react-lightbox/plugins/zoom';
import LightboxThumbnails from 'yet-another-react-lightbox/plugins/thumbnails';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/thumbnails.css';

import { getPostById, updatePost } from '../services/postService';
import { fetchProvinces, fetchDistricts, fetchWards } from '../services/locationService';
import { numberToVietnameseWords, formatNumber } from '../utils/formatters';
import {
    FaTag, FaDollarSign, FaAlignLeft, FaInfoCircle, FaRulerCombined,
    FaBed, FaBath, FaCompass, FaCar, FaCalendarAlt, FaCogs, FaPaw,
    FaUser, FaMapMarkerAlt, FaClock, FaPalette, FaList
} from 'react-icons/fa';

// Hàm helper lấy icon cho từng trường nhập liệu
const getFieldIcon = (fieldName) => {
    switch (fieldName) {
        case 'name': case 'title': return FaTag;
        case 'price': case 'mucLuong': return FaDollarSign;
        case 'description': return FaAlignLeft;
        case 'condition': case 'loaiHinh': case 'loaiThucPham': case 'xuatXu': return FaInfoCircle;
        case 'dienTich': case 'kichThuoc': case 'kichCo': return FaRulerCombined;
        case 'soPhongNgu': return FaBed;
        case 'soPhongVeSinh': return FaBath;
        case 'huongNha': return FaCompass;
        case 'hangXe': case 'hang': case 'hangSanXuat': return FaCar;
        case 'namSanXuat': case 'tuoi': case 'hanSuDung': return FaCalendarAlt;
        case 'soKmDaDi': case 'loaiNhienLieu': case 'loaiHopSo': return FaCogs;
        case 'baoHanh': return FaClock;
        case 'giongLoai': case 'gioiTinh': return FaPaw;
        case 'doiTuong': case 'capBac': case 'kinhNghiem': return FaUser;
        case 'mauSac': return FaPalette;
        case 'province': case 'district': case 'ward': case 'streetAddress': return FaMapMarkerAlt;
        default: return FaList;
    }
};

// Component hiển thị các trường đặc thù dùng CustomInputField
const SpecificFields = ({
    fields, formData, handleChange, errors,
    isDescriptionGuideVisible, onFocus, onBlur, onSelectClick
}) => {
    return fields.map((field) => {
        const IconComponent = getFieldIcon(field.name);

        let inputType = field.type;
        if (field.type === 'price') inputType = 'price';
        else if (field.type === 'textarea') inputType = 'textarea';
        else if (field.type === 'select') inputType = 'select-dialog';
        else if (field.type === 'number') inputType = 'number';
        else inputType = 'text';

        const fieldOptions = field.options || [];

        return (
            <div key={field.name} style={{ marginBottom: '20px' }}>
                <CustomInputField
                    label={field.label}
                    icon={IconComponent}
                    type={inputType}
                    name={field.name}
                    value={formData[field.name]}
                    displayValue={field.type === 'select' ? formData[field.name] : undefined}
                    onClick={field.type === 'select' ? () => onSelectClick(field.name) : undefined}
                    onChange={handleChange}
                    error={errors[field.name]}
                    required={field.validation?.required}
                    options={fieldOptions}
                    placeholder={field.placeholder}
                    onFocus={() => onFocus(field.name)}
                    onBlur={() => onBlur(field.name)}
                    displayPrice={formData.displayPrice}
                    rawPrice={formData.rawPrice}
                />
                {field.name === 'description' && (
                    <>
                        <p className={styles.charCounter}>{(formData.description || '').length}/1500 kí tự</p>
                        {isDescriptionGuideVisible && (
                            <div className={styles.guideBox}>
                                <h4 style={{ color: 'white', backgroundColor: '#007bff', padding: '5px 10px', borderRadius: '4px', margin: '0 0 10px 0', fontSize: '1rem' }}>Không cho phép</h4>
                                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                                    <li>Sản phẩm cấm, hạn chế hoặc giả/nhái.</li>
                                    <li>Thông tin trùng lặp với tin cũ.</li>
                                    <li>Chứa số điện thoại, website, hoặc các từ ngữ không phù hợp.</li>
                                </ul>
                            </div>
                        )}
                    </>
                )}
            </div>
        );
    });
};


function EditPost() {
    const { productId } = useParams();
    const navigate = useNavigate();
    const { userProfile } = useAuth();
    const { categories } = useCategories();
    const fileInputRef = useRef(null);
    const formRef = useRef(null);
    const watermarkImgRef = useRef(null);

    const [formData, setFormData] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedSubcategory, setSelectedSubcategory] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errors, setErrors] = useState({});

    // Địa chỉ
    const [provinces, setProvinces] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [wards, setWards] = useState([]);
    const [selectedProvinceCode, setSelectedProvinceCode] = useState(null);
    const [selectedDistrictCode, setSelectedDistrictCode] = useState(null);
    const [activeDialog, setActiveDialog] = useState(null);
    const activeSpecificField = selectedCategory?.specificFields?.find(f => f.name === activeDialog);

    // Ảnh hiện có (URL từ server) và ảnh mới (File objects)
    const [existingImageUrls, setExistingImageUrls] = useState([]);   // URL ảnh cũ (Cloudinary)
    const [newImageFiles, setNewImageFiles] = useState([]);             // File ảnh mới
    const [newImagePreviewUrls, setNewImagePreviewUrls] = useState([]); // blob URL ảnh mới
    const [newImageWatermarkedUrls, setNewImageWatermarkedUrls] = useState([]); // data URL đã watermark (ảnh mới)
    const MAX_IMAGES = 12;

    // YARL lightbox
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState(0);

    // Drag & Drop
    const [dragSrcType, setDragSrcType] = useState(null); // 'existing' | 'new'
    const [dragSrcIndex, setDragSrcIndex] = useState(null);

    // UI state
    const [isDescriptionGuideVisible, setIsDescriptionGuideVisible] = useState(false);

    // --- LOAD WATERMARK ---
    useEffect(() => {
        const wm = new Image();
        wm.src = watermarkLogo;
        wm.onload = () => { watermarkImgRef.current = wm; };
    }, []);

    // --- LOAD DỮ LIỆU TIN ĐĂNG ---
    useEffect(() => {
        const loadData = async () => {
            if (!userProfile || categories.length === 0) return;
            setLoading(true);
            try {
                const draftDataString = sessionStorage.getItem('draftDataToEdit');
                let postData;
                if (draftDataString) {
                    postData = JSON.parse(draftDataString);
                    sessionStorage.removeItem('draftDataToEdit');
                } else {
                    postData = await getPostById(productId);
                }

                if (!postData || postData.authorId !== userProfile.uid) {
                    alert('Không tìm thấy tin hoặc bạn không có quyền sửa.');
                    return navigate('/quan-ly-tin');
                }

                setFormData({
                    ...postData,
                    rawPrice: postData.price?.toString() || '0',
                    displayPrice: formatNumber(postData.price || 0)
                });
                setExistingImageUrls(postData.imageUrls || []);

                const categoryConfig = categories.find(cat => cat.value === postData.category);
                const subcategoryConfig = categoryConfig?.subcategories.find(sub => sub.value === postData.subcategory);
                setSelectedCategory(categoryConfig);
                setSelectedSubcategory(subcategoryConfig);

                // Tải địa chỉ
                const allProvinces = await fetchProvinces();
                setProvinces(allProvinces);
                if (postData.provinceCode) {
                    setSelectedProvinceCode(postData.provinceCode);
                    const allDistricts = await fetchDistricts(postData.provinceCode);
                    setDistricts(allDistricts);
                    if (postData.districtCode) {
                        setSelectedDistrictCode(postData.districtCode);
                        const allWards = await fetchWards(postData.districtCode);
                        setWards(allWards);
                    }
                }
            } catch (error) {
                console.error('Lỗi khi tải dữ liệu tin đăng:', error);
                alert('Không thể tải dữ liệu. Vui lòng thử lại.');
                navigate('/quan-ly-tin');
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [productId, userProfile, categories, navigate]);

    useEffect(() => {
        if (!selectedProvinceCode) return;
        setDistricts([]);
        fetchDistricts(selectedProvinceCode).then(setDistricts);
    }, [selectedProvinceCode]);

    useEffect(() => {
        if (!selectedDistrictCode) return;
        setWards([]);
        fetchWards(selectedDistrictCode).then(setWards);
    }, [selectedDistrictCode]);

    // Dọn blob URLs khi unmount
    useEffect(() => {
        return () => newImagePreviewUrls.forEach(url => URL.revokeObjectURL(url));
    }, [newImagePreviewUrls]);

    // --- WATERMARK HELPER ---
    const createWatermarkedPreviewUrl = (file) => {
        return new Promise((resolve) => {
            const objUrl = URL.createObjectURL(file);
            const img = new Image();
            img.src = objUrl;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                canvas.width = img.width;
                canvas.height = img.height;
                ctx.drawImage(img, 0, 0);
                URL.revokeObjectURL(objUrl);
                const wm = watermarkImgRef.current;
                if (wm) {
                    const wWidth = img.width * 0.2;
                    const wHeight = (wm.height / wm.width) * wWidth;
                    ctx.globalAlpha = 0.35;
                    ctx.drawImage(wm, (img.width - wWidth) / 2, (img.height - wHeight) / 2, wWidth, wHeight);
                    ctx.globalAlpha = 1.0;
                }
                resolve(canvas.toDataURL(file.type || 'image/jpeg', 0.88));
            };
            img.onerror = () => { URL.revokeObjectURL(objUrl); resolve(''); };
        });
    };

    // Watermark cho tất cả ảnh cũ (gọi cho slide lightbox)
    const allLightboxSlides = [
        ...existingImageUrls.map((url, i) => ({ src: url, alt: `Ảnh ${i + 1}` })),
        ...newImageWatermarkedUrls.map((url, i) => ({ src: url, alt: `Ảnh mới ${i + 1}` }))
    ];

    // --- HANDLERS FORM ---
    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === 'price') {
            const rawValue = value.replace(/\D/g, '');
            setFormData(prev => ({ ...prev, rawPrice: rawValue, displayPrice: formatNumber(rawValue) }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleProvinceSelect = (provinceCode, provinceName) => {
        setSelectedProvinceCode(provinceCode);
        setFormData(prev => ({
            ...prev, province: provinceName, provinceCode,
            district: '', districtCode: '', ward: ''
        }));
        setSelectedDistrictCode(null);
    };

    const handleDistrictSelect = (districtCode, districtName) => {
        setSelectedDistrictCode(districtCode);
        setFormData(prev => ({ ...prev, district: districtName, districtCode, ward: '' }));
    };

    const handleWardSelect = (wardName) => {
        setFormData(prev => ({ ...prev, ward: wardName }));
    };

    // --- HANDLERS ẢNH ---
    const addNewFiles = async (files) => {
        const validFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
        const totalCurrent = existingImageUrls.length + newImageFiles.length;
        const remaining = MAX_IMAGES - totalCurrent;
        if (validFiles.length > remaining) {
            alert(`Tổng số ảnh không được vượt quá ${MAX_IMAGES}.`);
        }
        const filesToAdd = validFiles.slice(0, remaining);
        if (filesToAdd.length === 0) return;

        const newPreview = filesToAdd.map(f => URL.createObjectURL(f));
        const newWatermarked = await Promise.all(filesToAdd.map(f => createWatermarkedPreviewUrl(f)));

        setNewImageFiles(prev => [...prev, ...filesToAdd]);
        setNewImagePreviewUrls(prev => [...prev, ...newPreview]);
        setNewImageWatermarkedUrls(prev => [...prev, ...newWatermarked]);
    };

    const handleImageChange = async (e) => { await addNewFiles(e.target.files); e.target.value = null; };

    const handleRemoveExisting = (index) => {
        setExistingImageUrls(prev => prev.filter((_, i) => i !== index));
        if (lightboxOpen) setLightboxOpen(false);
    };

    const handleRemoveNew = (index) => {
        URL.revokeObjectURL(newImagePreviewUrls[index]);
        setNewImageFiles(prev => prev.filter((_, i) => i !== index));
        setNewImagePreviewUrls(prev => prev.filter((_, i) => i !== index));
        setNewImageWatermarkedUrls(prev => prev.filter((_, i) => i !== index));
        if (lightboxOpen) setLightboxOpen(false);
    };

    // Drag & Drop sắp xếp (tách riêng existing và new, không cross-drag)
    const handleDragStart = (e, type, index) => {
        setDragSrcType(type); setDragSrcIndex(index);
        e.dataTransfer.effectAllowed = 'move';
    };
    const handleDragEnd = () => { setDragSrcType(null); setDragSrcIndex(null); };

    const handleDropExisting = (e, dropIndex) => {
        e.preventDefault();
        if (dragSrcType !== 'existing' || dragSrcIndex === null || dragSrcIndex === dropIndex) {
            setDragSrcType(null); setDragSrcIndex(null); return;
        }
        setExistingImageUrls(prev => {
            const a = [...prev];
            const [removed] = a.splice(dragSrcIndex, 1);
            a.splice(dropIndex, 0, removed);
            return a;
        });
        setDragSrcType(null); setDragSrcIndex(null);
    };

    const handleDropNew = (e, dropIndex) => {
        e.preventDefault();
        if (dragSrcType !== 'new' || dragSrcIndex === null || dragSrcIndex === dropIndex) {
            setDragSrcType(null); setDragSrcIndex(null); return;
        }
        const reorder = (arr) => {
            const a = [...arr];
            const [removed] = a.splice(dragSrcIndex, 1);
            a.splice(dropIndex, 0, removed);
            return a;
        };
        setNewImageFiles(prev => reorder(prev));
        setNewImagePreviewUrls(prev => reorder(prev));
        setNewImageWatermarkedUrls(prev => reorder(prev));
        setDragSrcType(null); setDragSrcIndex(null);
    };

    // Đặt làm ảnh bìa (chuyển lên đầu mảng existing)
    const handleMakeExistingCover = (index) => {
        if (index === 0) return;
        setExistingImageUrls(prev => [prev[index], ...prev.filter((_, i) => i !== index)]);
    };

    // Đặt ảnh mới đầu tiên lên đầu existing (làm ảnh bìa tổng)
    const handleMakeNewCover = (index) => {
        const newUrls = [...newImageFiles];
        const newPrev = [...newImagePreviewUrls];
        const newWm = [...newImageWatermarkedUrls];
        setNewImageFiles([newUrls[index], ...newUrls.filter((_, i) => i !== index)]);
        setNewImagePreviewUrls([newPrev[index], ...newPrev.filter((_, i) => i !== index)]);
        setNewImageWatermarkedUrls([newWm[index], ...newWm.filter((_, i) => i !== index)]);
    };

    // --- VALIDATION ---
    const validateForm = () => {
        const newErrors = {};
        if (!selectedCategory) return false;

        selectedCategory.specificFields.forEach(field => {
            if (field.name === 'price') return;
            const rules = field.validation;
            const value = formData[field.name] || '';
            if (rules?.required && value.trim() === '') {
                newErrors[field.name] = `${field.label} là bắt buộc.`;
            } else if (rules?.minLength && value.length < rules.minLength) {
                newErrors[field.name] = `${field.label} phải có ít nhất ${rules.minLength} ký tự.`;
            }
        });

        const priceField = selectedCategory.specificFields.find(f => f.name === 'price');
        if (priceField?.validation) {
            const rules = priceField.validation;
            const priceValue = Number(formData.rawPrice);
            if (rules.required && (!formData.rawPrice || priceValue === 0)) {
                newErrors.price = rules.errorMessage || 'Giá là bắt buộc.';
            }
        }

        if (!formData.province) newErrors.province = 'Vui lòng chọn Tỉnh/Thành phố.';
        if (!formData.district) newErrors.district = 'Vui lòng chọn Quận/Huyện.';
        if (!formData.ward) newErrors.ward = 'Vui lòng chọn Phường/Xã.';

        const totalImages = existingImageUrls.length + newImageFiles.length;
        if (totalImages === 0) newErrors.images = 'Vui lòng đăng ít nhất 1 ảnh.';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // --- XEM TRƯỚC ---
    const handlePreview = () => {
        if (!validateForm()) return;
        const previewData = {
            ...formData,
            price: Number(formData.rawPrice) || 0,
            imageUrls: [...existingImageUrls, ...newImagePreviewUrls],
            authorDisplayName: userProfile.displayName,
            authorAvatarUrl: userProfile.avatarUrl,
            authorPhoneNumber: userProfile.phoneNumber,
            authorId: userProfile.uid,
            createdAt: formData.createdAt,
            id: 'preview-id',
        };
        sessionStorage.setItem('postPreviewData', JSON.stringify(previewData));
        window.open('/xem-truoc', '_blank');
    };

    // --- LƯU THAY ĐỔI ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validateForm()) {
            const firstErrorField = document.querySelector(`.${styles.inputError}`);
            if (firstErrorField) firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        setLoading(true);
        try {
            const response = await updatePost(productId, formData, existingImageUrls, newImageFiles, userProfile);
            alert(response.message || 'Cập nhật tin đăng thành công!');
            navigate('/quan-ly-tin');
        } catch (error) {
            console.error('Lỗi khi cập nhật tin:', error);
            alert(`Cập nhật thất bại: ${error.response?.data?.message || error.message}`);
        } finally {
            setLoading(false);
        }
    };

    if (loading || !formData) {
        return (
            <div style={{ textAlign: 'center', padding: '80px', color: '#666' }}>
                <div className={styles.loadingSpinner} style={{ margin: '0 auto 16px' }} />
                Đang tải dữ liệu tin đăng...
            </div>
        );
    }

    const totalImages = existingImageUrls.length + newImageFiles.length;
    // Ảnh đầu tiên (bìa) ưu tiên existing trước, nếu không có thì new
    const isCoverExisting = existingImageUrls.length > 0;

    return (
        <>
            {/* --- FORM CHÍNH --- */}
            <div className={styles.formContainer}>
                <button onClick={() => navigate('/quan-ly-tin')} className={styles.backButton}>
                    &larr; Quay lại Quản lý tin
                </button>
                <h1 style={{ textAlign: 'center' }}>
                    {`Chỉnh sửa tin: "${selectedSubcategory?.label || ''}"`}
                </h1>
                <form ref={formRef} onSubmit={handleSubmit} noValidate>
                    <div className={styles.formGrid}>

                        {/* CỘT TRÁI - ẢNH */}
                        <div className={styles.imageColumn}>
                            <h3 className={styles.sectionTitle}>Hình ảnh ({totalImages}/{MAX_IMAGES})</h3>
                            <div
                                className={styles.imageUploadSection}
                                onClick={() => fileInputRef.current.click()}
                                onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = '#ffba00'; }}
                                onDragLeave={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = '#e0e0e0'; }}
                                onDrop={async (e) => { e.preventDefault(); e.currentTarget.style.borderColor = '#e0e0e0'; await addNewFiles(e.dataTransfer.files); }}
                            >
                                <span className={styles.imageUploadIcon}>📸</span>
                                <p className={styles.imageUploadText}>Kéo &amp; Thả ảnh vào đây hoặc click để thêm ảnh</p>
                                <input type="file" className={styles.imageInput} onChange={handleImageChange} multiple accept="image/*" ref={fileInputRef} />
                            </div>

                            {/* --- DANH SÁCH ẢNH CŨ (TỪ SERVER) --- */}
                            {existingImageUrls.length > 0 && (
                                <>
                                    <p style={{ fontSize: '0.82rem', color: '#888', margin: '14px 0 6px', fontWeight: 600 }}>Ảnh hiện tại</p>
                                    <div className={styles.imageListContainer}>
                                        {existingImageUrls.map((url, index) => (
                                            <div
                                                key={`exist-${index}`}
                                                className={`${styles.imageListItem} ${dragSrcType === 'existing' && dragSrcIndex === index ? styles.imageListItemDragging : ''}`}
                                                onDragOver={(e) => e.preventDefault()}
                                                onDrop={(e) => handleDropExisting(e, index)}
                                            >
                                                {/* Thumbnail click để mở lightbox */}
                                                <div
                                                    className={styles.imageListThumb}
                                                    onClick={() => { setLightboxIndex(index); setLightboxOpen(true); }}
                                                >
                                                    <img src={url} alt={`Ảnh ${index + 1}`} />
                                                    {index === 0 && isCoverExisting && (
                                                        <span className={styles.coverBadge}>Ảnh bìa</span>
                                                    )}
                                                </div>

                                                <div className={styles.imageListInfo}>
                                                    <span className={styles.imageListNum}>Ảnh {index + 1}</span>
                                                    <span className={styles.imageListName} style={{ color: '#aaa', fontSize: '0.78rem' }}>Ảnh hiện tại</span>
                                                </div>

                                                {/* Nút đặt làm ảnh bìa */}
                                                {index > 0 && (
                                                    <button
                                                        type="button"
                                                        className={styles.makeCoverBtn}
                                                        style={{ fontSize: '0.7rem', padding: '4px 8px' }}
                                                        onClick={() => handleMakeExistingCover(index)}
                                                        title="Đặt làm ảnh bìa"
                                                    >
                                                        Bìa
                                                    </button>
                                                )}

                                                {/* Nút xóa */}
                                                <button
                                                    type="button"
                                                    className={styles.imageListDeleteBtn}
                                                    onClick={() => handleRemoveExisting(index)}
                                                    title="Xóa ảnh"
                                                >
                                                    &times;
                                                </button>

                                                {/* Núm kéo */}
                                                <div
                                                    className={styles.dragHandle}
                                                    draggable={true}
                                                    onDragStart={(e) => handleDragStart(e, 'existing', index)}
                                                    onDragEnd={handleDragEnd}
                                                    title="Kéo để sắp xếp"
                                                >
                                                    ⠿
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}

                            {/* --- DANH SÁCH ẢNH MỚI THÊM VÀO --- */}
                            {newImageWatermarkedUrls.length > 0 && (
                                <>
                                    <p style={{ fontSize: '0.82rem', color: '#888', margin: '14px 0 6px', fontWeight: 600 }}>Ảnh mới thêm</p>
                                    <div className={styles.imageListContainer}>
                                        {newImageWatermarkedUrls.map((wmUrl, index) => {
                                            const globalIndex = existingImageUrls.length + index;
                                            const isCoverNew = existingImageUrls.length === 0 && index === 0;
                                            return (
                                                <div
                                                    key={`new-${index}`}
                                                    className={`${styles.imageListItem} ${dragSrcType === 'new' && dragSrcIndex === index ? styles.imageListItemDragging : ''}`}
                                                    onDragOver={(e) => e.preventDefault()}
                                                    onDrop={(e) => handleDropNew(e, index)}
                                                >
                                                    <div
                                                        className={styles.imageListThumb}
                                                        onClick={() => { setLightboxIndex(globalIndex); setLightboxOpen(true); }}
                                                    >
                                                        <img src={wmUrl} alt={`Ảnh mới ${index + 1}`} />
                                                        {isCoverNew && <span className={styles.coverBadge}>Ảnh bìa</span>}
                                                    </div>

                                                    <div className={styles.imageListInfo}>
                                                        <span className={styles.imageListNum}>Ảnh mới {index + 1}</span>
                                                        <span className={styles.imageListName}>{newImageFiles[index]?.name}</span>
                                                    </div>

                                                    {existingImageUrls.length === 0 && index > 0 && (
                                                        <button
                                                            type="button"
                                                            className={styles.makeCoverBtn}
                                                            style={{ fontSize: '0.7rem', padding: '4px 8px' }}
                                                            onClick={() => handleMakeNewCover(index)}
                                                            title="Đặt làm ảnh bìa"
                                                        >
                                                            Bìa
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        className={styles.imageListDeleteBtn}
                                                        onClick={() => handleRemoveNew(index)}
                                                        title="Xóa ảnh"
                                                    >
                                                        &times;
                                                    </button>

                                                    <div
                                                        className={styles.dragHandle}
                                                        draggable={true}
                                                        onDragStart={(e) => handleDragStart(e, 'new', index)}
                                                        onDragEnd={handleDragEnd}
                                                        title="Kéo để sắp xếp"
                                                    >
                                                        ⠿
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </>
                            )}

                            {/* YARL Lightbox */}
                            <Lightbox
                                open={lightboxOpen}
                                close={() => setLightboxOpen(false)}
                                slides={allLightboxSlides}
                                index={lightboxIndex}
                                on={{ view: ({ index: i }) => setLightboxIndex(i) }}
                                plugins={[LightboxZoom, LightboxThumbnails]}
                                zoom={{ maxZoomPixelRatio: 3 }}
                                thumbnails={{ border: 0, borderRadius: 4 }}
                            />

                            {errors.images && <p className={styles.errorText} style={{ textAlign: 'center', marginTop: 8 }}>{errors.images}</p>}
                        </div>

                        {/* CỘT PHẢI - FORM */}
                        <div className={styles.formFieldsSection}>
                            {/* Hiển thị danh mục (chỉ đọc) */}
                            <CustomInputField
                                label="Danh mục (Không thể thay đổi)"
                                icon={FaList}
                                type="text"
                                name="categoryDisplay"
                                value={`${selectedCategory?.label || ''} › ${selectedSubcategory?.label || ''}`}
                                disabled={true}
                            />
                            <hr className={styles.sectionDivider} />
                            <h3 className={styles.sectionTitle}>Thông tin sản phẩm</h3>

                            {selectedCategory && (
                                <SpecificFields
                                    fields={selectedCategory.specificFields}
                                    formData={formData}
                                    handleChange={handleChange}
                                    errors={errors}
                                    isDescriptionGuideVisible={isDescriptionGuideVisible}
                                    onFocus={(fieldName) => {
                                        if (fieldName === 'description') setIsDescriptionGuideVisible(true);
                                    }}
                                    onBlur={(fieldName) => {
                                        if (fieldName === 'description') setIsDescriptionGuideVisible(false);
                                    }}
                                    onSelectClick={(fieldName) => setActiveDialog(fieldName)}
                                />
                            )}

                            <hr className={styles.sectionDivider} />
                            <h3 className={styles.sectionTitle}>Địa chỉ</h3>

                            <CustomInputField
                                label="Tỉnh/Thành phố"
                                icon={FaMapMarkerAlt}
                                type="select-dialog"
                                name="province"
                                value={selectedProvinceCode || ''}
                                displayValue={formData.province}
                                onClick={() => setActiveDialog('province')}
                                error={errors.province}
                                required={true}
                                placeholder="-- Chọn Tỉnh/Thành phố --"
                            />
                            <CustomInputField
                                label="Quận/Huyện"
                                icon={FaMapMarkerAlt}
                                type="select-dialog"
                                name="district"
                                value={selectedDistrictCode || ''}
                                displayValue={formData.district}
                                onClick={() => {
                                    if (!selectedProvinceCode) { alert('Vui lòng chọn Tỉnh/Thành phố trước.'); return; }
                                    setActiveDialog('district');
                                }}
                                error={errors.district}
                                required={true}
                                disabled={!selectedProvinceCode}
                                placeholder="-- Chọn Quận/Huyện --"
                            />
                            <CustomInputField
                                label="Phường/Xã"
                                icon={FaMapMarkerAlt}
                                type="select-dialog"
                                name="ward"
                                value={formData.ward || ''}
                                displayValue={formData.ward}
                                onClick={() => {
                                    if (!selectedDistrictCode) { alert('Vui lòng chọn Quận/Huyện trước.'); return; }
                                    setActiveDialog('ward');
                                }}
                                error={errors.ward}
                                required={true}
                                disabled={!selectedDistrictCode}
                                placeholder="-- Chọn Phường/Xã --"
                            />
                            <CustomInputField
                                label="Địa chỉ cụ thể (Không bắt buộc)"
                                icon={FaMapMarkerAlt}
                                type="text"
                                name="streetAddress"
                                value={formData.streetAddress || ''}
                                onChange={handleChange}
                                placeholder="VD: Số nhà 123, đường ABC, ngõ 45"
                            />
                        </div>
                    </div>

                    {/* --- THANH ĐIỀU KHIỂN DƯỚI CÙNG --- */}
                    <div className={styles.footerActions}>
                        <div /> {/* Spacer */}
                        <div className={styles.submitActions}>
                            <button type="button" onClick={handlePreview} className={styles.secondaryButton}>
                                Xem trước
                            </button>
                            <button type="submit" disabled={loading} className={styles.submitButton}>
                                {loading ? 'Đang lưu...' : 'Lưu Thay Đổi'}
                            </button>
                        </div>
                    </div>
                </form>
            </div>

            {/* --- CÁC DIALOG CHỌN ĐỊA CHỈ --- */}
            <SearchableSelectionDialog
                isOpen={activeDialog === 'province'}
                onClose={() => setActiveDialog(null)}
                title="Chọn Tỉnh / Thành phố"
                options={provinces.map(p => ({ value: p.code, label: p.name }))}
                selectedValue={selectedProvinceCode}
                onSelect={(option) => handleProvinceSelect(option.value, option.label)}
            />
            <SearchableSelectionDialog
                isOpen={activeDialog === 'district'}
                onClose={() => setActiveDialog(null)}
                title="Chọn Quận / Huyện"
                options={districts.map(d => ({ value: d.code, label: d.name }))}
                selectedValue={selectedDistrictCode}
                onSelect={(option) => handleDistrictSelect(option.value, option.label)}
            />
            <SearchableSelectionDialog
                isOpen={activeDialog === 'ward'}
                onClose={() => setActiveDialog(null)}
                title="Chọn Phường / Xã"
                options={wards.map(w => ({ value: w.name, label: w.name }))}
                selectedValue={formData.ward}
                onSelect={(option) => handleWardSelect(option.value)}
            />

            {/* Dialog động cho các trường đặc thù */}
            {activeSpecificField && (
                <SearchableSelectionDialog
                    isOpen={!!activeSpecificField}
                    onClose={() => setActiveDialog(null)}
                    title={`Chọn ${activeSpecificField.label}`}
                    options={activeSpecificField.options}
                    selectedValue={formData[activeDialog]}
                    onSelect={(option) => {
                        const optVal = typeof option === 'object' ? option.value : option;
                        setFormData(prev => ({ ...prev, [activeDialog]: optVal }));
                        setActiveDialog(null);
                    }}
                />
            )}
        </>
    );
}

export default EditPost;