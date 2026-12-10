import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { FaGooglePlay, FaTimes, FaMobileAlt, FaGavel, FaApple } from "react-icons/fa";
import { QRCodeSVG } from "qrcode.react";
import raovatLogo from "./assets/raovat24h_logo.png";

import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { auth } from "./firebase/config";
import { signOut } from "firebase/auth";

import Header from "./components/Header/Header";
import Footer from "./components/Footer";
import ProductList from "./pages/ProductList";
import ProductDetail from "./pages/ProductDetail";
import CreatePost from "./pages/CreatePost";
import Login from "./pages/Auth/Login";
import Register from "./pages/Auth/Register";
import ForgotPassword from "./pages/Auth/ForgotPassword";
import EmailVerification from "./pages/Auth/EmailVerification";
import SetupProfile from "./pages/SetupProfile";
import ProtectedRoute from "./components/ProtectedRoute";
import UserProfile from "./pages/UserProfile";
import ManagePosts from "./pages/ManagePosts";
import EditPost from "./pages/EditPost";
import PreviewPost from "./pages/PreviewPost";
import EditDraftPost from "./pages/EditDraftPost";
import PublicProfile from "./pages/PublicProfile";
import ChatPage from "./pages/ChatPage";
import UpgradeVipPage from './pages/UpgradeVipPage';
import PaymentPage from './pages/PaymentPage';
import SearchResultsPage from './pages/SearchResultsPage';
import TransactionHistoryPage from "./pages/TransactionHistoryPage";
import LikedPostsPage from './pages/LikedPostsPage';
import NotFound from "./components/NotFound";
import Chatbot from "./components/Chatbot/Chatbot";

import "./App.css";

import AdminRoute from "./components/AdminRoute";
import AdminLayout from "./admin/layouts/AdminLayout";
import DashboardPage from "./admin/pages/DashboardPage";
import AdminManageUsers from "./admin/pages/AdminManageUsers";
import AdminManagePosts from "./admin/pages/AdminManagePosts";
import AdminRevenue from "./admin/pages/AdminRevenue";
import AdminManageCategories from './admin/pages/AdminManageCategories';
import AdminModerationLogs from './admin/pages/AdminModerationLogs';
import AdminSearchStats from './admin/pages/AdminSearchStats';


// =========================================================================
// === COMPONENT THÔNG BÁO BỊ BAN - VŨ KHÍ TỐI THƯỢNG ===
// =========================================================================
const BanNotification = () => {
    // Lấy thông tin bị ban và hàm để xóa thông báo từ Context
    const { banInfo, clearBanInfo } = useAuth();

    // Nếu không có thông tin ban, thì không hiện gì cả
    if (!banInfo) return null;

    const banLogId = banInfo.id || 'Không có';
    const reason = banInfo.reason || 'Vi phạm quy chuẩn cộng đồng';
    
    // Format thời gian
    let banTime = 'Không rõ';
    if (banInfo.createdAt) {
        const seconds = banInfo.createdAt.seconds || banInfo.createdAt._seconds;
        if (seconds) {
            const date = new Date(seconds * 1000);
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = date.getFullYear();
            banTime = `${hours}:${minutes} ngày ${day}/${month}/${year}`;
        }
    }

    // Hàm xử lý khi người dùng bấm nút "Tôi đã hiểu"
    const handleDismiss = async () => {
        await signOut(auth); // Sút cổ nó khỏi hệ thống
        clearBanInfo();      // Xóa thông báo khỏi state để nó không hiện lại
    };

    return (
        <div className="ban-overlay">
            <div className="ban-card">
                <div className="ban-icon-container">
                    <FaGavel className="ban-icon" />
                </div>
                <h2 className="ban-title">Tài khoản bị đình chỉ</h2>
                
                {/* Khối thông tin vi phạm */}
                <div className="ban-detail-box">
                    <p><strong>Thời gian:</strong> {banTime}</p>
                    <p className="ban-reason"><strong>Lý do:</strong> {reason}</p>
                    <p className="ban-log-id"><strong>Mã biên bản (Log ID):</strong> {banLogId}</p>
                </div>

                <p className="ban-desc">
                    Chúng tôi rất tiếc phải thông báo rằng tài khoản của bạn đã tạm thời bị đình chỉ do vi phạm Quy chuẩn cộng đồng của RaoVat24H.
                    <br /><br />
                    Nếu bạn cho rằng đây là một sự nhầm lẫn, vui lòng gửi email khiếu nại kèm theo Mã biên bản về địa chỉ bộ phận hỗ trợ của chúng tôi để được xem xét lại:
                </p>

                {/* Khối email hỗ trợ */}
                <div className="ban-support-box">
                    <p className="ban-support-email"><strong>Email:</strong> support@raovat24h.vn</p>
                    <p className="ban-support-subject"><strong>Tiêu đề:</strong> [KHIẾU NẠI] - Yêu cầu xem xét lại tài khoản - {banLogId}</p>
                </div>

                <p className="ban-footer-note">
                    Đội ngũ hỗ trợ sẽ phản hồi bạn trong vòng 24-48 giờ làm việc.
                </p>

                <button className="ban-submit-btn" onClick={handleDismiss}>
                    ĐÃ HIỂU VÀ ĐĂNG XUẤT
                </button>
            </div>
        </div>
    );
}

// =========================================================================
// === COMPONENT APP CHÍNH (WRAPPED) ===
// =========================================================================
function AppContent() {
  const location = useLocation();
  const [showToast, setShowToast] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const { currentUser } = useAuth();

  // Logic kiểm tra layout
  const isChatPage = location.pathname.startsWith("/tin-nhan");
  const isAdminPage = location.pathname.startsWith("/admin");
  const isAuthPage = ['/login', '/register', '/forgot-password', '/verify-email'].includes(location.pathname);
  const shouldHideHeader = isAdminPage;
  const shouldHideFooter = isChatPage || isAdminPage || isAuthPage; 
  const layoutClass = isChatPage ? "chat-layout" : isAdminPage ? "admin-layout" : "default-layout";

  // Lắng nghe phím F5, Ctrl+R, Ctrl+F5 để xóa sessionStorage flag giúp toast hiện lại khi tải lại trang có chủ đích
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F5' || (e.ctrlKey && e.key === 'r') || (e.ctrlKey && e.key === 'F5')) {
        sessionStorage.removeItem('mobile_toast_shown_this_session');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    // Không hiện thông báo nếu đang ở trang Admin
    if (isAdminPage) {
      setShowToast(false);
      return;
    }

    // Nếu đang ở trang Đăng nhập / Đăng ký thì luôn hiển thị không giới hạn
    if (location.pathname === '/login' || location.pathname === '/register') {
      setShowToast(true);
      return;
    }

    // Kiểm tra xem đã hiện thông báo trong session này chưa (giúp tránh hiện lại mỗi khi reload thường)
    const shownThisSession = sessionStorage.getItem('mobile_toast_shown_this_session');
    if (shownThisSession) {
      setShowToast(false);
      return;
    }

    // Kiểm tra khoảng thời gian giữa các lần hiện (ví dụ: cách nhau 24 giờ)
    const lastShown = localStorage.getItem('mobile_toast_last_shown');
    const now = Date.now();
    const twentyFourHours = 24 * 60 * 60 * 1000;

    if (lastShown && (now - parseInt(lastShown, 10) < twentyFourHours)) {
      setShowToast(false);
    } else {
      setShowToast(true);
      // Đánh dấu đã hiện trong session này và cập nhật thời gian lưu trữ
      sessionStorage.setItem('mobile_toast_shown_this_session', 'true');
      localStorage.setItem('mobile_toast_last_shown', now.toString());
    }
  }, [isAdminPage, location.pathname]);

  return (
    <div className={layoutClass}>
      {!shouldHideHeader && <Header />}

      <BanNotification />

      {/* --- THÔNG BÁO TẢI APP DI ĐỘNG --- */}
      {showToast && !isAdminPage && (
        <div 
          className="mobile-toast" 
          onClick={() => {
            setShowModal(true);
            setShowToast(false);
          }}
        >
          <img src={raovatLogo} alt="Logo" className="mobile-toast-logo-img" />
          <div className="mobile-toast-body">
            <div className="mobile-toast-title">Thông báo</div>
            <p className="mobile-toast-desc">RaoVat24H hiện đã có trên nền tảng di động! Ấn vào đây để tải ngay ứng dụng.</p>
          </div>
          <button 
            type="button" 
            className="mobile-toast-close" 
            onClick={(e) => {
              e.stopPropagation(); // Ngăn mở Dialog khi chỉ muốn tắt toast
              setShowToast(false);
            }}
            aria-label="Đóng thông báo"
          >
            <FaTimes />
          </button>
        </div>
      )}

      {/* --- DIALOG TẢI APP KÈM QR CODE --- */}
      {showModal && (
        <div className="mobile-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="mobile-modal-card" onClick={(e) => e.stopPropagation()}>
            <button 
              type="button" 
              className="mobile-modal-close-btn" 
              onClick={() => setShowModal(false)}
              aria-label="Đóng"
            >
              <FaTimes />
            </button>
            <img src={raovatLogo} alt="Logo" className="mobile-modal-logo-img" />
            <h2 className="mobile-modal-title">Tải Ứng Dụng RaoVat24H</h2>
            <p className="mobile-modal-desc">
              Quét mã QR bằng điện thoại của bạn hoặc truy cập liên kết bên dưới để tải và cài đặt ứng dụng RaoVat24H.
            </p>
            
            <div className="qr-container">
              <QRCodeSVG 
                value="https://github.com/duy139/RaoVat24H_Moblie/releases/tag/0.1.6" 
                size={140}
                bgColor="#ffffff"
                fgColor="#000000"
                level="Q"
              />
              <div className="qr-caption">Quét để cài đặt (Android / iOS)</div>
            </div>

            <div className="download-actions">
              <a 
                href="https://play.google.com/store/apps" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="google-play-btn"
              >
                <FaGooglePlay />
                Tải Trên Google Play
              </a>
              <a 
                href="https://apps.apple.com/app" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="app-store-btn"
              >
                <FaApple />
                Tải Trên App Store
              </a>
            </div>
            
            <div className="modal-footer-text">
              * Hỗ trợ hệ điều hành Android 8.0 & iOS 13 trở lên
            </div>
          </div>
        </div>
      )}

      {isChatPage ? (
        <Routes>
          <Route path="/tin-nhan/*" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
        </Routes>
      ) : (
        <main 
            style={
                // Nếu là Admin HOẶC Auth Page -> Full width (flexGrow: 1)
                // Ngược lại -> Giới hạn 1400px
                (isAdminPage || isAuthPage) 
                    ? { flexGrow: 1, padding: 0, margin: 0, width: '100%' } 
                    : { maxWidth: "1400px", margin: "20px auto", padding: "0 20px", width: '100%' }
            }
        >
          <Routes>
            {/* === USER/PUBLIC ROUTES === */}
            <Route path="/" element={<ProductList />} />
             <Route path="/tim-kiem" element={<SearchResultsPage />} />
            <Route path="/san-pham/:productId" element={<ProductDetail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/verify-email" element={<EmailVerification />} />
            <Route path="/setup-profile" element={<SetupProfile />} />
            <Route path="/upgrade-vip" element={<ProtectedRoute><UpgradeVipPage /></ProtectedRoute>} />
            <Route path="/thanh-toan/:sessionId" element={<ProtectedRoute><PaymentPage /></ProtectedRoute>} />
            <Route path="/trang-ca-nhan" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
            <Route path="/dang-tin" element={<ProtectedRoute><CreatePost /></ProtectedRoute>} />
            <Route path="/quan-ly-tin" element={<ProtectedRoute><ManagePosts /></ProtectedRoute>} />
            <Route path="/sua-tin/:productId" element={<ProtectedRoute><EditPost /></ProtectedRoute>} />
            <Route path="/xem-truoc" element={<PreviewPost />} />
            <Route path="/sua-tin-nhap/:draftId" element={<ProtectedRoute><EditDraftPost /></ProtectedRoute>} />
            <Route path="/user/:userId" element={<PublicProfile />} />
             <Route 
            path="/lich-su-giao-dich" 
            element={
                <ProtectedRoute>
                    <TransactionHistoryPage />
                </ProtectedRoute>
            } 
        />
<Route 
            path="/tin-da-thich" 
            element={
                <ProtectedRoute>
                    <LikedPostsPage />
                </ProtectedRoute>
            } 
        />
            {/* --- ADMIN ROUTES --- */}
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="users" element={<AdminManageUsers />} />
                <Route path="posts" element={<AdminManagePosts />} />
                <Route path="revenue" element={<AdminRevenue />} />
                <Route path="categories" element={<AdminManageCategories />} />
                                <Route path="history" element={<AdminModerationLogs />} />
                                <Route path="search-stats" element={<AdminSearchStats />} />

              </Route>
            </Route>
          <Route path="*" element={
                <NotFound 
                    title="Trang không tìm thấy"
                    message="Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi."
                />
            } />
          </Routes>
        </main>
      )}
      {!isAdminPage && !isAuthPage && currentUser && <Chatbot />}
      {!shouldHideFooter && <Footer />}
    </div>
  );
}


function App() {
  return (
      <AuthProvider>
        <AppContent />
      </AuthProvider>
  );
}

export default App;