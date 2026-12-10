// src/services/cloudinaryService.js

import axios from 'axios';
import imageCompression from 'browser-image-compression';

/**
 * Nén và upload một mảng các file ảnh lên Cloudinary.
 * @param {File[]} imageFiles - Mảng các đối tượng File cần upload.
 * @returns {Promise<string[]>} - Một Promise trả về mảng các URL của ảnh đã upload.
 */
export const uploadImages = async (imageFiles) => {
  console.log("Bắt đầu nén và upload...");

  const uploadPromises = imageFiles.map(async (file) => {
    const options = {
      maxSizeMB: 1,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
    };
    
    try {
      const compressedFile = await imageCompression(file, options);
      const formData = new FormData();
      formData.append('file', compressedFile);
      formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);

      return axios.post(
        `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
        formData
      );
    } catch (error) {
      console.error("Lỗi khi xử lý một ảnh:", error);
      throw error;
    }
  });

  const responses = await Promise.all(uploadPromises);
  return responses.map(response => response.data.secure_url);
};