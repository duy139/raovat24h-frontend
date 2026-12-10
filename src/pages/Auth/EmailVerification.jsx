import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../../firebase/config';
import { sendEmailVerification, signOut } from 'firebase/auth';
import { FaRegEnvelope, FaCheckCircle } from 'react-icons/fa';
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

function EmailVerification() {
    const navigate = useNavigate();
    const [currentUser, setCurrentUser] = useState(null);
    const [isEmailVerified, setIsEmailVerified] = useState(false);
    const [canResendEmail, setCanResendEmail] = useState(false);
    const [resendCountdown, setResendCountdown] = useState(60);
    const [spoilerRevealed, setSpoilerRevealed] = useState(false);
    const [loadingResend, setLoadingResend] = useState(false);

    const checkIntervalRef = useRef(null);
    const resendTimerRef = useRef(null);

    // 1. Quản lý trạng thái phiên đăng nhập
    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (user) {
                setCurrentUser(user);
                setIsEmailVerified(user.emailVerified);
            } else {
                // Nếu không có user nào đăng nhập thì đẩy về trang login
                navigate('/login');
            }
        });

        return () => unsubscribe();
    }, [navigate]);

    // 2. Tự động kiểm tra xác thực email (mỗi 3 giây)
    useEffect(() => {
        if (!currentUser || isEmailVerified) return;

        checkIntervalRef.current = setInterval(async () => {
            try {
                await auth.currentUser.reload();
                const verified = auth.currentUser.emailVerified;
                
                if (verified) {
                    setIsEmailVerified(true);
                    clearInterval(checkIntervalRef.current);
                    
                    // Chờ 5 giây trước khi tự động đăng xuất và đẩy về login
                    setTimeout(async () => {
                        await signOut(auth);
                        navigate('/login');
                    }, 5000);
                }
            } catch (e) {
                console.error("Lỗi tải thông tin user:", e);
            }
        }, 3000);

        return () => {
            if (checkIntervalRef.current) clearInterval(checkIntervalRef.current);
        };
    }, [currentUser, isEmailVerified, navigate]);

    // 3. Đếm ngược gửi lại Email
    const startResendTimer = () => {
        setCanResendEmail(false);
        setResendCountdown(60);
        
        if (resendTimerRef.current) clearInterval(resendTimerRef.current);
        
        resendTimerRef.current = setInterval(() => {
            setResendCountdown((prev) => {
                if (prev <= 1) {
                    setCanResendEmail(true);
                    clearInterval(resendTimerRef.current);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    useEffect(() => {
        startResendTimer();
        return () => {
            if (resendTimerRef.current) clearInterval(resendTimerRef.current);
        };
    }, []);

    const handleSendVerificationEmail = async () => {
        if (!auth.currentUser) return;
        setLoadingResend(true);
        try {
            await sendEmailVerification(auth.currentUser);
            alert("Đã gửi lại email xác thực. Vui lòng kiểm tra hộp thư (kể cả mục Spam).");
            startResendTimer();
        } catch (error) {
            console.error("Lỗi gửi mail:", error);
            alert("Không thể gửi email ngay lúc này. Vui lòng thử lại sau ít phút.");
        } finally {
            setLoadingResend(false);
        }
    };

    const handleManualLogout = async () => {
        await signOut(auth);
        navigate('/login');
    };

    const rawEmail = currentUser?.email || "Email của bạn";
    const { visibleStart, hiddenMiddle, visibleEnd, domain } = splitEmailForSpoiler(rawEmail);

    return (
        <div className={styles.authPage}>
            <div className={styles.authContainer} style={{ textAlign: 'center' }}>
                {/* ICON VỚI HIỆU ỨNG THAY ĐỔI THEO TRẠNG THÁI */}
                <div className={styles.verificationIconContainer}>
                    <div className={styles.verificationIcon}>
                        {isEmailVerified ? (
                            <FaCheckCircle size={80} style={{ color: '#28a745', animation: 'scaleUp 0.3s ease' }} />
                        ) : (
                            <FaRegEnvelope size={80} />
                        )}
                    </div>
                </div>

                <h1 className={styles.title}>
                    {isEmailVerified ? "Xác thực thành công!" : "Kiểm tra hộp thư"}
                </h1>

                <p className={styles.descriptionText}>
                    {!isEmailVerified ? (
                        <>
                            Chúng tôi đã gửi một liên kết xác thực đến địa chỉ: <br />
                            <strong style={{ fontWeight: 'bold' }}>
                                {visibleStart}
                                <span 
                                    className={`${styles.spoilerText} ${spoilerRevealed ? styles.revealed : ''}`}
                                    onClick={() => setSpoilerRevealed(true)}
                                    title="Nhấp chuột để xem email"
                                >
                                    {hiddenMiddle}
                                </span>
                                {visibleEnd}
                                {domain}
                            </strong>
                        </>
                    ) : (
                        "Tài khoản của bạn đã được xác thực hoàn tất."
                    )}
                </p>

                {/* Spinner chờ đợi hoặc thông báo tự động chuyển hướng */}
                {!isEmailVerified ? (
                    <div style={{ marginTop: '20px' }}>
                        <div className={styles.spinner}></div>
                        <p style={{ color: '#666', fontStyle: 'italic', fontSize: '0.9rem' }}>
                            Đang chờ bạn nhấn vào liên kết xác thực...
                        </p>
                        
                        <button
                            onClick={handleSendVerificationEmail}
                            disabled={!canResendEmail || loadingResend}
                            className={styles.resendLink}
                        >
                            {canResendEmail ? "Gửi lại email xác thực" : `Gửi lại sau (${resendCountdown}s)`}
                        </button>
                    </div>
                ) : (
                    <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#f9f9f9', borderRadius: '10px' }}>
                        <p style={{ color: '#555', fontSize: '0.9rem', margin: 0, lineHeight: '1.5' }}>
                            Hệ thống sẽ tự động đăng xuất và quay lại trang đăng nhập sau <strong>5 giây</strong> để cập nhật dữ liệu.
                        </p>
                    </div>
                )}

                <div style={{ marginTop: '30px' }}>
                    <button 
                        onClick={handleManualLogout} 
                        className={styles.backToLogin}
                    >
                        Quay lại Đăng nhập ngay
                    </button>
                </div>
            </div>
        </div>
    );
}

export default EmailVerification;
