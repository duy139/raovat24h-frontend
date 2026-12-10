import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { auth, db } from '../../firebase/config';
import { sendPasswordResetEmail } from 'firebase/auth';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { FaChevronLeft, FaEnvelope } from 'react-icons/fa';
import styles from './Auth.module.css';

// Hàm che email phần giữa dạng spoiler
const splitEmailForSpoiler = (email) => {
    if (!email) return { visibleStart: "", hiddenMiddle: "", visibleEnd: "", domain: "" };
    const parts = email.split('@');
    if (parts.length < 2) return { visibleStart: email, hiddenMiddle: "", visibleEnd: "", domain: "" };
    const username = parts[0];
    const domain = '@' + parts[1];
    
    let startLength = 1;
    let endLength = 0;
    const L = username.length;
    
    if (L > 2) {
        endLength = 1;
        if (L >= 8) {
            startLength = 3;
        } else if (L >= 5) {
            startLength = 2;
        } else {
            startLength = 1;
        }
    } else if (L > 0) {
        startLength = 1;
        endLength = 0;
    }
    
    const visibleStart = username.substring(0, startLength);
    const visibleEnd = endLength > 0 ? username.substring(L - endLength) : "";
    const hiddenMiddle = username.substring(startLength, L - endLength);
    
    return { visibleStart, hiddenMiddle, visibleEnd, domain };
};

// Modal thông báo thành công
const SuccessResetModal = ({ email, onClose }) => {
    const [revealed, setRevealed] = useState(false);
    const { visibleStart, hiddenMiddle, visibleEnd, domain } = splitEmailForSpoiler(email);

    return (
        <div className={styles.modalOverlay}>
            <div className={styles.modalContent}>
                <div className={styles.modalIconContainer}>
                    <FaEnvelope className={styles.modalIcon} />
                </div>
                <h2 className={styles.modalTitle}>Đã gửi email!</h2>
                <p className={styles.modalDescription}>
                    Vui lòng kiểm tra hộp thư của email <br />
                    <strong style={{ color: '#ffba00' }}>
                        {visibleStart}
                        <span 
                            className={`${styles.spoilerText} ${revealed ? styles.revealed : ''}`}
                            onClick={() => setRevealed(true)}
                            title="Nhấp chuột để xem email"
                        >
                            {hiddenMiddle}
                        </span>
                        {visibleEnd}
                        {domain}
                    </strong> <br />
                    (kể cả mục Spam) để đặt lại mật khẩu mới.
                </p>
                <button 
                    onClick={onClose} 
                    className={styles.submitButton}
                    style={{ marginTop: '10px' }}
                >
                    VỀ TRANG ĐĂNG NHẬP
                </button>
            </div>
        </div>
    );
};

function ForgotPassword() {
    const navigate = useNavigate();
    const location = useLocation();
    const [identifier, setIdentifier] = useState('');
    const [loading, setLoading] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [targetEmail, setTargetEmail] = useState('');

    useEffect(() => {
        // Lấy email từ query state nếu được truyền từ trang Login
        if (location.state && location.state.initialEmail) {
            setIdentifier(location.state.initialEmail);
        }
    }, [location]);

    const handleResetPassword = async (e) => {
        e.preventDefault();
        const input = identifier.trim();

        if (!input) {
            alert("Vui lòng nhập Email hoặc Số điện thoại.");
            return;
        }

        setLoading(true);
        try {
            let email = input;

            // 1. NẾU LÀ SỐ ĐIỆN THOẠI (Không chứa '@')
            if (!input.includes('@')) {
                const usersRef = collection(db, 'users');
                const q = query(usersRef, where('phoneNumber', '==', input), limit(1));
                const querySnapshot = await getDocs(q);

                if (querySnapshot.empty) {
                    alert("Số điện thoại này chưa được đăng ký.");
                    setLoading(false);
                    return;
                }

                email = querySnapshot.docs[0].data().email;
            } else {
                // NẾU LÀ EMAIL (Validate đơn giản)
                const emailRegExp = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
                if (!emailRegExp.test(input)) {
                    alert("Định dạng email không hợp lệ.");
                    setLoading(false);
                    return;
                }
            }

            // 2. Gửi email reset mật khẩu
            await sendPasswordResetEmail(auth, email);
            setTargetEmail(email);
            setShowSuccessModal(true);

        } catch (error) {
            console.error("Lỗi khôi phục mật khẩu:", error);
            let msg = "Đã có lỗi xảy ra. Vui lòng thử lại.";
            if (error.code === 'auth/user-not-found') {
                msg = "Tài khoản không tồn tại.";
            } else if (error.code === 'auth/invalid-email') {
                msg = "Địa chỉ email không hợp lệ.";
            }
            alert(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.authPage}>
            {showSuccessModal && (
                <SuccessResetModal 
                    email={targetEmail} 
                    onClose={() => navigate('/login')} 
                />
            )}

            <div className={styles.authContainer}>
                {/* Nút quay lại */}
                <div className={styles.backButtonContainer}>
                    <button 
                        onClick={() => navigate('/login')} 
                        className={styles.backIconButton}
                    >
                        <FaChevronLeft size={16} style={{ marginRight: '6px' }} />
                        <span>Quay lại</span>
                    </button>
                </div>

                <h1 className={styles.title} style={{ textAlign: 'left', marginBottom: '12px' }}>
                    Khôi phục mật khẩu
                </h1>
                
                <p className={styles.descriptionText}>
                    Đừng lo lắng! Hãy nhập Email hoặc Số điện thoại của bạn, chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu vào email đăng ký.
                </p>

                <form onSubmit={handleResetPassword}>
                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Email hoặc Số điện thoại:</label>
                        <input
                            className={styles.input}
                            type="text"
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            placeholder="Nhập email hoặc số điện thoại"
                            required
                            disabled={loading}
                        />
                    </div>

                    <button 
                        type="submit" 
                        disabled={loading}
                        className={styles.submitButton}
                        style={{ marginTop: '20px' }}
                    >
                        {loading ? 'ĐANG XỬ LÝ...' : 'GỬI YÊU CẦU'}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default ForgotPassword;
