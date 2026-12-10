// src/components/AdminRoute.jsx

import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const AdminRoute = () => {
    const { userProfile, loading } = useAuth();

    if (loading) {
        return <div>Đang kiểm tra quyền truy cập...</div>;
    }

    // Nếu user đã được xác thực, có hồ sơ, VÀ vai trò là 'admin'
    if (userProfile && userProfile.role === 'admin') {
        return <Outlet />; // Cho phép đi tiếp vào các route con (AdminLayout)
    }

    // Tất cả các trường hợp còn lại -> CÚT!
    console.error("ACCESS DENIED: User is not an admin or not logged in.");
    alert("Bạn không có quyền truy cập vào khu vực này.");
    return <Navigate to="/" />;
};

export default AdminRoute;