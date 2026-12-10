// src/components/UserStatus.jsx
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from '../firebase/config';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';

function UserStatus() {
  const [user, setUser] = useState(null); // Thông tin Firebase Auth user
  const [profile, setProfile] = useState(null); // Thông tin hồ sơ (avatar, displayName) từ Firestore
  const navigate = useNavigate();

  // Theo dõi trạng thái Auth và Profile
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Nếu có user, bắt đầu theo dõi dữ liệu profile từ Firestore
        const userRef = doc(db, 'users', currentUser.uid);
        const unsubscribeProfile = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            setProfile(docSnap.data());
          } else {
            setProfile(null);
          }
        });
        return () => unsubscribeProfile(); // Dọn dẹp listener Firestore
      } else {
        setProfile(null);
      }
    });

    return () => unsubscribeAuth(); // Dọn dẹp listener Auth
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/');
    } catch (error) {
      console.error("Lỗi đăng xuất:", error);
    }
  };

  // --- STYLE ĐƠN GIẢN ---
  const statusStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  };
  const avatarStyle = {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    objectFit: 'cover',
    border: '2px solid #d0021b',
  };
  const linkStyle = {
    color: '#d0021b',
    fontWeight: 'bold',
    textDecoration: 'none',
  };
  const buttonStyle = {
    background: 'transparent',
    border: '1px solid #d0021b',
    color: '#d0021b',
    padding: '5px 10px',
    borderRadius: '5px',
    cursor: 'pointer',
    marginLeft: '10px'
  };
  // --- END STYLE ---

  if (!user) {
    // Chưa đăng nhập: Hiển thị liên kết Đăng nhập / Đăng ký
    return (
      <div style={statusStyle}>
        <Link to="/login" style={linkStyle}>Đăng Nhập</Link>
        /
        <Link to="/register" style={linkStyle}>Đăng Ký</Link>
      </div>
    );
  }

  // Đã đăng nhập: Hiển thị avatar và tên
  const name = profile?.displayName || 'Người Dùng';
  const avatar = profile?.avatarUrl || 'https://via.placeholder.com/40/d0021b/ffffff?text=U';

  return (
    <div style={statusStyle}>
      <img 
        src={avatar} 
        alt="Avatar" 
        style={avatarStyle} 
        title={`Xin chào, ${name}`}
      />
      <span style={{ fontWeight: 'bold' }}>{name}</span>
      <button onClick={handleLogout} style={buttonStyle}>
        Đăng Xuất
      </button>
      {/* Thêm link để chỉnh sửa hồ sơ nếu cần */}
      {/* <Link to="/setup-profile" style={linkStyle}>Sửa hồ sơ</Link> */}
    </div>
  );
}

export default UserStatus;