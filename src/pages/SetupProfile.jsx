// src/pages/SetupProfile.jsx

import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext'; // Dùng để lấy UID
import Cropper from 'react-easy-crop';
import imageCompression from 'browser-image-compression';
import { db } from '../firebase/config';
import { doc, updateDoc } from 'firebase/firestore';
import axios from 'axios';
import { getCroppedImg } from '../utils/cropImage';
import defaultAvatar from '../assets/raovat24h_logo.png';

function SetupProfile() {
  const navigate = useNavigate();
  const { currentUser } = useAuth(); // Chỉ cần currentUser để lấy uid
  const [formData, setFormData] = useState({ displayName: '', phoneNumber: '', bio: '' });
  
  // --- STATE MỚI CHO MODAL CẮT ẢNH ---
  const [imageToCrop, setImageToCrop] = useState(null);
  const [croppedImage, setCroppedImage] = useState(null);
  const [croppedImageBlob, setCroppedImageBlob] = useState(null);
  
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [loading, setLoading] = useState(false);

  // --- HÀM XỬ LÝ SĐT NÂNG CAO ---
  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
    setFormData({ ...formData, phoneNumber: value });
  };
  
  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const onCropComplete = useCallback((_, pixels) => setCroppedAreaPixels(pixels), []);

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const imageDataUrl = await readFile(file);
      setImageToCrop(imageDataUrl);
    }
    e.target.value = null; // Reset input để có thể chọn lại cùng 1 file
  };

  const handleCrop = async () => {
    if (!croppedAreaPixels) return;
    try {
        const blob = await getCroppedImg(imageToCrop, croppedAreaPixels);
        setCroppedImageBlob(blob);
        setCroppedImage(URL.createObjectURL(blob));
        setImageToCrop(null);
    } catch (e) {
        console.error(e);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!croppedImageBlob) return alert("Bạn phải chọn và cắt ảnh đại diện.");
    if (formData.phoneNumber.length !== 10) return alert("Số điện thoại phải có đúng 10 chữ số.");
    setLoading(true);

    try {
      // Vì đây là setup lần đầu, ta luôn upload ảnh
      const options = { maxSizeMB: 0.5, maxWidthOrHeight: 512, useWebWorker: true };
      const compressedFile = await imageCompression(croppedImageBlob, options);
      
      const uploadFormData = new FormData();
      uploadFormData.append('file', compressedFile);
      uploadFormData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
      const response = await axios.post(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`, uploadFormData);
      
      const avatarUrl = response.data.secure_url;
      
      // Cập nhật document user đã được tạo sẵn khi đăng ký
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, {
        ...formData,
        avatarUrl: avatarUrl,
        isProfileSetup: true, // Lật cờ hoàn tất
      });

      alert('Hoàn tất hồ sơ thành công!');
      navigate('/');
      
    } catch (error) {
      console.error("Lỗi cập nhật hồ sơ:", error);
      alert(`Lỗi: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* --- MODAL CẮT ẢNH --- */}
      {imageToCrop && (
        <div style={styles.modalOverlay}>
            <div style={styles.modalContent}>
                <div style={styles.cropperContainerStyle}>
                    <Cropper image={imageToCrop} crop={crop} zoom={zoom} aspect={1 / 1} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={onCropComplete} />
                </div>
                <div style={styles.modalActions}>
                    <button onClick={() => setImageToCrop(null)} style={styles.cancelButton}>Hủy</button>
                    <button onClick={handleCrop} style={styles.cropButton}>Cắt</button>
                </div>
            </div>
        </div>
      )}

      {/* --- FORM CHÍNH --- */}
      <div style={styles.containerStyle}>
        <h1 style={{ textAlign: 'center' }}>Hoàn Tất Hồ Sơ</h1>
        <p style={{ textAlign: 'center', color: '#666', marginBottom: '2rem' }}>Bạn cần điền các thông tin sau để tiếp tục.</p>
        <form onSubmit={handleSubmit}>
          <div style={styles.inputGroupStyle}>
            <label style={styles.labelStyle}>Ảnh đại diện (Bắt buộc):</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <img src={croppedImage || defaultAvatar} alt="Avatar" style={styles.avatarPreview} />
              <input type="file" accept="image/*" onChange={handleFileChange} />
            </div>
          </div>
          
          <div style={styles.inputGroupStyle}>
            <label style={styles.labelStyle}>Tên hiển thị:</label>
            <input style={styles.inputStyle} type="text" name="displayName" value={formData.displayName} onChange={handleChange} placeholder="Tên mà mọi người sẽ thấy" required />
          </div>
          
          <div style={styles.inputGroupStyle}>
            <label style={styles.labelStyle}>Số điện thoại:</label>
            <input style={styles.inputStyle} type="text" inputMode="numeric" name="phoneNumber" value={formData.phoneNumber} onChange={handlePhoneChange} placeholder="Nhập đúng 10 chữ số" required />
          </div>

          <div style={styles.inputGroupStyle}>
            <label style={styles.labelStyle}>Giới thiệu ngắn (Tối đa 300 ký tự):</label>
            <textarea style={styles.inputStyle} rows="3" name="bio" value={formData.bio} onChange={handleChange} placeholder="Ví dụ: Chuyên bán đồ điện tử chính hãng" maxLength="300" />
          </div>
          
          <button type="submit" disabled={loading} style={{ ...styles.submitButtonStyle, background: '#28a745' }}>
            {loading ? 'Đang lưu...' : 'Lưu và Tiếp Tục'}
          </button>
        </form>
      </div>
    </>
  );
}

function readFile(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.addEventListener('load', () => resolve(reader.result), false);
        reader.readAsDataURL(file);
    });
}

// ===================================================================================
// BỘ STYLE MỚI VỚI MODAL (GIỐNG HỆT UserProfile.jsx)
// ===================================================================================
const styles = {
    containerStyle: { maxWidth: '600px', margin: '2rem auto', padding: '2rem', border: '1px solid #ddd', borderRadius: '10px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' },
    inputGroupStyle: { marginBottom: '1.5rem' },
    labelStyle: { display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' },
    inputStyle: { width: '100%', padding: '0.75rem', boxSizing: 'border-box', borderRadius: '5px', border: '1px solid #ccc' },
    avatarPreview: { width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #eee' },
    submitButtonStyle: { width: '100%', padding: '1rem', color: 'white', border: 'none', borderRadius: '5px', fontSize: '1.2rem', fontWeight: 'bold', cursor: 'pointer' },
    modalOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.7)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(5px)', WebkitBackdropFilter: 'blur(5px)' },
    modalContent: { background: 'white', padding: '20px', borderRadius: '8px', width: '90%', maxWidth: '500px' },
    cropperContainerStyle: { position: 'relative', width: '100%', height: '400px', background: '#f0f0f0' },
    modalActions: { display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' },
    cancelButton: { padding: '10px 20px', border: '1px solid #ccc', borderRadius: '5px', cursor: 'pointer' },
    cropButton: { padding: '10px 20px', border: 'none', borderRadius: '5px', cursor: 'pointer', backgroundColor: '#007bff', color: 'white' }
};

export default SetupProfile;