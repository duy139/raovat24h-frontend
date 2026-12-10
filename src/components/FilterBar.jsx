import React, { useState, useEffect, useRef } from 'react';
import styles from './FilterBar.module.css';
import LocationSelectorPopup from './Header/LocationSelectorPopup';
import { IoLocationSharp } from 'react-icons/io5';
import { MdKeyboardArrowDown } from 'react-icons/md';
import { FaTag, FaDollarSign, FaFilter } from 'react-icons/fa';
import { categories } from '../data/categoryData';

const SLIDER_CONFIGS = {
    'bat-dong-san': {
        min: 0,
        max: 20000000000,
        step: 100000000,
        labels: ['0đ', '10 tỷ', '20 tỷ+'],
        quickPrices: [
            { label: 'Dưới 2 tỷ', min: '', max: '2000000000' },
            { label: '2 - 5 tỷ', min: '2000000000', max: '5000000000' },
            { label: '5 - 10 tỷ', min: '5000000000', max: '10000000000' },
            { label: 'Trên 10 tỷ', min: '10000000000', max: '' }
        ]
    },
    'xe-co': {
        min: 0,
        max: 2000000000,
        step: 10000000,
        labels: ['0đ', '1 tỷ', '2 tỷ+'],
        quickPrices: [
            { label: 'Dưới 50 triệu', min: '', max: '50000000' },
            { label: '50 - 200 triệu', min: '50000000', max: '200000000' },
            { label: '200 - 500 triệu', min: '200000000', max: '500000000' },
            { label: 'Trên 500 triệu', min: '500000000', max: '' }
        ]
    },
    'do-dien-tu': {
        min: 0,
        max: 50000000,
        step: 500000,
        labels: ['0đ', '25tr', '50tr+'],
        quickPrices: [
            { label: 'Dưới 5 triệu', min: '', max: '5000000' },
            { label: '5 - 10 triệu', min: '5000000', max: '10000000' },
            { label: '10 - 20 triệu', min: '10000000', max: '20000000' },
            { label: 'Trên 20 triệu', min: '20000000', max: '' }
        ]
    },
    'thu-cung': {
        min: 0,
        max: 20000000,
        step: 200000,
        labels: ['0đ', '10tr', '20tr+'],
        quickPrices: [
            { label: 'Dưới 1 triệu', min: '', max: '1000000' },
            { label: '1 - 3 triệu', min: '1000000', max: '3000000' },
            { label: '3 - 8 triệu', min: '3000000', max: '8000000' },
            { label: 'Trên 8 triệu', min: '8000000', max: '' }
        ]
    },
    'dien-lanh-gia-dung': {
        min: 0,
        max: 30000000,
        step: 500000,
        labels: ['0đ', '15tr', '30tr+'],
        quickPrices: [
            { label: 'Dưới 3 triệu', min: '', max: '3000000' },
            { label: '3 - 8 triệu', min: '3000000', max: '8000000' },
            { label: '8 - 15 triệu', min: '8000000', max: '15000000' },
            { label: 'Trên 15 triệu', min: '15000000', max: '' }
        ]
    },
    'do-gia-dung-noi-that': {
        min: 0,
        max: 20000000,
        step: 200000,
        labels: ['0đ', '10tr', '20tr+'],
        quickPrices: [
            { label: 'Dưới 1 triệu', min: '', max: '1000000' },
            { label: '1 - 3 triệu', min: '1000000', max: '3000000' },
            { label: '3 - 7 triệu', min: '3000000', max: '7000000' },
            { label: 'Trên 7 triệu', min: '7000000', max: '' }
        ]
    },
    'thoi-trang': {
        min: 0,
        max: 10000000,
        step: 100000,
        labels: ['0đ', '5tr', '10tr+'],
        quickPrices: [
            { label: 'Dưới 500k', min: '', max: '500000' },
            { label: '500k - 1.5 triệu', min: '500000', max: '1500000' },
            { label: '1.5 - 3 triệu', min: '1500000', max: '3000000' },
            { label: 'Trên 3 triệu', min: '3000000', max: '' }
        ]
    },
    'giai-tri-the-thao': {
        min: 0,
        max: 15000000,
        step: 100000,
        labels: ['0đ', '7.5tr', '15tr+'],
        quickPrices: [
            { label: 'Dưới 1 triệu', min: '', max: '1000000' },
            { label: '1 - 3 triệu', min: '1000000', max: '3000000' },
            { label: '3 - 7 triệu', min: '3000000', max: '7000000' },
            { label: 'Trên 7 triệu', min: '7000000', max: '' }
        ]
    },
    'van-phong-cong-nong': {
        min: 0,
        max: 100000000,
        step: 1000000,
        labels: ['0đ', '50tr', '100tr+'],
        quickPrices: [
            { label: 'Dưới 5 triệu', min: '', max: '5000000' },
            { label: '5 - 15 triệu', min: '5000000', max: '15000000' },
            { label: '15 - 30 triệu', min: '15000000', max: '30000000' },
            { label: 'Trên 30 triệu', min: '30000000', max: '' }
        ]
    },
    'me-va-be': {
        min: 0,
        max: 10000000,
        step: 100000,
        labels: ['0đ', '5tr', '10tr+'],
        quickPrices: [
            { label: 'Dưới 500k', min: '', max: '500000' },
            { label: '500k - 1.5 triệu', min: '500000', max: '1500000' },
            { label: '1.5 - 3 triệu', min: '1500000', max: '3000000' },
            { label: 'Trên 3 triệu', min: '3000000', max: '' }
        ]
    },
    'viec-lam': {
        min: 0,
        max: 50000000,
        step: 500000,
        labels: ['0đ', '25tr', '50tr+'],
        quickPrices: [
            { label: 'Dưới 7 triệu', min: '', max: '7000000' },
            { label: '7 - 12 triệu', min: '7000000', max: '12000000' },
            { label: '12 - 20 triệu', min: '12000000', max: '20000000' },
            { label: 'Trên 20 triệu', min: '20000000', max: '' }
        ]
    },
    'do-an-thuc-pham': {
        min: 0,
        max: 2000000,
        step: 20000,
        labels: ['0đ', '1tr', '2tr+'],
        quickPrices: [
            { label: 'Dưới 100k', min: '', max: '100000' },
            { label: '100k - 300k', min: '100000', max: '300000' },
            { label: '300k - 700k', min: '300000', max: '700000' },
            { label: 'Trên 700k', min: '700000', max: '' }
        ]
    },
    'default': {
        min: 0,
        max: 30000000,
        step: 500000,
        labels: ['0đ', '15tr', '30tr+'],
        quickPrices: [
            { label: 'Dưới 2 triệu', min: '', max: '2000000' },
            { label: '2 - 5 triệu', min: '2000000', max: '5000000' },
            { label: '5 - 10 triệu', min: '5000000', max: '10000000' },
            { label: 'Trên 10 triệu', min: '10000000', max: '' }
        ]
    }
};

const FilterBar = ({ subCategories = [], currentFilters, onApplyFilters }) => {
    const [minPrice, setMinPrice] = useState(currentFilters.minPrice || '');
    const [maxPrice, setMaxPrice] = useState(currentFilters.maxPrice || '');
    const [selectedSubCategory, setSelectedSubCategory] = useState(currentFilters.subcategory || 'all');
    const [location, setLocation] = useState({
        name: currentFilters.locationName || 'Toàn quốc',
        provinceCode: currentFilters.provinceCode || null,
        districtCode: currentFilters.districtCode || null,
    });
    const [isLocationPopupOpen, setIsLocationPopupOpen] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null); // 'subcategory' | 'price' | null

    const subcategoryRef = useRef(null);
    const priceRef = useRef(null);

    // Cập nhật state nội bộ khi filter từ URL thay đổi
    useEffect(() => {
        setMinPrice(currentFilters.minPrice || '');
        setMaxPrice(currentFilters.maxPrice || '');
        setSelectedSubCategory(currentFilters.subcategory || 'all');
        setLocation({
            name: currentFilters.locationName || 'Toàn quốc',
            provinceCode: currentFilters.provinceCode || null,
            districtCode: currentFilters.districtCode || null,
        });
    }, [currentFilters]);

    // Đóng dropdown khi click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (openDropdown === 'subcategory' && subcategoryRef.current && !subcategoryRef.current.contains(event.target)) {
                setOpenDropdown(null);
            }
            if (openDropdown === 'price' && priceRef.current && !priceRef.current.contains(event.target)) {
                setOpenDropdown(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [openDropdown]);

    // Tìm cấu hình slider phù hợp cho category hiện tại
    const getActiveCategoryValue = () => {
        if (currentFilters.category) return currentFilters.category;
        
        // Nếu không có trong filters, thử suy luận từ subCategories prop
        if (subCategories && subCategories.length > 0) {
            const matchedCat = categories.find(cat => 
                cat.subcategories && 
                cat.subcategories.some(sub => subCategories.some(s => s.value === sub.value))
            );
            if (matchedCat) return matchedCat.value;
        }
        return 'default';
    };

    const activeCatVal = getActiveCategoryValue();
    const config = SLIDER_CONFIGS[activeCatVal] || SLIDER_CONFIGS['default'];

    const sliderMinLimit = config.min;
    const sliderMaxLimit = config.max;
    const sliderStep = config.step;
    const sliderLabels = config.labels;
    const quickPrices = config.quickPrices;

    const handleApply = () => {
        onApplyFilters({
            subcategory: selectedSubCategory === 'all' ? null : selectedSubCategory,
            minPrice: minPrice || null,
            maxPrice: maxPrice || null,
            provinceCode: location.provinceCode,
            districtCode: location.districtCode,
            locationName: location.name === 'Toàn quốc' ? null : location.name,
        });
        setOpenDropdown(null);
    };

    const handleReset = () => {
        onApplyFilters({
            subcategory: null,
            minPrice: null,
            maxPrice: null,
            provinceCode: null,
            districtCode: null,
            locationName: null,
        });
        setOpenDropdown(null);
    };
    
    const handleSelectLocation = (locationData) => {
        let name = locationData.provinceName;
        if (locationData.districtName) {
            name = `${locationData.districtName}, ${locationData.provinceName}`;
        }
        setLocation({
            name: name || 'Toàn quốc',
            provinceCode: locationData.provinceCode,
            districtCode: locationData.districtCode,
        });
    };

    // Helper format giá hiển thị ngắn gọn ở Pill
    const formatPriceShort = (priceStr) => {
        if (!priceStr) return '';
        const price = Number(priceStr);
        if (price >= 1000000000) {
            const bil = price / 1000000000;
            return bil % 1 === 0 ? `${bil} tỷ` : `${bil.toFixed(1)} tỷ`;
        }
        if (price >= 1000000) {
            const mil = price / 1000000;
            return mil % 1 === 0 ? `${mil} tr` : `${mil.toFixed(1)} tr`;
        }
        if (price >= 1000) {
            const k = price / 1000;
            return k % 1 === 0 ? `${k}k` : `${k.toFixed(1)}k`;
        }
        return `${price} đ`;
    };

    // Label hiển thị trên Pill Khoảng giá
    const getPriceLabel = () => {
        if (!minPrice && !maxPrice) return "Chọn khoảng giá";
        if (minPrice && !maxPrice) return `Từ ${formatPriceShort(minPrice)}`;
        if (!minPrice && maxPrice) return `Dưới ${formatPriceShort(maxPrice)}`;
        return `${formatPriceShort(minPrice)} - ${formatPriceShort(maxPrice)}`;
    };

    // Label hiển thị trên Pill Danh mục con
    const getSubCategoryLabel = () => {
        if (selectedSubCategory === 'all') return "Danh mục con";
        const activeSub = subCategories.find(sub => sub.value === selectedSubCategory);
        return activeSub ? activeSub.label : "Danh mục con";
    };

    // Đồng bộ Slider với Input
    const getSliderMin = (val) => {
        if (!val) return sliderMinLimit;
        return Math.min(Number(val), sliderMaxLimit);
    };

    const getSliderMax = (val) => {
        if (val === '' || val === undefined || val === null) return sliderMaxLimit;
        return Math.min(Number(val), sliderMaxLimit);
    };

    const sliderMinVal = getSliderMin(minPrice);
    const sliderMaxVal = getSliderMax(maxPrice);

    const handleMinSliderChange = (e) => {
        const val = Math.min(Number(e.target.value), sliderMaxVal - sliderStep);
        setMinPrice(val === 0 ? '' : val.toString());
    };

    const handleMaxSliderChange = (e) => {
        const val = Math.max(Number(e.target.value), sliderMinVal + sliderStep);
        setMaxPrice(val === sliderMaxLimit ? '' : val.toString());
    };

    const handleMinPriceChange = (e) => {
        const val = e.target.value;
        if (val === '' || !isNaN(val)) {
            setMinPrice(val);
        }
    };

    const handleMaxPriceChange = (e) => {
        const val = e.target.value;
        if (val === '' || !isNaN(val)) {
            setMaxPrice(val);
        }
    };

    const handleQuickPrice = (min, max) => {
        setMinPrice(min);
        setMaxPrice(max);
    };

    const minPercent = ((sliderMinVal - sliderMinLimit) / (sliderMaxLimit - sliderMinLimit)) * 100;
    const maxPercent = ((sliderMaxVal - sliderMinLimit) / (sliderMaxLimit - sliderMinLimit)) * 100;

    return (
        <>
            <div className={styles.filterBar}>
                {/* --- PILL DANH MỤC CON --- */}
                {subCategories.length > 0 && (
                    <div className={styles.filterPillWrapper} ref={subcategoryRef}>
                        <button 
                            type="button" 
                            className={`${styles.filterPill} ${selectedSubCategory !== 'all' ? styles.filterPillActive : ''}`}
                            onClick={() => setOpenDropdown(openDropdown === 'subcategory' ? null : 'subcategory')}
                        >
                            <FaTag className={styles.pillIcon} />
                            <span>{getSubCategoryLabel()}</span>
                            <MdKeyboardArrowDown className={styles.arrowIcon} />
                        </button>
                        {openDropdown === 'subcategory' && (
                            <div className={styles.dropdownPopover}>
                                <div 
                                    className={`${styles.dropdownOption} ${selectedSubCategory === 'all' ? styles.dropdownOptionActive : ''}`}
                                    onClick={() => {
                                        setSelectedSubCategory('all');
                                        setOpenDropdown(null);
                                    }}
                                >
                                    Tất cả danh mục con
                                </div>
                                <div className={styles.dropdownSeparator} />
                                {subCategories.map(sub => (
                                    <div 
                                        key={sub.value} 
                                        className={`${styles.dropdownOption} ${selectedSubCategory === sub.value ? styles.dropdownOptionActive : ''}`}
                                        onClick={() => {
                                            setSelectedSubCategory(sub.value);
                                            setOpenDropdown(null);
                                        }}
                                    >
                                        {sub.label}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* --- PILL KHOẢNG GIÁ --- */}
                <div className={styles.filterPillWrapper} ref={priceRef}>
                    <button 
                        type="button" 
                        className={`${styles.filterPill} ${(minPrice || maxPrice) ? styles.filterPillActive : ''}`}
                        onClick={() => setOpenDropdown(openDropdown === 'price' ? null : 'price')}
                    >
                        <FaDollarSign className={styles.pillIcon} />
                        <span>{getPriceLabel()}</span>
                        <MdKeyboardArrowDown className={styles.arrowIcon} />
                    </button>
                    {openDropdown === 'price' && (
                        <div className={styles.priceDropdown}>
                            <h4 className={styles.dropdownTitle}>Chọn khoảng giá</h4>
                            
                            <div className={styles.priceInputs}>
                                <div className={styles.priceInputWrapper}>
                                    <label>Từ</label>
                                    <input 
                                        type="number" 
                                        placeholder="Giá từ (đ)" 
                                        value={minPrice} 
                                        onChange={handleMinPriceChange} 
                                        min="0"
                                    />
                                </div>
                                <span className={styles.priceInputSeparator}>-</span>
                                <div className={styles.priceInputWrapper}>
                                    <label>Đến</label>
                                    <input 
                                        type="number" 
                                        placeholder="Giá đến (đ)" 
                                        value={maxPrice} 
                                        onChange={handleMaxPriceChange} 
                                        min="0"
                                    />
                                </div>
                            </div>

                            {/* Dual range slider */}
                            <div className={styles.sliderWrapper}>
                                <div className={styles.sliderTrack}></div>
                                <div 
                                    className={styles.sliderRange}
                                    style={{
                                        left: `${minPercent}%`,
                                        width: `${maxPercent - minPercent}%`
                                    }}
                                ></div>
                                <input 
                                    type="range" 
                                    min={sliderMinLimit} 
                                    max={sliderMaxLimit} 
                                    step={sliderStep}
                                    value={sliderMinVal} 
                                    onChange={handleMinSliderChange}
                                    className={`${styles.rangeInput} ${styles.rangeMin}`}
                                />
                                <input 
                                    type="range" 
                                    min={sliderMinLimit} 
                                    max={sliderMaxLimit} 
                                    step={sliderStep}
                                    value={sliderMaxVal} 
                                    onChange={handleMaxSliderChange}
                                    className={`${styles.rangeInput} ${styles.rangeMax}`}
                                />
                            </div>
                            <div className={styles.sliderLabels}>
                                <span>{sliderLabels[0]}</span>
                                <span>{sliderLabels[1]}</span>
                                <span>{sliderLabels[2]}</span>
                            </div>

                            {/* Quick options */}
                            <div className={styles.quickPriceGrid}>
                                {quickPrices.map((qp, idx) => (
                                    <button 
                                        key={idx} 
                                        type="button" 
                                        className={styles.quickPriceBtn} 
                                        onClick={() => handleQuickPrice(qp.min, qp.max)}
                                    >
                                        {qp.label}
                                    </button>
                                ))}
                            </div>

                            <div className={styles.dropdownFooter}>
                                <button 
                                    type="button" 
                                    className={styles.priceClearBtn}
                                    onClick={() => {
                                        setMinPrice('');
                                        setMaxPrice('');
                                    }}
                                >
                                    Xóa giá
                                </button>
                                <button 
                                    type="button" 
                                    className={styles.priceApplyBtn}
                                    onClick={() => setOpenDropdown(null)}
                                >
                                    Xác nhận
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* --- PILL KHU VỰC --- */}
                <div className={styles.filterPillWrapper}>
                    <button 
                        type="button" 
                        className={`${styles.filterPill} ${location.name !== 'Toàn quốc' ? styles.filterPillActive : ''}`}
                        onClick={() => setIsLocationPopupOpen(true)}
                    >
                        <IoLocationSharp className={styles.pillIcon} style={{ color: '#ffba00' }} />
                        <span>{location.name}</span>
                        <MdKeyboardArrowDown className={styles.arrowIcon} />
                    </button>
                </div>

                {/* --- NÚT HÀNH ĐỘNG CHÍNH --- */}
                <div className={styles.filterActions}>
                    <button type="button" className={`${styles.actionButton} ${styles.applyButton}`} onClick={handleApply}>
                        <FaFilter size={12} style={{ marginRight: '6px' }} /> Áp dụng
                    </button>
                    <button type="button" className={`${styles.actionButton} ${styles.resetButton}`} onClick={handleReset}>
                        Xóa lọc
                    </button>
                </div>
            </div>
            
            <LocationSelectorPopup 
                isOpen={isLocationPopupOpen}
                onClose={() => setIsLocationPopupOpen(false)}
                onSelectLocation={handleSelectLocation}
            />
        </>
    );
};

export default FilterBar;