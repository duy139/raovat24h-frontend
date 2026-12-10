// src/pages/UserProfile.jsx

import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate} from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db, auth } from '../firebase/config';
import { doc, updateDoc, deleteField } from 'firebase/firestore';
import axios from 'axios';
import Cropper from 'react-easy-crop';
import imageCompression from 'browser-image-compression';
import { getCroppedImg } from '../utils/cropImage';
import styles from '../components/UserProfile.module.css';
import defaultAvatar from '../assets/raovat24h_logo.png';
import { changeUserPassword } from '../services/userService'; 
import { 
    RecaptchaVerifier, 
    signInWithPhoneNumber, 
    reauthenticateWithPopup, 
    reauthenticateWithCredential, 
    updatePhoneNumber, 
    EmailAuthProvider, 
    GoogleAuthProvider,
    PhoneAuthProvider 
} from "firebase/auth";
import { FaLock, FaRegEnvelope, FaShieldAlt, FaCheckCircle, FaTrashAlt, FaEye, FaEyeSlash } from 'react-icons/fa'; 
import 'spoilerjs/spoiler-span';
import LoginHistoryTab from '../components/LoginHistoryTab';
import NotificationSettingsTab from '../components/NotificationSettingsTab';

// --- COMPONENT CON 1: MODAL CẮT ẢNH ---
const CropModal = ({ imageToCrop, onCancel, onCrop }) => {
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const onCropComplete = useCallback((_, pixels) => setCroppedAreaPixels(pixels), []);

    // Hàm xử lý nút Cắt & Lưu
    const handleCropAndSave = () => {
        if (!croppedAreaPixels) {
            alert('Vui lòng chọn khu vực cắt.');
            return;
        }
        onCrop(croppedAreaPixels);
    };

    return (
        <div className={styles.modalOverlay}>
            <div className={styles.modalContent} style={{ maxWidth: '90%', width: '400px', padding: '10px' }}>
                <h3 style={{ textAlign: 'center', marginBottom: '15px' }}>Cắt ảnh đại diện</h3>
                <div className={styles.cropperContainer} style={{ position: 'relative', width: '100%', height: '300px', background: '#333' }}>
                    <Cropper 
                        image={imageToCrop} 
                        crop={crop} 
                        zoom={zoom} 
                        aspect={1 / 1} 
                        onCropChange={setCrop} 
                        onZoomChange={setZoom} 
                        onCropComplete={onCropComplete} 
                        showGrid={true}
                    />
                </div>
                
                <div style={{ marginTop: '20px', padding: '0 10px' }}>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Zoom: {zoom.toFixed(2)}</label>
                    <input 
                        type="range" 
                        min={1} 
                        max={3} 
                        step={0.1} 
                        value={zoom} 
                        onChange={(e) => setZoom(parseFloat(e.target.value))} 
                        style={{ width: '100%' }}
                    />
                </div>

                <div className={styles.modalActions} style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                    <button onClick={onCancel} className={styles.cancelButton} style={{ padding: '10px 20px', cursor: 'pointer', border: '1px solid #ccc', background: '#f5f5f5' }}>Hủy</button>
                    <button onClick={handleCropAndSave} className={styles.cropButton} style={{ padding: '10px 20px', cursor: 'pointer', border: 'none', background: '#007bff', color: 'white' }}>Cắt & Lưu</button>
                </div>
            </div>
        </div>
    );
};

// --- COMPONENT CON 2: FORM SỬA THÔNG TIN ---
const ProfileInfoForm = () => {
    const { userProfile } = useAuth();
    const [formData, setFormData] = useState({ displayName: '', phoneNumber: '', bio: '' });
    const [imageToCrop, setImageToCrop] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const [imageBlobToUpload, setImageBlobToUpload] = useState(null);
    const fileInputRef = useRef(null);
    const [loading, setLoading] = useState(false);

    // States cho đổi số điện thoại đa bước
    const [phoneChangeStep, setPhoneChangeStep] = useState(null);
    const [passwordInput, setPasswordInput] = useState('');
    const [newPhoneInput, setNewPhoneInput] = useState('');
    const [otpInput, setOtpInput] = useState('');
    const [loadingStep, setLoadingStep] = useState(false);
    const [confirmationResult, setConfirmationResult] = useState(null);
    const [resendCountdown, setResendCountdown] = useState(60);
    const countdownTimerRef = useRef(null);

    const [isPhoneRevealed, setIsPhoneRevealed] = useState(false);
    const [isEmailRevealed, setIsEmailRevealed] = useState(false);

    useEffect(() => {
        if (userProfile) {
            setFormData({
                displayName: userProfile.displayName || '',
                phoneNumber: userProfile.phoneNumber || '',
                bio: userProfile.bio || '',
            });
            setPreviewImage(userProfile.avatarUrl);
        }
    }, [userProfile]);

    useEffect(() => {
        return () => {
            if (window.recaptchaVerifier) {
                try {
                    window.recaptchaVerifier.clear();
                    window.recaptchaVerifier = null;
                } catch (e) {}
            }
            if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        };
    }, []);

    const startCountdown = () => {
        setResendCountdown(60);
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = setInterval(() => {
            setResendCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(countdownTimerRef.current);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const renderEmailWithSpoiler = (email) => {
        if (!email) return '';
        if (isEmailRevealed) return <span>{email}</span>;
        const parts = email.split('@');
        if (parts.length < 2) return <spoiler-span onClick={() => setIsEmailRevealed(true)}>{email}</spoiler-span>;
        const username = parts[0];
        const domain = parts[1];
        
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
        
        return (
            <span onClick={() => setIsEmailRevealed(true)} style={{ cursor: 'pointer' }}>
                {visibleStart}
                {hiddenMiddle && <spoiler-span>{hiddenMiddle}</spoiler-span>}
                {visibleEnd}
                @{domain}
            </span>
        );
    };

    const renderPhoneWithSpoiler = (phone) => {
        if (!phone) return '';
        if (isPhoneRevealed) return <span>{phone}</span>;
        if (phone.length <= 6) {
            return <spoiler-span onClick={() => setIsPhoneRevealed(true)}>{phone}</spoiler-span>;
        }
        return (
            <span onClick={() => setIsPhoneRevealed(true)} style={{ cursor: 'pointer' }}>
                {phone.substring(0, 3)}
                <spoiler-span>{phone.substring(3, 7)}</spoiler-span>
                {phone.substring(7)}
            </span>
        );
    };

    const handleSelectMethod = async (method) => {
        if (method === 'otp') {
            await handleSendOtpOld();
        } else {
            const user = auth.currentUser;
            const isGoogleAccount = user.providerData.some(p => p.providerId === 'google.com');
            if (isGoogleAccount) {
                setLoadingStep(true);
                try {
                    const provider = new GoogleAuthProvider();
                    await reauthenticateWithPopup(user, provider);
                    setPhoneChangeStep('INPUT_NEW_PHONE');
                } catch (err) {
                    console.error("Reauth Google failed:", err);
                    alert("Xác thực Google thất bại!");
                } finally {
                    setLoadingStep(false);
                }
            } else {
                setPhoneChangeStep('REAUTH_PASSWORD');
            }
        }
    };

    const handleSendOtpOld = async () => {
        const phone = formData.phoneNumber.trim();
        if (!phone) {
            alert("Không tìm thấy số điện thoại hiện tại.");
            return;
        }

        const internationalPhone = phone.startsWith('0')
            ? `+84${phone.substring(1)}`
            : `+84${phone}`;

        setLoadingStep(true);
        try {
            if (!window.recaptchaVerifier) {
                window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
                    size: 'invisible'
                });
            }
            const result = await signInWithPhoneNumber(auth, internationalPhone, window.recaptchaVerifier);
            setConfirmationResult(result);
            setOtpInput('');
            setPhoneChangeStep('VERIFY_OLD_OTP');
            startCountdown();
        } catch (error) {
            console.error("Gửi OTP số cũ thất bại:", error);
            alert(`Lỗi gửi SMS OTP: ${error.message || error}`);
            if (window.recaptchaVerifier) {
                try {
                    window.recaptchaVerifier.clear();
                    window.recaptchaVerifier = null;
                } catch (e) {}
            }
        } finally {
            setLoadingStep(false);
        }
    };

    const handleVerifyOldOtp = async () => {
        if (otpInput.length !== 6) {
            alert("Vui lòng nhập đủ 6 số OTP.");
            return;
        }
        setLoadingStep(true);
        try {
            await confirmationResult.confirm(otpInput);
            setOtpInput('');
            setNewPhoneInput('');
            setPhoneChangeStep('INPUT_NEW_PHONE');
        } catch (error) {
            console.error("Xác minh OTP số cũ thất bại:", error);
            alert("Mã OTP không chính xác, vui lòng thử lại.");
        } finally {
            setLoadingStep(false);
        }
    };

    const handleReauthPassword = async () => {
        if (!passwordInput) {
            alert("Vui lòng nhập mật khẩu.");
            return;
        }
        setLoadingStep(true);
        try {
            const user = auth.currentUser;
            const credential = EmailAuthProvider.credential(user.email, passwordInput);
            await reauthenticateWithCredential(user, credential);
            setPasswordInput('');
            setNewPhoneInput('');
            setPhoneChangeStep('INPUT_NEW_PHONE');
        } catch (error) {
            console.error("Xác minh mật khẩu thất bại:", error);
            alert("Mật khẩu không chính xác, vui lòng thử lại.");
        } finally {
            setLoadingStep(false);
        }
    };

    const handleSendOtpNew = async () => {
        const phone = newPhoneInput.trim();
        if (phone.length !== 10) {
            alert("Số điện thoại mới phải có đúng 10 chữ số.");
            return;
        }

        const internationalPhone = phone.startsWith('0')
            ? `+84${phone.substring(1)}`
            : `+84${phone}`;

        setLoadingStep(true);
        try {
            if (!window.recaptchaVerifier) {
                window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
                    size: 'invisible'
                });
            }
            const result = await signInWithPhoneNumber(auth, internationalPhone, window.recaptchaVerifier);
            setConfirmationResult(result);
            setOtpInput('');
            setPhoneChangeStep('VERIFY_NEW_OTP');
            startCountdown();
        } catch (error) {
            console.error("Gửi OTP số mới thất bại:", error);
            alert(`Lỗi gửi SMS OTP: ${error.message || error}`);
            if (window.recaptchaVerifier) {
                try {
                    window.recaptchaVerifier.clear();
                    window.recaptchaVerifier = null;
                } catch (e) {}
            }
        } finally {
            setLoadingStep(false);
        }
    };

    const handleVerifyNewOtp = async () => {
        if (otpInput.length !== 6) {
            alert("Vui lòng nhập đủ 6 số OTP.");
            return;
        }
        setLoadingStep(true);
        try {
            const credential = PhoneAuthProvider.credential(confirmationResult.verificationId, otpInput);
            await updatePhoneNumber(auth.currentUser, credential);
            
            await updateDoc(doc(db, "users", userProfile.uid), {
                phoneNumber: newPhoneInput
            });

            setFormData(prev => ({ ...prev, phoneNumber: newPhoneInput }));
            setIsPhoneRevealed(false);
            setPhoneChangeStep(null);
            setOtpInput('');
            setNewPhoneInput('');
            alert("Cập nhật số điện thoại mới thành công!");
        } catch (error) {
            console.error("Xác minh OTP số mới thất bại:", error);
            alert("Mã OTP không chính xác hoặc số điện thoại mới đã được sử dụng ở tài khoản khác.");
        } finally {
            setLoadingStep(false);
        }
    };

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const readFile = (file) => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.addEventListener("load", () => resolve(reader.result), false);
            reader.readAsDataURL(file);
        });
    }

    const handleFileChange = async (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            const imageDataUrl = await readFile(file);
            setImageToCrop(imageDataUrl);
            e.target.value = null;
        }
    };

    const handleCrop = async (croppedAreaPixels) => {
        if (!croppedAreaPixels) return;
        try {
            const blob = await getCroppedImg(imageToCrop, croppedAreaPixels);
            setImageBlobToUpload(blob);
            setPreviewImage(URL.createObjectURL(blob));
            setImageToCrop(null); // Đóng modal cắt ảnh
        } catch (e) { console.error(e); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const updates = { ...formData };
            if (imageBlobToUpload) {
                const options = { maxSizeMB: 0.5, maxWidthOrHeight: 512, useWebWorker: true };
                const compressedFile = await imageCompression(imageBlobToUpload, options);
                const uploadFormData = new FormData();
                uploadFormData.append('file', compressedFile);
                uploadFormData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
                const response = await axios.post(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`, uploadFormData);
                updates.avatarUrl = response.data.secure_url;
            }
            await updateDoc(doc(db, "users", userProfile.uid), updates);
            alert("Cập nhật hồ sơ thành công!");
        } catch (error) {
            console.error("Lỗi cập nhật hồ sơ:", error);
            alert(`Lỗi: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            {imageToCrop && <CropModal imageToCrop={imageToCrop} onCancel={() => setImageToCrop(null)} onCrop={handleCrop} />}
            <h2 className={styles.contentTitle}>Hồ sơ cá nhân</h2>
            <form onSubmit={handleSubmit} className={styles.profileFormLayout}>
                {/* Cột trái: Ảnh đại diện */}
                <div className={styles.avatarColumn}>
                    <label className={styles.label}>Ảnh đại diện</label>
                    <div className={styles.avatarWrapper}>
                        <img src={previewImage || defaultAvatar} alt="Avatar" className={styles.avatarPreview} />
                        <button type="button" onClick={() => fileInputRef.current.click()} className={styles.changeAvatarButton}>
                            Thay đổi ảnh
                        </button>
                        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
                    </div>
                </div>

                {/* Cột phải: Các trường nhập */}
                <div className={styles.fieldsColumn}>
                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Họ và tên *</label>
                        <input className={styles.input} type="text" name="displayName" value={formData.displayName} onChange={handleChange} required />
                    </div>
                    
                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Số điện thoại *</label>
                        <div className={styles.readOnlyTextWrapper}>
                            <span className={styles.readOnlyText}>
                                {renderPhoneWithSpoiler(formData.phoneNumber)}
                            </span>
                            <button 
                                type="button" 
                                onClick={() => setPhoneChangeStep('SELECT_METHOD')} 
                                className={styles.editPhoneButton}
                            >
                                Đổi số
                            </button>
                        </div>
                    </div>

                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Email (Không thể thay đổi)</label>
                        <div className={styles.readOnlyTextWrapper}>
                            <span className={styles.readOnlyText}>
                                {renderEmailWithSpoiler(userProfile.email)}
                            </span>
                        </div>
                    </div>

                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Địa chỉ</label>
                        <input className={styles.input} type="text" value={userProfile.lastUsedAddress?.province || 'Chưa cung cấp'} disabled />
                    </div>

                    <div className={styles.inputGroup}>
                        <label className={styles.label}>Giới thiệu (Tối đa 300 ký tự)</label>
                        <textarea className={`${styles.input} ${styles.textarea}`} name="bio" value={formData.bio} onChange={handleChange} placeholder="Viết vài dòng giới thiệu về gian hàng của bạn..." maxLength="300" />
                    </div>

                    <button type="submit" disabled={loading} className={styles.submitButton}>
                        {loading ? "Đang lưu..." : "Lưu Thay Đổi"}
                    </button>
                </div>
            </form>

            {/* Invisible recaptcha container */}
            <div id="recaptcha-container"></div>

            {/* Modal: Chọn phương thức xác thực */}
            {phoneChangeStep === 'SELECT_METHOD' && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <h3 className={styles.modalTitle}>Thay đổi số điện thoại</h3>
                        <p className={styles.modalDescription}>
                            Để bảo mật, vui lòng chọn phương thức xác minh chính chủ:
                        </p>
                        <div className={styles.methodList}>
                            <div className={styles.methodItem} onClick={() => handleSelectMethod('otp')}>
                                <FaRegEnvelope className={styles.methodIcon} />
                                <div className={styles.methodInfo}>
                                    <h4>Xác thực qua OTP số cũ</h4>
                                    <p>Gửi SMS OTP về số {renderPhoneWithSpoiler(formData.phoneNumber)}</p>
                                </div>
                            </div>
                            <div className={styles.methodItem} onClick={() => handleSelectMethod('password')}>
                                <FaLock className={styles.methodIcon} />
                                <div className={styles.methodInfo}>
                                    <h4>Xác thực qua Mật khẩu/Google</h4>
                                    <p>Xác thực phiên đăng nhập hiện tại</p>
                                </div>
                            </div>
                        </div>
                        <div className={styles.modalActions}>
                            <button type="button" onClick={() => setPhoneChangeStep(null)} className={styles.cancelBtn}>Hủy</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Nhập mật khẩu để reauthenticate */}
            {phoneChangeStep === 'REAUTH_PASSWORD' && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <h3 className={styles.modalTitle}>Xác nhận mật khẩu</h3>
                        <p className={styles.modalDescription}>
                            Vui lòng nhập mật khẩu hiện tại của bạn để tiếp tục:
                        </p>
                        <input
                            type="password"
                            className={styles.input}
                            placeholder="Mật khẩu của bạn"
                            value={passwordInput}
                            onChange={(e) => setPasswordInput(e.target.value)}
                            disabled={loadingStep}
                            autoFocus
                        />
                        <div className={styles.modalActions}>
                            <button type="button" onClick={() => setPhoneChangeStep('SELECT_METHOD')} className={styles.cancelBtn} disabled={loadingStep}>
                                Quay lại
                            </button>
                            <button type="button" onClick={handleReauthPassword} className={styles.confirmBtn} disabled={loadingStep}>
                                {loadingStep ? 'ĐANG XỬ LÝ...' : 'XÁC NHẬN'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Xác minh OTP (Số điện thoại cũ) */}
            {phoneChangeStep === 'VERIFY_OLD_OTP' && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <div className={styles.modalIconContainer}>
                            <FaShieldAlt className={styles.modalIcon} style={{ fontSize: '32px' }} />
                        </div>
                        <h3 className={styles.modalTitle}>Xác minh số cũ</h3>
                        <p className={styles.modalDescription}>
                            Mã OTP gồm 6 chữ số đã được gửi đến số điện thoại {renderPhoneWithSpoiler(formData.phoneNumber)} của bạn.
                        </p>
                        <input
                            type="text"
                            maxLength="6"
                            className={styles.input}
                            style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '6px', fontWeight: 'bold' }}
                            placeholder="000000"
                            value={otpInput}
                            onChange={(e) => setOtpInput(e.target.value.replace(/[^0-9]/g, ''))}
                            disabled={loadingStep}
                            autoFocus
                        />
                        <div style={{ marginTop: '10px', textAlign: 'center' }}>
                            {resendCountdown > 0 ? (
                                <p style={{ color: '#888', fontSize: '0.85rem' }}>Gửi lại sau ({resendCountdown}s)</p>
                            ) : (
                                <button type="button" onClick={handleSendOtpOld} className={styles.resendLink} style={{ margin: 0 }}>
                                    Gửi lại mã OTP
                                </button>
                            )}
                        </div>
                        <div className={styles.modalActions}>
                            <button type="button" onClick={() => setPhoneChangeStep('SELECT_METHOD')} className={styles.cancelBtn} disabled={loadingStep}>
                                Hủy
                            </button>
                            <button type="button" onClick={handleVerifyOldOtp} className={styles.confirmBtn} disabled={loadingStep || otpInput.length !== 6}>
                                {loadingStep ? 'XỬ LÝ...' : 'XÁC NHẬN'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Nhập số điện thoại mới */}
            {phoneChangeStep === 'INPUT_NEW_PHONE' && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <h3 className={styles.modalTitle}>Nhập số điện thoại mới</h3>
                        <p className={styles.modalDescription}>
                            Vui lòng nhập số điện thoại mới để nhận mã kích hoạt (gồm 10 chữ số):
                        </p>
                        <input
                            type="tel"
                            maxLength="10"
                            className={styles.input}
                            placeholder="VD: 0901234567"
                            value={newPhoneInput}
                            onChange={(e) => setNewPhoneInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                            disabled={loadingStep}
                            autoFocus
                        />
                        <div className={styles.modalActions}>
                            <button type="button" onClick={() => setPhoneChangeStep('SELECT_METHOD')} className={styles.cancelBtn} disabled={loadingStep}>
                                Hủy
                            </button>
                            <button type="button" onClick={handleSendOtpNew} className={styles.confirmBtn} disabled={loadingStep || newPhoneInput.length !== 10}>
                                {loadingStep ? 'ĐANG GỬI...' : 'TIẾP TỤC'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Xác minh OTP (Số điện thoại mới) */}
            {phoneChangeStep === 'VERIFY_NEW_OTP' && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <div className={styles.modalIconContainer}>
                            <FaShieldAlt className={styles.modalIcon} style={{ fontSize: '32px' }} />
                        </div>
                        <h3 className={styles.modalTitle}>Xác minh số mới</h3>
                        <p className={styles.modalDescription}>
                            Mã OTP gồm 6 chữ số đã được gửi đến số điện thoại mới {renderPhoneWithSpoiler(newPhoneInput)} của bạn.
                        </p>
                        <input
                            type="text"
                            maxLength="6"
                            className={styles.input}
                            style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '6px', fontWeight: 'bold' }}
                            placeholder="000000"
                            value={otpInput}
                            onChange={(e) => setOtpInput(e.target.value.replace(/[^0-9]/g, ''))}
                            disabled={loadingStep}
                            autoFocus
                        />
                        <div style={{ marginTop: '10px', textAlign: 'center' }}>
                            {resendCountdown > 0 ? (
                                <p style={{ color: '#888', fontSize: '0.85rem' }}>Gửi lại sau ({resendCountdown}s)</p>
                            ) : (
                                <button type="button" onClick={handleSendOtpNew} className={styles.resendLink} style={{ margin: 0 }}>
                                    Gửi lại mã OTP
                                </button>
                            )}
                        </div>
                        <div className={styles.modalActions}>
                            <button type="button" onClick={() => setPhoneChangeStep('INPUT_NEW_PHONE')} className={styles.cancelBtn} disabled={loadingStep}>
                                Hủy
                            </button>
                            <button type="button" onClick={handleVerifyNewOtp} className={styles.confirmBtn} disabled={loadingStep || otpInput.length !== 6}>
                                {loadingStep ? 'XỬ LÝ...' : 'XÁC NHẬN'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

// --- COMPONENT CON 3: FORM ĐỔI MẬT KHẨU ---
const ChangePasswordForm = () => {
    const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const navigate = useNavigate();
    
    // Lấy "máy quét" và hồ sơ từ context
    const { hasPasswordProvider, userProfile } = useAuth();

    const [isDeletingLoading, setIsDeletingLoading] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);

    const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });

    const togglePasswordVisibility = (field) => {
        setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
    };

    const handleChange = (e) => {
        setError(''); setSuccess('');
        setPasswords({ ...passwords, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(''); setSuccess('');
        if (passwords.new !== passwords.confirm) return setError("Mật khẩu mới không khớp.");
        if (passwords.new.length < 6) return setError("Mật khẩu mới phải có ít nhất 6 ký tự.");
        
        setLoading(true);
        try {
            await changeUserPassword(passwords.current, passwords.new);
            setSuccess("Đổi mật khẩu thành công! Bạn sẽ được đăng xuất sau 3 giây để đăng nhập lại.");
            setPasswords({ current: '', new: '', confirm: '' });

            // --- LOGIC "TỰ HỦY" NẰM Ở ĐÂY ---
            setTimeout(async () => {
                await auth.signOut();
                navigate('/login');
            }, 3000); // Chờ 3 giây

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRequestDelete = async () => {
        setIsDeletingLoading(true);
        try {
            const user = auth.currentUser;
            if (!user) return;
            const deleteAtDate = new Date();
            deleteAtDate.setDate(deleteAtDate.getDate() + 7);

            await updateDoc(doc(db, "users", user.uid), {
                isDeleting: true,
                deleteAt: deleteAtDate
            });

            setShowDeleteConfirm(false);
            alert("Yêu cầu xóa tài khoản đã được ghi nhận. Tài khoản của bạn sẽ bị xóa vĩnh viễn sau 7 ngày.");
        } catch (error) {
            console.error("Lỗi khi yêu cầu xóa tài khoản:", error);
            alert(`Lỗi: ${error.message}`);
        } finally {
            setIsDeletingLoading(false);
        }
    };

    const handleRestoreAccount = async () => {
        setIsDeletingLoading(true);
        try {
            const user = auth.currentUser;
            if (!user) return;

            await updateDoc(doc(db, "users", user.uid), {
                isDeleting: deleteField(),
                deleteAt: deleteField()
            });

            setShowRestoreConfirm(false);
            alert("Khôi phục tài khoản thành công! Tài khoản của bạn đã trở lại hoạt động bình thường.");
        } catch (error) {
            console.error("Lỗi khi khôi phục tài khoản:", error);
            alert(`Lỗi: ${error.message}`);
        } finally {
            setIsDeletingLoading(false);
        }
    };

    const formatDeleteDate = (deleteAtField) => {
        if (!deleteAtField) return "";
        let date;
        if (deleteAtField.toDate) {
            date = deleteAtField.toDate();
        } else {
            date = new Date(deleteAtField);
        }
        return date.toLocaleString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    return (
        <div>
            {hasPasswordProvider !== false ? (
                <>
                    <h2 className={styles.contentTitle}>Thay đổi mật khẩu</h2>
                    <form onSubmit={handleSubmit}>
                        <div className={styles.inputGroup}>
                            <label className={styles.label}>Mật khẩu hiện tại *</label>
                            <div className={styles.passwordFieldWrapper}>
                                <input 
                                    className={`${styles.input} ${styles.passwordInput}`} 
                                    type={showPasswords.current ? "text" : "password"} 
                                    name="current" 
                                    value={passwords.current} 
                                    onChange={handleChange} 
                                    required 
                                />
                                <button 
                                    type="button" 
                                    className={styles.eyeButton} 
                                    onClick={() => togglePasswordVisibility('current')}
                                    tabIndex="-1"
                                >
                                    {showPasswords.current ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.label}>Mật khẩu mới *</label>
                            <div className={styles.passwordFieldWrapper}>
                                <input 
                                    className={`${styles.input} ${styles.passwordInput}`} 
                                    type={showPasswords.new ? "text" : "password"} 
                                    name="new" 
                                    value={passwords.new} 
                                    onChange={handleChange} 
                                    required 
                                />
                                <button 
                                    type="button" 
                                    className={styles.eyeButton} 
                                    onClick={() => togglePasswordVisibility('new')}
                                    tabIndex="-1"
                                >
                                    {showPasswords.new ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.label}>Xác nhận mật khẩu mới *</label>
                            <div className={styles.passwordFieldWrapper}>
                                <input 
                                    className={`${styles.input} ${styles.passwordInput}`} 
                                    type={showPasswords.confirm ? "text" : "password"} 
                                    name="confirm" 
                                    value={passwords.confirm} 
                                    onChange={handleChange} 
                                    required 
                                />
                                <button 
                                    type="button" 
                                    className={styles.eyeButton} 
                                    onClick={() => togglePasswordVisibility('confirm')}
                                    tabIndex="-1"
                                >
                                    {showPasswords.confirm ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                        </div>
                        
                        {error && <p style={{ color: 'red', marginTop: '1rem' }}>{error}</p>}
                        {success && <p style={{ color: 'green', marginTop: '1rem' }}>{success}</p>}

                        <button type="submit" disabled={loading} className={styles.submitButton}>{loading ? "Đang xử lý..." : "Đổi Mật Khẩu"}</button>
                    </form>
                </>
            ) : (
                <>
                    <h2 className={styles.contentTitle}>Thay đổi mật khẩu</h2>
                    <p>Tài khoản của bạn được tạo thông qua dịch vụ của bên thứ ba (Google). Để thay đổi mật khẩu, vui lòng thực hiện tại trang quản lý tài khoản Google của bạn.</p>
                </>
            )}

            {/* PHẦN XÓA / KHÔI PHỤC TÀI KHOẢN (ĐỒNG BỘ FLUTTER) */}
            {userProfile?.isDeleting ? (
                <div className={styles.destructiveSection}>
                    <div className={styles.restoreBox}>
                        <h3 className={styles.restoreBoxTitle}>Tài khoản đang trong trạng thái chờ xóa</h3>
                        <p className={styles.restoreBoxDesc}>
                            Yêu cầu xóa tài khoản của bạn đang được xử lý. 
                            <br />
                            Thời gian xóa vĩnh viễn dự kiến: <strong>{formatDeleteDate(userProfile.deleteAt)}</strong>
                            <br /><br />
                            Để tiếp tục sử dụng dịch vụ và hủy bỏ yêu cầu xóa tài khoản này, vui lòng nhấn nút "Khôi phục tài khoản" bên dưới.
                        </p>
                        <button 
                            type="button" 
                            onClick={() => setShowRestoreConfirm(true)} 
                            className={styles.restoreButton}
                        >
                            Khôi phục tài khoản
                        </button>
                    </div>
                </div>
            ) : (
                <div className={styles.destructiveSection}>
                    <div className={styles.dangerBox}>
                        <h3 className={styles.dangerBoxTitle}>Yêu cầu xóa tài khoản</h3>
                        <p className={styles.dangerBoxDesc}>
                            Khi bạn yêu cầu xóa tài khoản, toàn bộ dữ liệu cá nhân, tin đăng và lịch sử giao dịch của bạn sẽ bị ẩn ngay lập tức. Sau thời gian chờ 7 ngày, tài khoản sẽ bị xóa vĩnh viễn và không thể khôi phục lại.
                        </p>
                        <button 
                            type="button" 
                            onClick={() => setShowDeleteConfirm(true)} 
                            className={styles.dangerButton}
                        >
                            Yêu cầu xóa tài khoản
                        </button>
                    </div>
                </div>
            )}

            {/* Modal: Xác nhận yêu cầu xóa tài khoản */}
            {showDeleteConfirm && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <h3 className={styles.modalTitle} style={{ color: '#dc3545' }}>
                            <FaTrashAlt style={{ marginRight: '8px' }} />
                            Xác nhận yêu cầu xóa
                        </h3>
                        <p className={styles.modalDescription}>
                            Bạn có chắc chắn muốn xóa tài khoản này không? 
                            <br /><br />
                            <strong>Lưu ý quan trọng:</strong>
                            <br />
                            - Tài khoản sẽ chuyển sang trạng thái <strong>Chờ xóa</strong> trong vòng 7 ngày.
                            <br />
                            - Trong thời gian này, bạn vẫn có thể đăng nhập để <strong>Khôi phục tài khoản</strong>.
                            <br />
                            - Sau 7 ngày, tài khoản cùng toàn bộ dữ liệu liên quan sẽ bị xóa vĩnh viễn.
                        </p>
                        <div className={styles.modalActions}>
                            <button 
                                type="button" 
                                onClick={() => setShowDeleteConfirm(false)} 
                                className={styles.cancelBtn}
                                disabled={isDeletingLoading}
                            >
                                Hủy
                            </button>
                            <button 
                                type="button" 
                                onClick={handleRequestDelete} 
                                className={styles.confirmBtn}
                                style={{ backgroundColor: '#dc3545' }}
                                disabled={isDeletingLoading}
                            >
                                {isDeletingLoading ? 'ĐANG THỰC HIỆN...' : 'XÁC NHẬN XÓA'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal: Xác nhận khôi phục tài khoản */}
            {showRestoreConfirm && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <h3 className={styles.modalTitle} style={{ color: '#198754' }}>
                            <FaCheckCircle style={{ marginRight: '8px' }} />
                            Xác nhận khôi phục
                        </h3>
                        <p className={styles.modalDescription}>
                            Bạn muốn hủy yêu cầu xóa tài khoản và khôi phục trạng thái hoạt động bình thường cho tài khoản này chứ?
                        </p>
                        <div className={styles.modalActions}>
                            <button 
                                type="button" 
                                onClick={() => setShowRestoreConfirm(false)} 
                                className={styles.cancelBtn}
                                disabled={isDeletingLoading}
                            >
                                Quay lại
                            </button>
                            <button 
                                type="button" 
                                onClick={handleRestoreAccount} 
                                className={styles.confirmBtn}
                                style={{ backgroundColor: '#198754' }}
                                disabled={isDeletingLoading}
                            >
                                {isDeletingLoading ? 'ĐANG KHÔI PHỤC...' : 'XÁC NHẬN KHÔI PHỤC'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

function UserProfile() {
    const location = useLocation();
    const { userProfile, loading: authLoading } = useAuth();
    
    // Dùng URL hash (#) để xác định tab
    const activeTab = location.hash.replace('#', '') || 'info';

    if (authLoading || !userProfile) return <div style={{textAlign: 'center', padding: '50px'}}>Đang tải...</div>;

    return (
        <div className={styles.pageContainer}>
            <p className={styles.breadcrumb}>
                <Link to="/">Rao Vặt 24H</Link> <span>›</span> Cài đặt tài khoản
            </p>
            <h1 className={styles.pageTitle}>Cài đặt tài khoản</h1>
            
            <div className={styles.mainLayout}>
                <aside className={styles.sidebarNav}>
                    <Link to="#info" className={activeTab === 'info' ? styles.active : ''}>Thông tin cá nhân</Link>
                    <Link to="#security" className={activeTab === 'security' ? styles.active : ''}>Cài đặt tài khoản</Link>
                    <Link to="#notifications" className={activeTab === 'notifications' ? styles.active : ''}>Quản lý thông báo</Link>
                    <Link to="#social">Liên kết mạng xã hội</Link>
                    <Link to="#history" className={activeTab === 'history' ? styles.active : ''}>Quản lý lịch sử đăng nhập</Link>
                </aside>

                <main className={styles.contentArea}>
                    {activeTab === 'info' && <ProfileInfoForm />}
                    {activeTab === 'security' && <ChangePasswordForm />}
                    {activeTab === 'history' && <LoginHistoryTab />}
                    {activeTab === 'notifications' && <NotificationSettingsTab />}
                </main>
            </div>
        </div>
    );
}


export default UserProfile;