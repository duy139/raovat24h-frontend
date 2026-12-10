// src/components/LocationSelectorPopup.jsx

import React, { useState, useEffect, useRef } from 'react';
import { IoClose, IoLocationSharp } from 'react-icons/io5';
import { MdKeyboardArrowDown } from 'react-icons/md';
import { fetchProvinces, fetchDistricts } from '../../services/locationService';

// Import CSS module từ Header để tái sử dụng một số style chung
import styles from './Header.module.css';

/**
 * Component Popup/Dropdown chọn Tỉnh/Thành phố và Quận/Huyện.
 * @param {object} props
 * @param {boolean} props.isOpen - Trạng thái đóng mở popup.
 * @param {function} props.onClose - Hàm đóng popup.
 * @param {function} props.onSelectLocation - Hàm callback khi áp dụng lựa chọn.
 */
function LocationSelectorPopup({ isOpen, onClose, onSelectLocation }) {
    // State cho dữ liệu
    const [provinces, setProvinces] = useState([]);
    const [districts, setDistricts] = useState([]);
    // State cho lựa chọn hiện tại
    const [selectedProvinceCode, setSelectedProvinceCode] = useState('');
    const [selectedDistrictCode, setSelectedDistrictCode] = useState('');

    const popupRef = useRef(null);

    // 1. Fetch Provinces khi component mount
    useEffect(() => {
        const loadProvinces = async () => {
            const data = await fetchProvinces();
            setProvinces(data);
        };
        loadProvinces();
    }, []);

    // 2. Fetch Districts khi selectedProvinceCode thay đổi
    useEffect(() => {
        if (selectedProvinceCode) {
            const loadDistricts = async () => {
                const data = await fetchDistricts(selectedProvinceCode);
                setDistricts(data);
                setSelectedDistrictCode(''); // Reset quận/huyện khi tỉnh/tp thay đổi
            };
            loadDistricts();
        } else {
            setDistricts([]);
            setSelectedDistrictCode('');
        }
    }, [selectedProvinceCode]);

    // 3. Handle click outside
    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (event) => {
            if (popupRef.current && !popupRef.current.contains(event.target)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    // Lấy tên của tỉnh/thành phố và quận/huyện đã chọn
    const selectedProvince = provinces.find(p => p.code === parseInt(selectedProvinceCode));
    const selectedDistrict = districts.find(d => d.code === parseInt(selectedDistrictCode));

    const handleProvinceChange = (e) => {
        setSelectedProvinceCode(e.target.value);
    };

    const handleDistrictChange = (e) => {
        setSelectedDistrictCode(e.target.value);
    };

    const handleApply = () => {
        onSelectLocation({
            provinceName: selectedProvince?.name || 'Toàn quốc',
            provinceCode: selectedProvince?.code || null,
            districtName: selectedDistrict?.name || null,
            districtCode: selectedDistrict?.code || null,
        });
        onClose();
    };

    const handleReset = () => {
        setSelectedProvinceCode('');
        setSelectedDistrictCode('');
    };

    return (
        <div className={styles.locationPopupOverlay}>
            <div className={styles.locationPopup} ref={popupRef}>
                <div className={styles.popupHeader}>
                    <h2>Khu vực</h2>
                    <button className={styles.closeButton} onClick={onClose}><IoClose size={24} /></button>
                </div>
                <div className={styles.popupContent}>
                    
                    {/* KHU VỰC CHỌN TỈNH/THÀNH PHỐ */}
                    <div className={styles.selectGroup}>
                        <label className={styles.selectLabel}>Chọn tỉnh thành <span className={styles.requiredStar}>*</span></label>
                        <div className={`${styles.customSelect} ${styles.inputFilled}`}>
                            <select 
                                value={selectedProvinceCode} 
                                onChange={handleProvinceChange}
                            >
                                <option value="">Toàn quốc</option>
                                {provinces.map((province) => (
                                    <option key={province.code} value={province.code}>
                                        {province.name}
                                    </option>
                                ))}
                            </select>
                            <MdKeyboardArrowDown className={styles.selectIcon} />
                        </div>
                    </div>
                    
                    {/* KHU VỰC CHỌN QUẬN/HUYỆN */}
                    <div className={styles.selectGroup}>
                        <label className={styles.selectLabel}>Chọn quận huyện <span className={styles.requiredStar}>*</span></label>
                        <div className={`${styles.customSelect} ${!selectedProvinceCode ? styles.inputDisabled : ''}`}>
                            <select 
                                value={selectedDistrictCode} 
                                onChange={handleDistrictChange} 
                                disabled={!selectedProvinceCode}
                            >
                                <option value="">Chọn quận huyện</option>
                                {districts.map((district) => (
                                    <option key={district.code} value={district.code}>
                                        {district.name}
                                    </option>
                                ))}
                            </select>
                            <MdKeyboardArrowDown className={styles.selectIcon} />
                        </div>
                    </div>

                </div>
                <div className={styles.popupActions}>
                    <button className={styles.resetButton} onClick={handleReset}>Đặt lại</button>
                    <button className={`${styles.applyButton} ${styles.yellowButton}`} onClick={handleApply}>Áp dụng</button>
                </div>
            </div>
        </div>
    );
}

export default LocationSelectorPopup;