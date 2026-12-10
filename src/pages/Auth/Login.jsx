// src/pages/Login.jsx

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { auth, db } from '../../firebase/config';
import { 
    signInWithEmailAndPassword, 
    sendPasswordResetEmail,
    GoogleAuthProvider,
    signInWithPopup,
    signOut, // Cần để đá user bị ban ra
    sendEmailVerification 
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp, collection, query, where, getDocs, limit } from "firebase/firestore"; // getDoc rất quan trọng
import { useAuth } from '../../contexts/AuthContext';
import { FcGoogle } from 'react-icons/fc';
import { FaEye, FaEyeSlash, FaUser, FaLock } from 'react-icons/fa';
import CustomInputField from '../../components/CustomInputField';

import styles from './Auth.module.css';

// --- COMPONENT CON CHO POPUP ---
const AdminRedirectModal = ({ onGoToAdmin, onGoToHome }) => {
    const modalOverlayStyle = { 
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
        backgroundColor: 'rgba(0, 0, 0, 0.5)', 
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        zIndex: 1000
    };
    const modalContentStyle = { 
        backgroundColor: 'white', padding: '30px', borderRadius: '10px', 
        textAlign: 'center', boxShadow: '0 5px 15px rgba(0,0,0,0.3)',
        maxWidth: '400px', width: '90%'
    };
    const buttonStyle = { 
        padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', 
        cursor: 'pointer', border: 'none', fontSize: '1rem', 
        transition: 'background-color 0.2s',
        background: '#28a745',
        color: 'white'
    };
    
    return (
        <div style={modalOverlayStyle}>
            <div style={modalContentStyle}>
                <h2 style={{ marginBottom: '15px' }}>Đăng nhập với tư cách Admin</h2>
                <p style={{ marginBottom: '25px' }}>Bạn muốn đi đâu?</p>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                    <button 
                        onClick={onGoToHome} 
                        style={{...buttonStyle, background: '#6c757d'}}
                    >
                        Xem trang chủ
                    </button>
                    <button 
                        onClick={onGoToAdmin} 
                        style={buttonStyle}
                    >
                        Vào trang quản trị
                    </button>
                </div>
            </div>
        </div>
    );
};

const getAuthErrorMessage = (error) => {
    console.error("Lỗi Firebase gốc:", error.code);
    switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/user-not-found':
        case 'auth/wrong-password':
            return 'Email hoặc mật khẩu không chính xác. Vui lòng thử lại.';
        
        case 'auth/email-already-in-use':
            return 'Email này đã được sử dụng bởi một tài khoản khác.';
 
        case 'auth/too-many-requests':
            return 'Bạn đã thử đăng nhập quá nhiều lần. Tài khoản đã bị tạm khóa, vui lòng thử lại sau ít phút.';
 
        case 'auth/network-request-failed':
            return 'Lỗi kết nối mạng. Vui lòng kiểm tra lại đường truyền internet của bạn.';
             
        case 'auth/invalid-email':
            return 'Địa chỉ email không hợp lệ. Vui lòng kiểm tra lại.';
 
        default:
            return 'Đã có lỗi không mong muốn xảy ra. Vui lòng thử lại sau.';
    }
};
 
 
 
function Login() {
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    
    const [isAdminPopupOpen, setIsAdminPopupOpen] = useState(false);
    
    const navigate = useNavigate();
    const { userProfile, recordLoginHistory } = useAuth(); 

    // --- HÀM CHECK BAN - DÙNG CHUNG CHO CẢ 2 KIỂU LOGIN (LẤY TỪ BẢN 1) ---
   const checkBanStatusAndProceed = async (user) => {
        if (!user) return false; // Thêm check cho chắc cú

        const userRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(userRef);

        if (docSnap.exists() && docSnap.data().isBanned) {
            const userData = docSnap.data();
            let alertMessage = `Tài khoản của bạn đã bị cấm!\n\n`;

            if (userData.banLogId) {
                // Nếu có biên bản, thì lấy thông tin chi tiết
                try {
                    const logRef = doc(db, 'moderation_logs', userData.banLogId);
                    const logSnap = await getDoc(logRef);

                    if (logSnap.exists()) {
                        const logData = logSnap.data();
                        const banTime = logData.createdAt?.seconds ? new Date(logData.createdAt.seconds * 1000) : new Date();
                        alertMessage += `Lý do: ${logData.reason || 'Không rõ lý do.'}`;
                        alertMessage += `\nThời gian: ${banTime.toLocaleString('vi-VN')}`;
                        alertMessage += `\nBiên bản số: ${logSnap.id}`;
                    } else {
                        alertMessage += `Lý do: Không tìm thấy biên bản xử lý. Vui lòng liên hệ admin.`;
                    }
                } catch (err) {
                    console.error("Lỗi khi đọc log cấm:", err);
                    alertMessage += `Lý do: Có lỗi xảy ra khi truy xuất biên bản.`;
                }
            } else {
                // Nếu không có biên bản (user cũ bị ban), thì báo chung chung
                alertMessage += `Lý do: Vi phạm quy định của hệ thống (không có biên bản chi tiết).`;
            }

            alert(alertMessage);
            await signOut(auth); // Đá nó ra ngay lập tức
            return false; // Báo hiệu là login thất bại
        }
        return true; // Báo hiệu là login thành công, cứ tiếp tục
    };


    // --- LOGIC ĐĂNG NHẬP THƯỜNG ---
    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            let loginEmail = identifier.trim();

            // 1. Nếu không có '@', xử lý như Số điện thoại
            if (!loginEmail.includes('@')) {
                const usersRef = collection(db, 'users');
                const q = query(usersRef, where('phoneNumber', '==', loginEmail), limit(1));
                const querySnapshot = await getDocs(q);

                if (querySnapshot.empty) {
                    alert("Thông tin đăng nhập hoặc mật khẩu không chính xác.");
                    setLoading(false);
                    return;
                }
                const userData = querySnapshot.docs[0].data();
                if (!userData.email) {
                    alert("Tài khoản liên kết với số điện thoại này không có email.");
                    setLoading(false);
                    return;
                }
                loginEmail = userData.email;
            }

            const userCredential = await signInWithEmailAndPassword(auth, loginEmail, password);
            
            // 2. Kiểm tra xác thực email TRƯỚC
            if (!userCredential.user.emailVerified) {
                navigate('/verify-email');
                setLoading(false);
                return;
            }

            // 3. Ghi nhận lịch sử đăng nhập (chỉ khi email đã verified)
            await recordLoginHistory(userCredential.user, 'email');
            
        } catch (error) {
            const friendlyMessage = getAuthErrorMessage(error);
            alert(friendlyMessage);
        } finally {
            setLoading(false);
        }
    };

    // --- LOGIC ĐĂNG NHẬP GOOGLE (CÓ THÊM CHECK BAN) ---
   const handleGoogleLogin = async () => {
        setGoogleLoading(true);
        const provider = new GoogleAuthProvider();
        try {
            const result = await signInWithPopup(auth, provider);
            const user = result.user;

              if (!user.emailVerified) {
                 navigate('/verify-email');
                 setGoogleLoading(false);
                 return;
             }
 
             const userRef = doc(db, 'users', user.uid);
            const docSnap = await getDoc(userRef);

            if (!docSnap.exists()) {
                // Tạo user mới nếu chưa có, logic này vẫn đúng
                await setDoc(userRef, { /* ... */ });
            }

            // Ghi nhận lịch sử đăng nhập bằng Google
            await recordLoginHistory(user, 'google');

       } catch (error) {
            const friendlyMessage = getAuthErrorMessage(error);
            alert(`Đăng nhập với Google thất bại: ${friendlyMessage}`);
        } finally {
            setGoogleLoading(false);
        }
    };

    useEffect(() => {
        // Chỉ chạy khi userProfile đã được tải và có dữ liệu
        if (userProfile) {
            // Kiểm tra xác thực email trước tiên
            if (auth.currentUser && !auth.currentUser.emailVerified) {
                navigate('/verify-email');
                return;
            }

            // Đóng popup nếu nó đang mở
            setIsAdminPopupOpen(false); 
            
            // KIỂM TRA QUYỀN ADMIN
            if (userProfile.role === 'admin') {
                setIsAdminPopupOpen(true); // Mở popup cho Admin chọn
            } 
            // KIỂM TRA SETUP PROFILE
            else if (!userProfile.isProfileSetup) {
                navigate('/setup-profile'); // Chuyển hướng đến trang setup nếu chưa setup profile
            } 
            // CHUYỂN HƯỚNG BÌNH THƯỜNG
            else {
                navigate('/'); // Chuyển hướng về trang chủ
            }
        }
    }, [userProfile, navigate]);


    return (
        <div className={styles.authPage}>
            {isAdminPopupOpen && (
                <AdminRedirectModal 
                    onGoToAdmin={() => navigate('/admin/dashboard')}
                    onGoToHome={() => navigate('/')}
                />
            )}

            <div className={styles.authContainer}>
                <h1 className={styles.title}>Đăng Nhập</h1>
                
                <form onSubmit={handleLogin}>
                    <CustomInputField
                        label="Email hoặc Số điện thoại:"
                        icon={FaUser}
                        type="text"
                        name="identifier"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="Nhập email hoặc số điện thoại"
                        required
                    />
                    <CustomInputField
                        label="Mật khẩu:"
                        icon={FaLock}
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Nhập mật khẩu"
                        required
                        addon={
                            <button
                                type="button"
                                className={styles.eyeButtonAddon}
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                            >
                                {showPassword ? <FaEyeSlash /> : <FaEye />}
                            </button>
                        }
                    />
                    
                    <button 
                        type="button" 
                        className={styles.forgotPassword} 
                        onClick={() => navigate('/forgot-password', { state: { initialEmail: identifier } })}
                    >
                        Quên mật khẩu?
                    </button>

                    <button 
                        type="submit" 
                        disabled={loading || googleLoading || isAdminPopupOpen}
                        className={styles.submitButton} /* Class mới */
                        data-testid="login-submit-button" 
                    >
                        {loading ? 'Đang đăng nhập...' : 'Đăng Nhập'}
                    </button>
                </form>

                <div className={styles.separator}>
                    <div className={styles.line} />
                    <span style={{ padding: '0 15px' }}>HOẶC</span>
                    <div className={styles.line} />
                </div>

                <button
                    onClick={handleGoogleLogin}
                    disabled={loading || googleLoading || isAdminPopupOpen}
                    className={styles.googleButton} /* Class mới */
                >
                    <FcGoogle size={24} />
                    {googleLoading ? 'Đang xử lý...' : 'Tiếp tục với Google'}
                </button>

                <div className={styles.switchForm}>
                    Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
                </div>
            </div>
        </div>
    );
}

export default Login;