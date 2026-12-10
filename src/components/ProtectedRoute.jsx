// src/components/ProtectedRoute.jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { currentUser, userProfile } = useAuth();
if (!currentUser) {
    // Sửa lại
    alert("Bạn phải đăng nhập để truy cập trang này.");
    return <Navigate to="/login" />;
}
if (currentUser && !currentUser.emailVerified) {
    return <Navigate to="/verify-email" />;
}
if (userProfile && !userProfile.isProfileSetup) {
    // Sửa lại
    alert("Vui lòng hoàn tất hồ sơ của bạn trước.");
    return <Navigate to="/setup-profile" />;
}

  return children;
};

export default ProtectedRoute;