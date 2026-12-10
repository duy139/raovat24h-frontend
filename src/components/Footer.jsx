// src/components/Footer.jsx

import React from "react";
import { Link } from "react-router-dom";
import {
  FaFacebook,
  FaYoutube,
  FaInstagram,
  FaGooglePlay,
  FaApple,
} from "react-icons/fa";
import styles from "./Footer.module.css";

function Footer() {
  const RICKROLL_URL = "https://www.youtube.com/watch?v=xvFZjo5PgG0&list=RDxvFZjo5PgG0&start_radio=1";
  return (
    <footer className={styles.footer}>
      <div className={styles.footerContent}>
        {/* CỘT 1: GIỚI THIỆU */}
        <div className={styles.column}>
          <div className={styles.logo}>
            {/* Sử dụng span để có thể tạo màu vàng cho text */}
            <span className={styles.logoText}>Rao vặt 24H</span>
          </div>
          <p className={styles.description}>
            Nền tảng rao vặt hàng đầu Việt Nam, giúp kết nối người mua và người
            bán một cách an toàn và hiệu quả.
          </p>
          <div className={styles.socialIcons}>
            <FaFacebook className={styles.socialIcon} size={24} />
            <a 
              href={RICKROLL_URL} 
              target="_blank" // Mở trong tab mới
              rel="noopener noreferrer" // Bảo mật
            >
              <FaYoutube className={styles.socialIcon} size={24} />
            </a>
            <FaInstagram className={styles.socialIcon} size={24} />
          </div>
        </div>

        {/* CỘT 2: HỖ TRỢ KHÁCH HÀNG */}
        <div className={styles.column}>
          <h4 className={styles.columnTitle}>Hỗ trợ khách hàng</h4>
          <a href="/lien-he.html" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Liên hệ hỗ trợ
          </a>
          <a href="/cau-hoi.html" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Câu hỏi thường gặp
          </a>
          <a href="/huong-dan.html" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Hướng dẫn đăng tin
          </a>
          <a href="/bao-mat.html" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Bảo mật thông tin
          </a>
        </div>

        {/* CỘT 3: QUY ĐỊNH */}
        <div className={styles.column}>
          <h4 className={styles.columnTitle}>Quy định</h4>
          <a href="/quy-che.html" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Quy chế hoạt động
          </a>
          <a href="/dieu-khoan.html" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Điều khoản sử dụng
          </a>
          <a href="/tranh-chap.html" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Cơ chế giải quyết tranh chấp
          </a>
          <a href="/chinh-sach-ban-hang.html" target="_blank" rel="noopener noreferrer" className={styles.link}>
            Chính sách bán hàng
          </a>
        </div>

        {/* CỘT 4: TẢI ỨNG DỤNG */}
        <div className={styles.column}>
          <h4 className={styles.columnTitle}>Tải ứng dụng</h4>

          <a
            href="https://play.google.com/store/apps/details?id=com.chotot.vn" // <-- Thay link tại đây
            target="_blank"
            rel="noopener noreferrer"
            className={styles.appButton}
          >
            <FaGooglePlay size={20} />
            <span>Google Play</span>
          </a>

          <a
            href="https://apps.apple.com/us/app/ch%E1%BB%A3-t%E1%BB%91t-chuy%C3%AAn-mua-b%C3%A1n-online/id790034666" // <-- Thay link tại đây
            target="_blank"
            rel="noopener noreferrer"
            className={styles.appButton}
          >
            <FaApple size={20} />
            <span>App Store</span>
          </a>
        </div>
      </div>

      {/* FOOTER BOTTOM - THÔNG TIN CÔNG TY */}
      <div className={styles.footerBottom}>
        <p>
          © 2025 Rao vặt 24H. Công ty Cổ phần Thương mại & Dịch vụ Trực tuyến.
          <br />
          Giấy phép ĐKKD số 0123456789 do Sở KHĐT TP.HCM cấp ngày 25/11/2025.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
