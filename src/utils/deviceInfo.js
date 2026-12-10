// src/utils/deviceInfo.js
import { UAParser } from 'ua-parser-js';

/**
 * Lấy thông tin thiết bị của người dùng hiện tại từ userAgent.
 * @param {string} loginMethod - Phương thức đăng nhập: 'email' hoặc 'google'
 * @returns {{ browser: string, os: string, deviceType: string, loginMethod: string }}
 */
export function getDeviceInfo(loginMethod = 'email') {
  const parser = new UAParser(navigator.userAgent);
  const result = parser.getResult();

  const browserName = result.browser.name || 'Unknown Browser';
  const browserVersion = result.browser.major || result.browser.version || '';
  const browser = browserVersion ? `${browserName} ${browserVersion}` : browserName;

  const osName = result.os.name || 'Unknown OS';
  const osVersion = result.os.version || '';
  const os = osVersion ? `${osName} ${osVersion}` : osName;

  // ua-parser-js trả về 'mobile', 'tablet', hoặc undefined (desktop)
  const deviceTypeRaw = result.device.type;
  let deviceType = 'Desktop';
  if (deviceTypeRaw === 'mobile') deviceType = 'Mobile';
  else if (deviceTypeRaw === 'tablet') deviceType = 'Tablet';

  return { browser, os, deviceType, loginMethod };
}
