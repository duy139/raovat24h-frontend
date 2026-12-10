// src/utils/formatters.js

import { format, formatDistanceToNowStrict, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';

// =================================================================
// === HÀM CHUYỂN ĐỔI NGÀY THÁNG ĐA NĂNG ===
// =================================================================

/**
 * Hàm "thông dịch viên" đa năng.
 * Chuyển đổi timestamp của Firebase hoặc chuỗi ISO từ API thành đối tượng Date của JS.
 * @param {object | string} dateInput - Đầu vào có thể là Timestamp, chuỗi ISO, hoặc object {_seconds}.
 * @returns {Date|null} - Trả về đối tượng Date hoặc null nếu đầu vào không hợp lệ.
 */
const toJavaScriptDate = (dateInput) => {
    if (!dateInput) return null;
    
    // Nếu là object Timestamp của Firebase
    if (typeof dateInput.toDate === 'function') {
        return dateInput.toDate();
    }
    
    // Nếu là chuỗi (từ JSON API - ví dụ: "2025-10-16T14:31:44.089Z")
    if (typeof dateInput === 'string') {
        // Sử dụng parseISO từ date-fns để phân tích chuỗi ISO
        return parseISO(dateInput); 
    }

    // Nếu là kiểu số (number) - ví dụ timestamp miliseconds hoặc seconds
    if (typeof dateInput === 'number') {
        // Nếu là seconds (nhỏ hơn 10000000000)
        if (dateInput < 10000000000) {
            return new Date(dateInput * 1000);
        }
        return new Date(dateInput);
    }

    // Nếu là object { _seconds, _nanoseconds } từ firebase-admin
    if (dateInput._seconds) {
        return new Date(dateInput._seconds * 1000);
    }
    
    // Nếu nó đã là một đối tượng Date rồi
    if (dateInput instanceof Date) {
        return dateInput;
    }

    return null; // Không nhận diện được
};

// =================================================================
// === HÀM FORMAT NGÀY THÁNG ===
// =================================================================

/**
 * Format timestamp/chuỗi ngày thành chuỗi thời gian tương đối (ví dụ: "khoảng 5 phút trước").
 * @param {object | string} dateInput - Timestamp, chuỗi ISO, hoặc object {_seconds}.
 */
export const formatRelativeTime = (dateInput) => {
    const date = toJavaScriptDate(dateInput);
    if (!date) return '';
    
    // Sử dụng formatDistanceToNowStrict để có output dạng "5 phút", "2 giờ"...
    return formatDistanceToNowStrict(date, {
        addSuffix: true,
        locale: vi
    });
};

/**
 * Format timestamp/chuỗi ngày thành dạng dd/mm/yyyy.
 * @param {object | string} dateInput - Timestamp, chuỗi ISO, hoặc object {_seconds}.
 */
export const formatDate = (dateInput) => {
    const date = toJavaScriptDate(dateInput);
    if (!date) return 'Không rõ';

    return format(date, 'dd/MM/yyyy');
};

// =================================================================
// === HÀM FORMAT SỐ LIỆU (Giữ nguyên) ===
// =================================================================

/**
 * Chuyển đổi một số thành chuỗi chữ tiếng Việt.
 * @param {number} num - Số cần chuyển đổi.
 * @returns {string} - Chuỗi chữ tiếng Việt.
 */
export const numberToVietnameseWords = (num) => {
  if (num === null || num === undefined) return "";
  if (num === 0) return "Không đồng";

  const units = ["", " nghìn", " triệu", " tỷ", " nghìn tỷ", " triệu tỷ", " tỷ tỷ"];
  let result = "";
  let i = 0;
  let numStr = String(Math.floor(num));

  while (numStr.length > 3) {
    let chunk = numStr.slice(-3);
    if (Number(chunk) !== 0) {
      result = `${Number(chunk).toLocaleString('vi-VN')}${units[i]} ${result}`;
    }
    numStr = numStr.slice(0, -3);
    i++;
  }

  if (Number(numStr) !== 0) {
    result = `${Number(numStr).toLocaleString('vi-VN')}${units[i]} ${result}`;
  }

  return result.trim() + " đồng";
};


/**
 * Định dạng một chuỗi số thành dạng có dấu chấm phân cách hàng nghìn.
 * @param {string | number} value - Giá trị cần format.
 * @returns {string} - Chuỗi đã được format.
 */
export const formatNumber = (value) => {
  const numString = String(value).replace(/\D/g, "");
  if (numString === "") return "";
  return Number(numString).toLocaleString("vi-VN");
};