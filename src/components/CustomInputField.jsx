// src/components/CustomInputField.jsx

import React from 'react';
import styles from './CustomInputField.module.css';
import { numberToVietnameseWords } from '../utils/formatters';
import { MdKeyboardArrowDown } from 'react-icons/md';

const CustomInputField = ({
  label,
  icon: Icon,
  type = 'text',
  name,
  value,
  onChange,
  error,
  required = false,
  options = [],
  placeholder = '',
  suffixText = '',
  disabled = false,
  onFocus,
  onBlur,
  addon,
  overlay,
  rows = 5,
  maxLength,
  displayPrice, // Dành riêng cho định dạng hiển thị giá tiền
  rawPrice, // Giá trị số nguyên gốc của trường price
  onClick, // Hàm callback mở dialog
  displayValue // Nhãn hiển thị của giá trị đã chọn
}) => {
  const isTextArea = type === 'textarea';
  const isSelect = type === 'select';
  const isPrice = type === 'price';
  const isSelectDialog = type === 'select-dialog';
  const hasIcon = !!Icon;

  // Xác định class cho phần tử input/select/textarea
  const inputClass = `${styles.field} ${hasIcon ? styles.hasIcon : ''} ${error ? styles.fieldError : ''} ${isTextArea ? styles.textarea : ''} ${isSelectDialog ? styles.selectDialogField : ''}`;

  const renderField = () => {
    if (isSelectDialog) {
      return (
        <div
          className={`${inputClass} ${styles.selectDialog} ${disabled ? styles.selectDialogDisabled : ''}`}
          onClick={disabled ? null : onClick}
        >
          <span className={displayValue || value ? styles.selectDialogValue : styles.selectDialogPlaceholder}>
            {displayValue || value || placeholder || '-- Chọn --'}
          </span>
          <span className={styles.selectDialogArrow}>
            <MdKeyboardArrowDown />
          </span>
        </div>
      );
    }

    if (isSelect) {
      return (
        <select
          name={name}
          id={name}
          value={value || ''}
          onChange={onChange}
          className={`${inputClass} ${styles.select}`}
          disabled={disabled}
          onFocus={onFocus}
          onBlur={onBlur}
          required={required}
        >
          <option value="">-- Chọn --</option>
          {options.map((opt) => {
            const optVal = typeof opt === 'object' ? opt.value : opt;
            const optLabel = typeof opt === 'object' ? opt.label : opt;
            return (
              <option key={optVal} value={optVal}>
                {optLabel}
              </option>
            );
          })}
        </select>
      );
    }

    if (isTextArea) {
      return (
        <textarea
          name={name}
          id={name}
          value={value || ''}
          onChange={onChange}
          placeholder={placeholder}
          className={inputClass}
          disabled={disabled}
          onFocus={onFocus}
          onBlur={onBlur}
          required={required}
          rows={rows}
          maxLength={maxLength}
        />
      );
    }

    // Kiểu price (tiền tệ)
    if (isPrice) {
      return (
        <input
          type="text"
          name="price" // Giữ name là price theo form data mặc định
          id={name}
          value={displayPrice || ''}
          onChange={onChange}
          placeholder={placeholder}
          className={inputClass}
          disabled={disabled}
          onFocus={onFocus}
          onBlur={onBlur}
          required={required}
        />
      );
    }

    // Kiểu thường (text, number, v.v...)
    return (
      <input
        type={type}
        name={name}
        id={name}
        value={value || ''}
        onChange={onChange}
        placeholder={placeholder}
        className={inputClass}
        disabled={disabled}
        onFocus={onFocus}
        onBlur={onBlur}
        required={required}
        maxLength={maxLength}
      />
    );
  };

  return (
    <div className={styles.inputGroup}>
      {label && (
        <label htmlFor={name} className={styles.label}>
          {label}
          {required && <span className={styles.requiredStar}> *</span>}
        </label>
      )}
      <div className={styles.fieldContainer}>
        {hasIcon && (
          <span className={styles.iconWrapper}>
            <Icon className={styles.icon} />
          </span>
        )}

        {renderField()}

        {suffixText && !isTextArea && (
          <span className={styles.suffixText}>{suffixText}</span>
        )}

        {addon && <div className={styles.addonWrapper}>{addon}</div>}
        {overlay && <div className={styles.overlayWrapper}>{overlay}</div>}
      </div>

      {/* Hiển thị số tiền bằng chữ (tiếng Việt) nếu là trường price */}
      {isPrice && rawPrice && Number(rawPrice) > 0 && (
        <p className={styles.priceInWords}>
          Thành chữ: {numberToVietnameseWords(Number(rawPrice))}
        </p>
      )}

      {error && <p className={styles.errorText}>{error}</p>}
    </div>
  );
};

export default CustomInputField;
