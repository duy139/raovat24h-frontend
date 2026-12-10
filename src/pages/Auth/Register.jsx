// src/pages/Register.jsx

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { auth, db } from '../../firebase/config';
import {
  sendEmailVerification,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  linkWithCredential,
  EmailAuthProvider,
  signOut
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { FaShieldAlt, FaCheckCircle, FaEye, FaEyeSlash, FaUser, FaPhone, FaEnvelope, FaLock } from 'react-icons/fa';
import CustomInputField from '../../components/CustomInputField';
import styles from './Auth.module.css';

function Register() {
  // --- THÊM STATE MỚI CHO CÁC TRƯỜNG ---
  const [formData, setFormData] = useState({
    displayName: '',
    phoneNumber: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [hasClickedTerms, setHasClickedTerms] = useState(false);
  const [hasClickedPrivacy, setHasClickedPrivacy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();

  // Biến quản lý xác minh SĐT
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [loadingOtp, setLoadingOtp] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState(null);

  useEffect(() => {
    // Đăng xuất khi bắt đầu để đảm bảo state sạch
    signOut(auth).catch(err => console.log("Clean sign out on mount:", err));

    return () => {
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
          window.recaptchaVerifier = null;
        } catch (e) {
          console.error("Clean recaptcha error:", e);
        }
      }
    };
  }, []);

  const handleTermsCheckboxChange = (e) => {
    if (!hasClickedTerms || !hasClickedPrivacy) {
      alert("Bạn cần phải bấm vào đọc cả 'Điều khoản sử dụng' và 'Chính sách bảo mật' trước khi đồng ý.");
      return;
    }
    setAgreedToTerms(e.target.checked);
  };

  // Hàm handle chung cho tất cả các input
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value;
    // 1. Chỉ giữ lại các ký tự là số
    const numericValue = value.replace(/[^0-9]/g, '');
    // 2. Cắt ngắn nếu dài hơn 10 ký tự
    const truncatedValue = numericValue.slice(0, 10);

    // 3. Cập nhật lại state
    setFormData({ ...formData, phoneNumber: truncatedValue });
  };

  // --- HÀM 1: GỬI MÃ OTP ---
  const handleVerifyPhone = async () => {
    const phone = formData.phoneNumber.trim();
    if (phone.length !== 10) {
      alert("Số điện thoại phải có đúng 10 chữ số.");
      return;
    }

    const internationalPhone = phone.startsWith('0')
      ? `+84${phone.substring(1)}`
      : `+84${phone}`;

    setLoading(true);
    try {
      // Khởi tạo RecaptchaVerifier ẩn
      if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          size: 'invisible',
          callback: () => {
            // reCAPTCHA solved
          }
        });
      }

      const appVerifier = window.recaptchaVerifier;
      const result = await signInWithPhoneNumber(auth, internationalPhone, appVerifier);
      setConfirmationResult(result);
      setShowOtpModal(true);
    } catch (error) {
      console.error("Lỗi gửi OTP:", error);
      alert(`Gửi mã OTP thất bại: ${error.message || error}`);
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
          window.recaptchaVerifier = null;
        } catch (e) { }
      }
    } finally {
      setLoading(false);
    }
  };

  // --- HÀM 2: XÁC NHẬN OTP ---
  const handleConfirmOtp = async () => {
    if (otpCode.length !== 6) {
      alert("Vui lòng nhập đủ 6 số OTP");
      return;
    }

    setLoadingOtp(true);
    try {
      await confirmationResult.confirm(otpCode);
      setIsPhoneVerified(true);
      setShowOtpModal(false);
      setOtpCode('');
      alert("Xác minh số điện thoại thành công!");
    } catch (e) {
      console.error("Lỗi OTP:", e);
      alert("Mã OTP không chính xác, vui lòng thử lại!");
    } finally {
      setLoadingOtp(false);
    }
  };

  const handleCancelOtp = () => {
    setShowOtpModal(false);
    setOtpCode('');
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (!isPhoneVerified) {
      alert("Vui lòng xác minh số điện thoại trước khi đăng ký.");
      return;
    }

    if (formData.phoneNumber.length !== 10) {
      return alert("Số điện thoại phải có đúng 10 chữ số.");
    }

    if (formData.password !== formData.confirmPassword) {
      alert("Mật khẩu và xác nhận mật khẩu không khớp!");
      return;
    }
    if (!agreedToTerms) {
      alert("Bạn phải đồng ý với Điều khoản sử dụng và Chính sách bảo mật.");
      return;
    }

    setLoading(true);
    try {
      // 1. Lấy user hiện tại (chính là user đã đăng nhập bằng Phone Auth ở bước OTP)
      const user = auth.currentUser;
      if (!user) {
        throw new Error("Không tìm thấy thông tin xác minh số điện thoại. Vui lòng xác minh lại.");
      }

      // 2. Liên kết tài khoản phone hiện tại với email/password
      const credential = EmailAuthProvider.credential(formData.email, formData.password);
      await linkWithCredential(user, credential);

      // 3. Gửi email xác thực
      await sendEmailVerification(user);
      console.log("Đã gửi email xác thực cho:", user.email);

      // 4. Tạo document trong Firestore
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, {
        email: formData.email,
        displayName: formData.displayName,
        phoneNumber: formData.phoneNumber,
        role: 'user',
        isProfileSetup: true,
        bio: '',
        avatarUrl: '',
        isBanned: false,
        createdAt: serverTimestamp(),
      });

      // 5. Chuyển hướng thẳng sang trang xác thực email (đồng bộ với Flutter)
      alert('Đăng ký thành công! Một email xác thực đã được gửi đến hộp thư của bạn. Vui lòng xác thực tài khoản.');
      navigate('/verify-email');

    } catch (error) {
      console.error('Đăng ký thất bại:', error);
      let errorMsg = error.message;
      if (error.code === 'auth/email-already-in-use') {
        errorMsg = 'Email này đã được sử dụng bởi một tài khoản khác.';
      } else if (error.code === 'auth/credential-already-in-use') {
        errorMsg = 'Email hoặc số điện thoại này đã được liên kết với một tài khoản khác.';
      }
      alert(`Đăng ký không thành công: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.authContainer}>
        <h1 className={styles.title}>Tạo Tài Khoản</h1>

        <form onSubmit={handleRegister}>
          <CustomInputField
            label="Họ và tên:"
            icon={FaUser}
            type="text"
            name="displayName"
            value={formData.displayName}
            onChange={handleChange}
            placeholder="Tên hiển thị"
            required
          />

          <CustomInputField
            label="Số điện thoại:"
            icon={FaPhone}
            type="text"
            name="phoneNumber"
            value={formData.phoneNumber}
            onChange={handlePhoneChange}
            placeholder="Nhập đúng 10 chữ số"
            required
            maxLength="10"
            disabled={isPhoneVerified}
            addon={
              isPhoneVerified ? (
                <div className={styles.verifiedBadgeAddon}>
                  <FaCheckCircle /> Đã xác minh
                </div>
              ) : (
                <button
                  type="button"
                  className={styles.verifyButtonAddon}
                  onClick={handleVerifyPhone}
                  disabled={loading || formData.phoneNumber.length !== 10}
                >
                  {loading ? 'Đang gửi...' : 'XÁC MINH'}
                </button>
              )
            }
          />

          <CustomInputField
            label="Email:"
            icon={FaEnvelope}
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Email đăng nhập"
            required
          />

          <CustomInputField
            label="Mật khẩu:"
            icon={FaLock}
            type={showPassword ? 'text' : 'password'}
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Ít nhất 6 ký tự"
            required
            minLength="6"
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

          <CustomInputField
            label="Xác nhận mật khẩu:"
            icon={FaLock}
            type={showConfirmPassword ? 'text' : 'password'}
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Nhập lại mật khẩu"
            required
            addon={
              <button
                type="button"
                className={styles.eyeButtonAddon}
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            }
          />

          <div className={styles.terms}>
            <input 
              type="checkbox" 
              id="terms" 
              checked={agreedToTerms} 
              onChange={handleTermsCheckboxChange} 
            />
            <label htmlFor="terms">
              Bằng việc Đăng ký, bạn đã đọc và đồng ý với{" "}
              <a 
                href="/dieu-khoan.html" 
                target="_blank" 
                rel="noopener noreferrer"
                onClick={() => setHasClickedTerms(true)}
              >
                Điều khoản sử dụng
              </a>{" "}
              và{" "}
              <a 
                href="/bao-mat.html" 
                target="_blank" 
                rel="noopener noreferrer"
                onClick={() => setHasClickedPrivacy(true)}
              >
                Chính sách bảo mật
              </a>.
            </label>
          </div>

          <button type="submit" disabled={loading} className={styles.submitButton}>
            {loading ? 'Đang xử lý...' : 'Đăng Ký'}
          </button>
        </form>

        <div className={styles.switchForm}>
          Đã có tài khoản? <Link to="/login">Đăng nhập ngay</Link>
        </div>
      </div>

      {/* Container ẩn cho invisible reCAPTCHA */}
      <div id="recaptcha-container"></div>

      {/* Dialog Xác thực OTP */}
      {showOtpModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalIconContainer}>
              <FaShieldAlt className={styles.modalIcon} />
            </div>
            <h2 className={styles.modalTitle}>Xác minh số điện thoại</h2>
            <p className={styles.modalDescription}>
              Mã OTP gồm 6 chữ số đã được gửi đến số điện thoại của bạn.
            </p>
            <input
              type="text"
              maxLength="6"
              className={styles.otpInput}
              placeholder="000000"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
              autoFocus
            />
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={handleCancelOtp}
                disabled={loadingOtp}
              >
                HỦY
              </button>
              <button
                type="button"
                className={styles.confirmButton}
                onClick={handleConfirmOtp}
                disabled={loadingOtp || otpCode.length !== 6}
              >
                {loadingOtp ? 'XỬ LÝ...' : 'XÁC NHẬN'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Register;