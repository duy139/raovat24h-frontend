// src/services/trackingService.js
import apiClient from '../api/api';
import { getDeviceInfo } from '../utils/deviceInfo';

// Bộ nhớ đệm lưu các sự kiện gần đây để lọc trùng lặp (ví dụ do React StrictMode chạy 2 lần)
const recentEvents = new Map();

// Tạo hoặc lấy sessionId trong sessionStorage (tồn tại trong suốt phiên tab duyệt web)
const getSessionId = () => {
  let sessId = sessionStorage.getItem('behavior_session_id');
  if (!sessId) {
    sessId = 'sess_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now();
    sessionStorage.setItem('behavior_session_id', sessId);
  }
  return sessId;
};

export const trackingService = {
  /**
   * Gửi log hành vi người dùng về backend API.
   * @param {string} eventType - Loại sự kiện (ví dụ: 'view_product', 'search', 'click_contact', 'like_product')
   * @param {object} eventData - Dữ liệu chi tiết về sự kiện
   */
  logEvent: async (eventType, eventData = {}) => {
    try {
      // Chống trùng lặp (deduplication): bỏ qua các sự kiện giống hệt nhau gửi liên tiếp trong 1.5 giây
      const eventKey = `${eventType}:${JSON.stringify(eventData)}`;
      const now = Date.now();
      const lastTime = recentEvents.get(eventKey);
      
      if (lastTime && (now - lastTime < 1500)) {
        // Sự kiện bị lặp trong thời gian ngắn (Strict Mode hoặc click đúp), bỏ qua không log
        return;
      }
      recentEvents.set(eventKey, now);

      // Định kỳ dọn dẹp bộ nhớ đệm để tránh rò rỉ bộ nhớ
      if (recentEvents.size > 100) {
        for (const [key, val] of recentEvents.entries()) {
          if (now - val > 5000) {
            recentEvents.delete(key);
          }
        }
      }

      const sessionId = getSessionId();

      // Phân tích thông tin thiết bị/trình duyệt
      let deviceInfo = {};
      try {
        deviceInfo = getDeviceInfo('none');
      } catch (err) {
        console.warn('Lỗi khi phân tích thông tin thiết bị cho tracking:', err);
      }

      // Gửi bất đồng bộ lên api backend
      apiClient.post('/behavior/log', {
        eventType,
        eventData,
        sessionId,
        deviceInfo
      }).catch(error => {
        // Nuốt lỗi log để không làm gián đoạn trải nghiệm người dùng
        console.debug('Lỗi ghi nhận tracking event:', error.message);
      });
    } catch (error) {
      console.debug('Lỗi trong hàm logEvent:', error);
    }
  }
};

export default trackingService;
