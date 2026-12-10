// src/pages/CreatePost.jsx

import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCategories } from '../contexts/CategoryContext';
import styles from '../components/CreatePost.module.css';
import CustomInputField from '../components/CustomInputField';
import SearchableSelectionDialog from '../components/SearchableSelectionDialog';

import watermarkLogo from '../assets/raovat24h_header_logo_watermark.png';

// YARL - Thư viện xem ảnh (dùng chung với trang Product Detail)
import Lightbox from "yet-another-react-lightbox";
import LightboxZoom from "yet-another-react-lightbox/plugins/zoom";
import LightboxThumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";

import { createPost, saveDraft } from '../services/postService';
import { fetchProvinces, fetchDistricts, fetchWards } from '../services/locationService';
import { numberToVietnameseWords, formatNumber } from '../utils/formatters';
import { MdKeyboardArrowDown } from 'react-icons/md';
import { 
    FaTag, FaDollarSign, FaAlignLeft, FaInfoCircle, FaRulerCombined, 
    FaBed, FaBath, FaCompass, FaCar, FaCalendarAlt, FaCogs, FaPaw, 
    FaUser, FaMapMarkerAlt, FaClock, FaPalette, FaList 
} from 'react-icons/fa';
import lottie from 'lottie-web';
import sparklesJson from '../assets/lottie/sparkles_ai.json';
import sparklesLoopLoaderJson from '../assets/lottie/sparkles_loop_loader_ai.json';
import apiClient from '../api/api';

// Hàm helper lấy icon cho từng trường nhập liệu dựa trên tên trường
const getFieldIcon = (fieldName) => {
    switch (fieldName) {
        case 'name':
        case 'title':
            return FaTag;
        case 'price':
        case 'mucLuong':
            return FaDollarSign;
        case 'description':
        case 'thongSoKyThuat':
            return FaAlignLeft;
        case 'condition':
        case 'loaiHinh':
        case 'loaiThucPham':
        case 'xuatXu':
            return FaInfoCircle;
        case 'dienTich':
        case 'kichThuoc':
        case 'kichCo':
            return FaRulerCombined;
        case 'soPhongNgu':
            return FaBed;
        case 'soPhongVeSinh':
            return FaBath;
        case 'huongNha':
            return FaCompass;
        case 'hangXe':
        case 'hang':
        case 'hangSanXuat':
            return FaCar;
        case 'namSanXuat':
        case 'tuoi':
        case 'hanSuDung':
            return FaCalendarAlt;
        case 'soKmDaDi':
        case 'loaiNhienLieu':
        case 'loaiHopSo':
            return FaCogs;
        case 'baoHanh':
            return FaClock;
        case 'giongLoai':
        case 'gioiTinh':
            return FaPaw;
        case 'doiTuong':
        case 'capBac':
        case 'kinhNghiem':
            return FaUser;
        case 'mauSac':
            return FaPalette;
        case 'province':
        case 'district':
        case 'ward':
        case 'streetAddress':
            return FaMapMarkerAlt;
        default:
            return FaList;
    }
};

// Component phụ trợ hiển thị ảnh động Lottie
const LottieAnimation = ({ animationData, className, style, loop = true, autoplay = true }) => {
    const containerRef = useRef(null);

    useEffect(() => {
        if (!containerRef.current) return;
        const anim = lottie.loadAnimation({
            container: containerRef.current,
            renderer: 'svg',
            loop,
            autoplay,
            animationData
        });
        return () => anim.destroy();
    }, [animationData, loop, autoplay]);

    return <div ref={containerRef} className={className} style={style} />;
};

const SpecificFields = ({ 
    fields, 
    formData, 
    handleChange, 
    errors, 
    isDescriptionGuideVisible, 
    onFocus, 
    onBlur, 
    onAIPress, 
    isGeneratingAI, 
    aiLoadingText,
    onSelectClick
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

        const addon = field.name === 'description' ? (
            <button
                type="button"
                className={styles.aiButton}
                onClick={onAIPress}
                disabled={isGeneratingAI}
                title="Viết mô tả bằng AI"
            >
                <LottieAnimation animationData={sparklesJson} style={{ width: '22px', height: '22px' }} />
            </button>
        ) : null;

        const overlay = isGeneratingAI && field.name === 'description' ? (
            <div className={styles.aiLoaderOverlay}>
                <div className={styles.aiLoaderLottie}>
                    <LottieAnimation animationData={sparklesLoopLoaderJson} style={{ width: '60px', height: '60px' }} />
                </div>
                <p className={styles.aiLoaderText}>{aiLoadingText}</p>
            </div>
        ) : null;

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
                    disabled={isGeneratingAI && field.name === 'description'}
                    onFocus={() => onFocus(field.name)}
                    onBlur={() => onBlur(field.name)}
                    addon={addon}
                    overlay={overlay}
                    displayPrice={formData.displayPrice}
                    rawPrice={formData.rawPrice}
                />
                
                {field.name === 'description' && (
                    <>
                        <p className={styles.charCounter}>{(formData.description || '').length}/1500 kí tự</p>
                        {isDescriptionGuideVisible && (
                            <div className={styles.guideBox}>
                                <h4 style={{ color: "white", backgroundColor: "#007bff", padding: "5px 10px", borderRadius: "4px", margin: "0 0 10px 0", fontSize: "1rem" }}>Không cho phép</h4>
                                <ul style={{ margin: 0, paddingLeft: "20px" }}>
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

const CategorySelector = ({ onSelect }) => {
    const { categories, loading } = useCategories(); 
    const [selectedParentCategory, setSelectedParentCategory] = useState(null);

    if (loading) {
        return (
            <div className={styles.loadingContainer}>
                <div className={styles.loadingSpinner}></div>
                <p>Đang tải danh mục...</p>
            </div>
        );
    }

    if (!selectedParentCategory) {
        return (
            <div className={styles.categorySelectorContainer}>
                <h1 className={styles.selectorHeading}>Bạn muốn đăng tin về gì?</h1>
                <p className={styles.selectorSubheading}>Chọn danh mục lớn phù hợp với sản phẩm của bạn</p>
                
                <div className={styles.categoryGrid}>
                    {categories.map((cat) => (
                        <div 
                            key={cat.value} 
                            className={styles.categoryCard} 
                            onClick={() => setSelectedParentCategory(cat)}
                        >
                            <div className={styles.categoryCardIconWrapper}>
                                {cat.iconUrl ? (
                                    <img 
                                        src={cat.iconUrl} 
                                        alt={cat.label} 
                                        className={styles.categoryCardIconImage} 
                                    />
                                ) : (
                                    <span className={styles.categoryCardIconFallback}>📦</span>
                                )}
                            </div>
                            <h3 className={styles.categoryCardLabel}>{cat.label}</h3>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className={styles.categorySelectorContainer}>
            <button 
                onClick={() => setSelectedParentCategory(null)} 
                className={styles.backToParentsButton}
            >
                &larr; Quay lại danh mục chính
            </button>
            
            <h1 className={styles.selectorHeading}>
                Mục "{selectedParentCategory.label}"
            </h1>
            <p className={styles.selectorSubheading}>
                Chọn chi tiết loại sản phẩm bạn cần đăng tin
            </p>

            <div className={styles.subcategoryGrid}>
                {selectedParentCategory.subcategories.map((sub) => (
                    <div 
                        key={sub.value} 
                        className={styles.subcategoryCard} 
                        onClick={() => onSelect(selectedParentCategory, sub)}
                    >
                        <span className={styles.subcategoryCardDot}></span>
                        <span className={styles.subcategoryCardLabel}>{sub.label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

function CreatePost() {
    const navigate = useNavigate();
    const { userProfile } = useAuth();
    const fileInputRef = useRef(null);
    const formRef = useRef(null); 
    const [draftLoading, setDraftLoading] = useState(false); // State loading cho nút nháp

    const [step, setStep] = useState(1);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedSubcategory, setSelectedSubcategory] = useState(null);

    const [formData, setFormData] = useState({});
    const [errors, setErrors] = useState({});
    const [imageFiles, setImageFiles] = useState([]);
    const [previewUrls, setPreviewUrls] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isDescriptionGuideVisible, setIsDescriptionGuideVisible] = useState(false);
    const [provinces, setProvinces] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [wards, setWards] = useState([]);
    const [selectedProvinceCode, setSelectedProvinceCode] = useState(null);
    const [selectedDistrictCode, setSelectedDistrictCode] = useState(null);
    const [isPostTypeModalOpen, setIsPostTypeModalOpen] = useState(false);
    const [selectedPostType, setSelectedPostType] = useState({ value: 'free', label: 'Đăng tin thường (Miễn phí)' });
    const MAX_IMAGES = 12;
    const [activeDialog, setActiveDialog] = useState(null); // 'province' | 'district' | 'ward' | null
    const activeSpecificField = selectedCategory?.specificFields?.find(f => f.name === activeDialog);

    // --- STATE CHO PREVIEW VÀ LIGHTBOX ---
    const [watermarkedPreviewUrls, setWatermarkedPreviewUrls] = useState([]); // Data URL có watermark để hiển thị
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState(0);
    const [dragSrcIndex, setDragSrcIndex] = useState(null); // Index đang kéo
    const watermarkImgRef = useRef(null); // Cache đối tượng Image watermark

    // --- CÁC STATE PHỤC VỤ TRỢ LÝ AI ---
    const [isGeneratingAI, setIsGeneratingAI] = useState(false);
    const [aiLoadingText, setAiLoadingText] = useState("AI đang phân tích...");
    const [isConsentModalOpen, setIsConsentModalOpen] = useState(false);
    const [isImageSelectModalOpen, setIsImageSelectModalOpen] = useState(false);
    const [aiSelectedIndices, setAiSelectedIndices] = useState([]);

    useEffect(() => {
        fetchProvinces().then(setProvinces);
    }, []);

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

    useEffect(() => {
        return () => previewUrls.forEach((url) => URL.revokeObjectURL(url));
    }, [previewUrls]);

    // Load watermark image một lần duy nhất khi component mount
    useEffect(() => {
        const wm = new Image();
        wm.src = watermarkLogo;
        wm.onload = () => { watermarkImgRef.current = wm; };
    }, []);

    // Tạo data URL có watermark để hiển thị ngay trong preview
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
                    const x = (img.width - wWidth) / 2;
                    const y = (img.height - wHeight) / 2;
                    ctx.globalAlpha = 0.35;
                    ctx.drawImage(wm, x, y, wWidth, wHeight);
                    ctx.globalAlpha = 1.0;
                }
                resolve(canvas.toDataURL(file.type || 'image/jpeg', 0.88));
            };
            img.onerror = () => { URL.revokeObjectURL(objUrl); resolve(''); };
        });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === "price") {
            const rawValue = value.replace(/\D/g, "");
            setFormData((prev) => ({ ...prev, rawPrice: rawValue, displayPrice: formatNumber(rawValue) }));
        } else {
            setFormData({ ...formData, [name]: value });
        }
    };
    
    const handleProvinceChange = (e) => {
        const provinceCode = e.target.value;
        const provinceName = provinceCode ? e.target.options[e.target.selectedIndex].text : "";
        setSelectedProvinceCode(provinceCode);
        setFormData(prev => ({ 
            ...prev, 
            province: provinceName, 
            provinceCode: provinceCode,
            district: "", 
            districtCode: "",
            ward: "" 
        }));
        setSelectedDistrictCode(null);
    };

    const handleDistrictChange = (e) => {
        const districtCode = e.target.value;
        const districtName = districtCode ? e.target.options[e.target.selectedIndex].text : "";
        setSelectedDistrictCode(districtCode);

        setFormData(prev => ({ 
            ...prev, 
            district: districtName, 
            districtCode: districtCode,
            ward: "" 
        }));
    };

    const handleWardChange = (e) => {
        const wardName = e.target.value ? e.target.options[e.target.selectedIndex].text : "";
        setFormData({ ...formData, ward: wardName });
    };

    const handleProvinceSelect = (provinceCode, provinceName) => {
        setSelectedProvinceCode(provinceCode);
        setFormData(prev => ({ 
            ...prev, 
            province: provinceName, 
            provinceCode: provinceCode,
            district: "", 
            districtCode: "",
            ward: "" 
        }));
        setSelectedDistrictCode(null);
    };

    const handleDistrictSelect = (districtCode, districtName) => {
        setSelectedDistrictCode(districtCode);
        setFormData(prev => ({ 
            ...prev, 
            district: districtName, 
            districtCode: districtCode,
            ward: "" 
        }));
    };

    const handleWardSelect = (wardName) => {
        setFormData(prev => ({ ...prev, ward: wardName }));
    };

    // Helper hoán vị 2 phần tử trong mảng
    const swapArr = (arr, i, j) => { const a = [...arr]; [a[i], a[j]] = [a[j], a[i]]; return a; };
    // Helper đưa phần tử lên đầu
    const moveToFront = (arr, i) => [arr[i], ...arr.filter((_, idx) => idx !== i)];

    const handleMoveImage = (index, direction) => {
        if (direction === 'left' && index > 0) {
            setImageFiles(prev => swapArr(prev, index, index - 1));
            setPreviewUrls(prev => swapArr(prev, index, index - 1));
            setWatermarkedPreviewUrls(prev => swapArr(prev, index, index - 1));
        } else if (direction === 'right' && index < previewUrls.length - 1) {
            setImageFiles(prev => swapArr(prev, index, index + 1));
            setPreviewUrls(prev => swapArr(prev, index, index + 1));
            setWatermarkedPreviewUrls(prev => swapArr(prev, index, index + 1));
        } else if (direction === 'cover' && index > 0) {
            setImageFiles(prev => moveToFront(prev, index));
            setPreviewUrls(prev => moveToFront(prev, index));
            setWatermarkedPreviewUrls(prev => moveToFront(prev, index));
        }
    };

    // --- DRAG & DROP SẮP XẾP DANH SÁCH ẢNH ---
    const handleDragStartItem = (e, index) => {
        setDragSrcIndex(index);
        e.dataTransfer.effectAllowed = 'move';
    };
    const handleDragOverItem = (e, index) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };
    const handleDropItem = (e, dropIndex) => {
        e.preventDefault();
        if (dragSrcIndex === null || dragSrcIndex === dropIndex) { setDragSrcIndex(null); return; }
        const reorder = (arr) => {
            const a = [...arr];
            const [removed] = a.splice(dragSrcIndex, 1);
            a.splice(dropIndex, 0, removed);
            return a;
        };
        setImageFiles(prev => reorder(prev));
        setPreviewUrls(prev => reorder(prev));
        setWatermarkedPreviewUrls(prev => reorder(prev));
        setDragSrcIndex(null);
    };
    const handleDragEndItem = () => setDragSrcIndex(null);

    const applyWatermarkToAll = async (files) => {
        if (!files || files.length === 0) return [];
        
        // Load watermark logo một lần duy nhất
        const watermark = new Image();
        watermark.src = watermarkLogo;
        
        await new Promise((resolve, reject) => {
            watermark.onload = resolve;
            watermark.onerror = reject;
        });

        const processFile = (file) => {
            return new Promise((resolve) => {
                const img = new Image();
                img.src = URL.createObjectURL(file);
                
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    
                    canvas.width = img.width;
                    canvas.height = img.height;
                    ctx.drawImage(img, 0, 0);

                    // Tính kích thước watermark bằng 20% chiều rộng ảnh gốc
                    const wWidth = img.width * 0.2;
                    const wHeight = (watermark.height / watermark.width) * wWidth;
                    
                    // Căn vào trung tâm ảnh
                    const x = (img.width - wWidth) / 2;
                    const y = (img.height - wHeight) / 2;

                    ctx.globalAlpha = 0.35; // Opacity 35%
                    ctx.drawImage(watermark, x, y, wWidth, wHeight);
                    ctx.globalAlpha = 1.0;

                    canvas.toBlob((blob) => {
                        if (blob) {
                            const watermarkedFile = new File([blob], file.name, {
                                type: file.type,
                                lastModified: Date.now()
                            });
                            resolve(watermarkedFile);
                        } else {
                            resolve(file); // Fallback nếu lỗi
                        }
                    }, file.type, 0.9);
                    
                    URL.revokeObjectURL(img.src);
                };
                
                img.onerror = () => {
                    resolve(file); // Fallback nếu lỗi load ảnh gốc
                };
            });
        };

        return Promise.all(files.map(processFile));
    };

    const addFilesToState = async (files) => {
        const validFiles = Array.from(files).filter((file) => file.type.startsWith("image/"));
        const remaining = MAX_IMAGES - imageFiles.length;
        if (validFiles.length > remaining) {
            alert(`Bạn chỉ được đăng tối đa ${MAX_IMAGES} ảnh.`);
        }
        const filesToAdd = validFiles.slice(0, remaining);
        if (filesToAdd.length === 0) return;

        const newPreviewUrls = filesToAdd.map(f => URL.createObjectURL(f));
        // Tạo watermarked preview URLs để hiển thị ngay (chạy song song)
        const newWatermarkedUrls = await Promise.all(filesToAdd.map(f => createWatermarkedPreviewUrl(f)));

        setImageFiles(prev => [...prev, ...filesToAdd]);
        setPreviewUrls(prev => [...prev, ...newPreviewUrls]);
        setWatermarkedPreviewUrls(prev => [...prev, ...newWatermarkedUrls]);
    };

    const handleImageChange = async (e) => { await addFilesToState(e.target.files); e.target.value = null; };
    const handleRemoveImage = (indexToRemove) => {
        URL.revokeObjectURL(previewUrls[indexToRemove]);
        setImageFiles(prev => prev.filter((_, i) => i !== indexToRemove));
        setPreviewUrls(prev => prev.filter((_, i) => i !== indexToRemove));
        setWatermarkedPreviewUrls(prev => prev.filter((_, i) => i !== indexToRemove));
        // Loại bỏ index ra khỏi danh sách ảnh AI nếu có
        setAiSelectedIndices(prev => prev.filter(idx => idx !== indexToRemove).map(idx => idx > indexToRemove ? idx - 1 : idx));
        // Đóng lightbox nếu đang mở ảnh bị xóa
        if (lightboxOpen && lightboxIndex >= indexToRemove) {
            setLightboxOpen(false);
        }
    };

    const handleDragOver = (e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.style.borderColor = "#ffba00"; };
    const handleDragLeave = (e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.style.borderColor = "#e0e0e0"; };
    const handleDrop = async (e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.style.borderColor = "#e0e0e0"; await addFilesToState(e.dataTransfer.files); };

    const handleCategorySelect = (category, subcategory) => {
        setSelectedCategory(category);
        setSelectedSubcategory(subcategory);

        let initialFormData = {
            category: category.value,
            subcategory: subcategory.value,
            ...category.specificFields.reduce((acc, field) => ({ ...acc, [field.name]: "" }), {}),
        };

        if (userProfile && userProfile.lastUsedAddress) {
            console.log("Phát hiện địa chỉ đã lưu, đang tự động điền...");
            const lastAddress = userProfile.lastUsedAddress;
            
            initialFormData = {
                ...initialFormData,
                province: lastAddress.province,
                district: lastAddress.district,
                ward: lastAddress.ward,
                streetAddress: lastAddress.streetAddress || '',
                provinceCode: lastAddress.provinceCode, 
                districtCode: lastAddress.districtCode,
            };

            setSelectedProvinceCode(lastAddress.provinceCode);
            setSelectedDistrictCode(lastAddress.districtCode);
        }

        setFormData(prev => ({ 
            ...prev,
            ...initialFormData 
        }));
        
        setErrors({});
        setStep(2);
    };

    const handleSelectPostType = (type) => { setSelectedPostType(type); setIsPostTypeModalOpen(false); };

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
            } else if (rules.min && priceValue < rules.min) {
                newErrors.price = rules.errorMessage || `Giá phải lớn hơn ${formatNumber(rules.min)}đ.`;
            } else if (rules.max && priceValue > rules.max) {
                newErrors.price = rules.errorMessage || `Giá phải nhỏ hơn ${formatNumber(rules.max)}đ.`;
            }
        }
        
        if (!formData.province) newErrors.province = 'Vui lòng chọn Tỉnh/Thành phố.';
        if (!formData.district) newErrors.district = 'Vui lòng chọn Quận/Huyện.';
        if (!formData.ward) newErrors.ward = 'Vui lòng chọn Phường/Xã.';
        
        if (imageFiles.length === 0) {
            newErrors.images = "Vui lòng đăng ít nhất 1 ảnh.";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSaveDraft = async () => {
        const isFormValid = validateForm();
        if (!isFormValid) return;

        setDraftLoading(true);
        try {
            // Tự động đóng dấu watermark logo lên toàn bộ ảnh trước khi lưu nháp
            const watermarkedImages = await applyWatermarkToAll(imageFiles);
            await saveDraft(formData, watermarkedImages, userProfile);
            alert("Đã lưu tin vào bản nháp thành công!");
            navigate('/quan-ly-tin');
        } catch (error) {
            console.error("Lỗi khi lưu nháp:", error);
            alert(`Lưu nháp thất bại: ${error.message}`);
        } finally {
            setDraftLoading(false);
        }
    };

    const handlePreview = () => {
        const isFormValid = validateForm();
        if (!isFormValid) return;
        
        const previewData = {
            ...formData,
            price: Number(formData.rawPrice) || 0,
            imageUrls: previewUrls,
            authorDisplayName: userProfile.displayName,
            authorAvatarUrl: userProfile.avatarUrl,
            authorPhoneNumber: userProfile.phoneNumber,
            authorId: userProfile.uid,
            createdAt: new Date(),
            id: 'preview-id',
        };

        sessionStorage.setItem('postPreviewData', JSON.stringify(previewData));
        window.open('/xem-truoc', '_blank');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validateForm()) {
            const firstErrorField = document.querySelector(`.${styles.inputError}`);
            if (firstErrorField) {
                firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }

        setLoading(true);
        try {
            const wantsToPay = selectedPostType.value === 'paid';
            // Tự động đóng dấu watermark logo lên toàn bộ ảnh trước khi đăng tin
            const watermarkedImages = await applyWatermarkToAll(imageFiles);
            await createPost(formData, watermarkedImages, userProfile, wantsToPay);
            
            if (!userProfile.isVip && wantsToPay) {
                alert("Đã tạo tin chờ thanh toán! Giờ hãy hoàn tất để tin được đẩy top.");
                navigate('/quan-ly-tin');
            } else {
                alert("Đăng tin thành công!");
                navigate("/");
            }
        } catch (error) {
            console.error("Lỗi toàn cục khi đăng tin:", error);
            alert(`Đăng tin thất bại: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    // --- CÁC HÀM ĐIỀU KHIỂN TRỢ LÝ AI ---
    const handleAIPress = () => {
        const hasAgreed = sessionStorage.getItem('hasAgreedToAI') === 'true';
        if (!hasAgreed) {
            setIsConsentModalOpen(true);
        } else {
            openImageSelectModal();
        }
    };

    const openImageSelectModal = () => {
        if (imageFiles.length === 0) {
            alert("Vui lòng tải thêm ít nhất 1 ảnh sản phẩm để AI phân tích.");
            return;
        }
        // Gợi ý chọn tối đa 3 ảnh đầu tiên mặc định
        const initialIndices = [];
        for (let i = 0; i < Math.min(imageFiles.length, 3); i++) {
            initialIndices.push(i);
        }
        setAiSelectedIndices(initialIndices);
        setIsImageSelectModalOpen(true);
    };

    const handleToggleAiImage = (index) => {
        if (aiSelectedIndices.includes(index)) {
            setAiSelectedIndices(aiSelectedIndices.filter(i => i !== index));
        } else {
            if (aiSelectedIndices.length >= 6) {
                alert("Bạn chỉ được chọn tối đa 6 ảnh để AI phân tích.");
                return;
            }
            setAiSelectedIndices([...aiSelectedIndices, index]);
        }
    };

    const generateAIDescription = async () => {
        if (aiSelectedIndices.length === 0) {
            alert("Vui lòng chọn ít nhất 1 ảnh để AI phân tích!");
            return;
        }

        setIsImageSelectModalOpen(false);
        setIsGeneratingAI(true);
        setAiLoadingText("AI đang phân tích...");

        const phrases = [
            "AI đang phân tích...",
            "Đang sáng tạo mô tả cho riêng bạn...",
            "Đang hoàn thiện nội dung..."
        ];
        let phraseIndex = 0;
        const intervalId = setInterval(() => {
            phraseIndex = (phraseIndex + 1) % phrases.length;
            setAiLoadingText(phrases[phraseIndex]);
        }, 2000);

        try {
            // Chuyển ảnh đã chọn thành chuỗi Base64
            const base64Promises = aiSelectedIndices.map(index => {
                const file = imageFiles[index];
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => {
                        const base64 = reader.result.split(',')[1];
                        resolve(base64);
                    };
                    reader.onerror = (err) => reject(err);
                    reader.readAsDataURL(file);
                });
            });

            const base64Images = await Promise.all(base64Promises);

            const currentTitle = formData.name || formData.title || '';
            const categoryLabel = selectedCategory?.label || 'Đồ cũ';
            const currentPrice = formData.rawPrice || formData.price || '';
            const existingDescription = formData.description || '';

            const response = await apiClient.post('/ai/generate-description', {
                imagesBase64: base64Images,
                title: currentTitle,
                categoryLabel: categoryLabel,
                price: currentPrice,
                existingDescription: existingDescription
            });

            if (response.data && response.data.description) {
                setFormData(prev => ({
                    ...prev,
                    description: response.data.description
                }));
                alert("Tự động tạo mô tả sản phẩm bằng AI thành công!");
            } else {
                alert("Không nhận được phản hồi mô tả từ AI.");
            }
        } catch (error) {
            console.error("Lỗi AI:", error);
            alert("Có lỗi xảy ra khi tạo mô tả bằng AI: " + (error.response?.data?.message || error.message));
        } finally {
            clearInterval(intervalId);
            setIsGeneratingAI(false);
        }
    };

    if (step === 1) {
        return <CategorySelector onSelect={handleCategorySelect} />;
    }

    return (
        <>
            {isPostTypeModalOpen && (
                <div className={styles.modalOverlay} onClick={() => setIsPostTypeModalOpen(false)}>
                    <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                        <button className={styles.closeModalButton} onClick={() => setIsPostTypeModalOpen(false)}>&times;</button>
                        <h3>Chọn lượt đăng tin từ</h3>
                        <div className={styles.postTypeOption} onClick={() => handleSelectPostType({ value: 'free', label: 'Đăng tin thường (Miễn phí)' })}>
                            <h4>Đăng tin thường (Miễn phí)</h4>
                            <p>Loại tin: Tin thường - 60 ngày</p>
                        </div>
                        <div className={styles.postTypeOption} onClick={() => handleSelectPostType({ value: 'paid', label: 'Đăng tin trả phí' })}>
                            <h4>Đăng tin trả phí</h4>
                            <p>Trả phí đăng tin cho mỗi lượt đăng tin</p>
                        </div>
                        <button className={styles.applyButton} onClick={() => setIsPostTypeModalOpen(false)}>Áp dụng</button>
                    </div>
                </div>
            )}

            {/* --- MODAL CONSENT AI (TRỢ LÝ THÔNG MINH) --- */}
            {isConsentModalOpen && (
                <div className={styles.aiModalOverlay} onClick={() => setIsConsentModalOpen(false)}>
                    <div className={styles.aiModalContent} onClick={(e) => e.stopPropagation()}>
                        <button className={styles.closeModalButton} onClick={() => setIsConsentModalOpen(false)}>&times;</button>
                        <div className={styles.aiLottieIcon}>
                            <LottieAnimation animationData={sparklesJson} style={{ width: '40px', height: '40px' }} />
                        </div>
                        <h3 className={styles.aiModalTitle}>Trợ lý AI Thông Minh</h3>
                        <p className={styles.aiModalDesc}>
                            Chỉ cần vài bức ảnh rõ nét, AI của chúng tôi sẽ tự động phân tích và viết ra một lời rao bán hàng cực kỳ hấp dẫn, thu hút người xem và giúp bạn chốt đơn nhanh chóng!
                        </p>
                        
                        <div className={styles.aiTermsText}>
                            Bằng việc bấm Khám phá, bạn đồng ý với{' '}
                            <span 
                                className={styles.aiTermsLink}
                                onClick={() => window.open('https://gemini.google/policy-guidelines/', '_blank')}
                            >
                                chính sách sử dụng
                            </span>{' '}
                            của dịch vụ bên thứ ba.
                        </div>

                        <div className={styles.aiModalButtons}>
                            <button 
                                type="button" 
                                className={styles.aiModalBtnSecondary}
                                onClick={() => setIsConsentModalOpen(false)}
                            >
                                ĐỂ SAU
                            </button>
                            <button 
                                type="button" 
                                className={styles.aiModalBtnPrimary}
                                onClick={() => {
                                    sessionStorage.setItem('hasAgreedToAI', 'true');
                                    setIsConsentModalOpen(false);
                                    openImageSelectModal();
                                }}
                            >
                                KHÁM PHÁ
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- MODAL CHỌN ẢNH CHO AI (TỐI ĐA 6 ẢNH) --- */}
            {isImageSelectModalOpen && (
                <div className={styles.aiModalOverlay} onClick={() => setIsImageSelectModalOpen(false)}>
                    <div className={styles.aiModalContent} onClick={(e) => e.stopPropagation()}>
                        <button className={styles.closeModalButton} onClick={() => setIsImageSelectModalOpen(false)}>&times;</button>
                        <h3 className={styles.aiModalTitle}>Chọn ảnh cho AI</h3>
                        <p className={styles.aiModalDesc} style={{ fontSize: '0.9rem', marginBottom: '10px' }}>
                            Chọn tối đa 6 ảnh rõ nét nhất để AI phân tích và tạo mô tả chính xác nhất.
                        </p>

                        <div className={styles.aiSelectGrid}>
                            {previewUrls.map((url, idx) => {
                                const isSelected = aiSelectedIndices.includes(idx);
                                return (
                                    <div 
                                        key={idx}
                                        className={`${styles.aiSelectCard} ${isSelected ? styles.aiSelectCardSelected : ''}`}
                                        onClick={() => handleToggleAiImage(idx)}
                                    >
                                        <img src={url} alt={`Chọn ảnh ${idx + 1}`} className={styles.aiSelectCardImg} />
                                        {isSelected && (
                                            <div className={styles.aiSelectBadge}>
                                                ✓
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <div className={styles.aiModalButtons} style={{ marginTop: '15px' }}>
                            <button 
                                type="button" 
                                className={styles.aiModalBtnSecondary}
                                onClick={() => setIsImageSelectModalOpen(false)}
                            >
                                HỦY BỎ
                            </button>
                            <button 
                                type="button" 
                                className={styles.aiModalBtnPrimary}
                                disabled={aiSelectedIndices.length === 0}
                                onClick={generateAIDescription}
                            >
                                {`VIẾT MÔ TẢ (${aiSelectedIndices.length}/6)`}
                          </button>
                      </div>
                  </div>
              </div>
          )}

          {/* --- FORM CHÍNH --- */}
          <div className={styles.formContainer}>
              <button onClick={() => setStep(1)} className={styles.backButton}>
                  &larr; Chọn lại danh mục
              </button>
              <h1 style={{ textAlign: "center" }}>
                  {`Đăng tin mục "${selectedSubcategory?.label}"`}
              </h1>
              <form ref={formRef} onSubmit={handleSubmit} noValidate>
                  <div className={styles.formGrid}>
                      {/* CỘT TRÁI ẢNH */}
                      <div className={styles.imageColumn}>
                          <h3 className={styles.sectionTitle}>Hình ảnh ({imageFiles.length}/{MAX_IMAGES})</h3>
                          <div className={styles.imageUploadSection} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} onClick={() => fileInputRef.current.click()}>
                              <span className={styles.imageUploadIcon}>📸</span>
                              <p className={styles.imageUploadText}>Kéo & Thả ảnh vào đây hoặc click để chọn ảnh</p>
                              <input type="file" className={styles.imageInput} onChange={handleImageChange} multiple accept="image/*" ref={fileInputRef} />
                          </div>
                           {/* --- DANH SÁCH ẢNH DỌC (CÓ DRAG HANDLE) --- */}
                           {watermarkedPreviewUrls.length > 0 && (
                               <div className={styles.imageListContainer}>
                                   {watermarkedPreviewUrls.map((wmUrl, index) => (
                                       <div
                                           key={index}
                                           className={`${styles.imageListItem} ${dragSrcIndex === index ? styles.imageListItemDragging : ''}`}
                                           onDragOver={(e) => handleDragOverItem(e, index)}
                                           onDrop={(e) => handleDropItem(e, index)}
                                       >
                                           {/* Thumbnail ảnh có watermark — click để mở Lightbox */}
                                           <div
                                               className={styles.imageListThumb}
                                               onClick={() => { setLightboxIndex(index); setLightboxOpen(true); }}
                                           >
                                               <img src={wmUrl} alt={`Ảnh ${index + 1}`} />
                                               {index === 0 && <span className={styles.coverBadge}>Ảnh bìa</span>}
                                           </div>

                                           {/* Thông tin ảnh */}
                                           <div className={styles.imageListInfo}>
                                               <span className={styles.imageListNum}>Ảnh {index + 1}</span>
                                               <span className={styles.imageListName}>{imageFiles[index]?.name}</span>
                                           </div>

                                           {/* Nút xóa */}
                                           <button
                                               type="button"
                                               className={styles.imageListDeleteBtn}
                                               onClick={() => handleRemoveImage(index)}
                                               title="Xóa ảnh"
                                           >
                                               &times;
                                           </button>

                                           {/* Núm kéo thả */}
                                           <div
                                               className={styles.dragHandle}
                                               draggable={true}
                                               onDragStart={(e) => handleDragStartItem(e, index)}
                                               onDragEnd={handleDragEndItem}
                                               title="Kéo để sắp xếp"
                                           >
                                               ⠿
                                           </div>
                                       </div>
                                   ))}
                               </div>
                           )}

                           {/* YARL Lightbox - dùng chung thư viện với trang Product Detail */}
                           <Lightbox
                               open={lightboxOpen}
                               close={() => setLightboxOpen(false)}
                               slides={watermarkedPreviewUrls.map((url, i) => ({ src: url, alt: `Ảnh ${i + 1}` }))}
                               index={lightboxIndex}
                               on={{ view: ({ index: i }) => setLightboxIndex(i) }}
                               plugins={[LightboxZoom, LightboxThumbnails]}
                               zoom={{ maxZoomPixelRatio: 3 }}
                               thumbnails={{ border: 0, borderRadius: 4 }}
                           />
                          {errors.images && <p className={styles.errorText} style={{textAlign: 'center'}}>{errors.images}</p>}
                      </div>

                      {/* CỘT PHẢI FORM */}
                      <div className={styles.formFieldsSection}>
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
                                      onAIPress={handleAIPress}
                                      isGeneratingAI={isGeneratingAI}
                                      aiLoadingText={aiLoadingText}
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
                                value={selectedProvinceCode || ""}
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
                                value={selectedDistrictCode || ""}
                                displayValue={formData.district}
                                onClick={() => {
                                    if (!selectedProvinceCode) {
                                        alert("Vui lòng chọn Tỉnh/Thành phố trước.");
                                        return;
                                    }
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
                                value={formData.ward || ""}
                                displayValue={formData.ward}
                                onClick={() => {
                                    if (!selectedDistrictCode) {
                                        alert("Vui lòng chọn Quận/Huyện trước.");
                                        return;
                                    }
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
                      <div className={styles.postTypeSelector} onClick={() => setIsPostTypeModalOpen(true)}>
                          <span>{selectedPostType.label}</span>
                          <MdKeyboardArrowDown />
                      </div>
                      <div className={styles.submitActions}>
                          <button type="button" onClick={handlePreview} className={styles.secondaryButton}>Xem trước</button>
                          <button type="button" onClick={handleSaveDraft} disabled={draftLoading} className={styles.secondaryButton}>{draftLoading ? 'Đang lưu...' : 'Lưu nháp'}</button>
                          <button type="submit" disabled={loading} className={styles.submitButton}>{loading ? "Đang Đăng..." : "Đăng Tin"}</button>
                      </div>
                  </div>
              </form>
          </div>

          {/* --- CÁC DIALOG CHỌN ĐỊA CHỈ PHONG CÁCH FLUTTER --- */}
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

          {/* --- DIALOG CHỌN ĐỘNG CHO CÁC TRƯỜNG ĐẶC THÙ CỦA DANH MỤC --- */}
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

          {/* YARL Lightbox đã được đặt trong imageColumn, không cần modal thủ công */}
      </>
    );
}

export default CreatePost;
