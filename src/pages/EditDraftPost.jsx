// src/pages/EditDraftPost.jsx

import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { categories } from "../data/categoryData";
import styles from "../components/CreatePost.module.css";

import { getPostById, updatePost } from "../services/postService";
import {
  fetchProvinces,
  fetchDistricts,
  fetchWards,
} from "../services/locationService";
import { numberToVietnameseWords, formatNumber } from "../utils/formatters";
import { MdKeyboardArrowDown } from "react-icons/md";

const SpecificFields = ({
  fields,
  formData,
  handleChange,
  errors,
  isDescriptionGuideVisible,
  onFocus,
  onBlur,
}) => {
  return fields.map((field) => {
    const commonProps = {
      name: field.name,
      id: field.name,
      onChange: handleChange,
      value: formData[field.name] || "",
      className: errors[field.name]
        ? `${styles.input} ${styles.inputError}`
        : styles.input,
      required: field.validation?.required,
    };

    const renderField = () => {
      switch (field.type) {
        case "price":
          return (
            <input
              type="text"
              placeholder={field.placeholder}
              {...commonProps}
              value={formData.displayPrice || ""}
              name="price"
            />
          );
        case "number":
          return (
            <input
              type="number"
              placeholder={field.placeholder}
              {...commonProps}
            />
          );
        case "select":
          return (
            <select
              {...commonProps}
              className={`${styles.input} ${styles.select}`}
            >
              <option value="">-- Chọn --</option>
              {field.options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          );
        case "textarea":
          return (
            <textarea
              rows="5"
              placeholder={field.placeholder}
              {...commonProps}
              onFocus={() => onFocus(field.name)}
              onBlur={() => onBlur(field.name)}
            />
          );
        default:
          return (
            <input
              type="text"
              placeholder={field.placeholder}
              {...commonProps}
            />
          );
      }
    };

    return (
      <div key={field.name} className={styles.inputGroup}>
        <label htmlFor={field.name} className={styles.label}>
          {field.label}
          {field.validation?.required && " *"}
        </label>
        {renderField()}
        {field.type === "price" &&
          formData.rawPrice &&
          formData.rawPrice > 0 && (
            <p className={styles.priceInWords}>
              {numberToVietnameseWords(Number(formData.rawPrice))}
            </p>
          )}
        {errors[field.name] && (
          <p className={styles.errorText}>{errors[field.name]}</p>
        )}

        {field.name === "description" && (
          <>
            <p className={styles.charCounter}>
              {(formData.description || "").length}/1500 kí tự
            </p>
            {isDescriptionGuideVisible && (
              <div className={styles.guideBox}>
                <h4
                  style={{
                    color: "white",
                    backgroundColor: "#007bff",
                    padding: "5px 10px",
                    borderRadius: "4px",
                    margin: "0 0 10px 0",
                    fontSize: "1rem",
                  }}
                >
                  Không cho phép
                </h4>
                <ul style={{ margin: 0, paddingLeft: "20px" }}>
                  <li>Sản phẩm cấm, hạn chế hoặc giả/nhái.</li>
                  <li>Thông tin trùng lặp với tin cũ.</li>
                  <li>
                    Chứa số điện thoại, website, hoặc các từ ngữ không phù hợp.
                  </li>
                </ul>
              </div>
            )}
          </>
        )}

        {errors[field.name] && (
          <p className={styles.errorText}>{errors[field.name]}</p>
        )}
      </div>
    );
  });
};

function EditDraftPost() {
  const { draftId } = useParams();
  const navigate = useNavigate();
  const { userProfile } = useAuth();
  const fileInputRef = useRef(null);
  const formRef = useRef(null);

  // --- STATE QUẢN LÝ LOGIC ---
  const [formData, setFormData] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState(null);
  const [existingImageUrls, setExistingImageUrls] = useState([]);
  const [newImageFiles, setNewImageFiles] = useState([]);
  const [newPreviewUrls, setNewPreviewUrls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draftLoading, setDraftLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // State cho địa chỉ
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [wards, setWards] = useState([]);
  const [selectedProvinceCode, setSelectedProvinceCode] = useState(null);
  const [selectedDistrictCode, setSelectedDistrictCode] = useState(null);

  // State cho UI
  const [isDescriptionGuideVisible, setIsDescriptionGuideVisible] =
    useState(false);
  const [isPostTypeModalOpen, setIsPostTypeModalOpen] = useState(false);
  const [selectedPostType, setSelectedPostType] = useState({
    value: "free",
    label: "Đăng tin thường (Miễn phí)",
  });
  const MAX_IMAGES = 12;

  useEffect(() => {
    const loadInitialData = async () => {
      if (!userProfile) return;
      setLoading(true);

      try {
        // 1. LẤY DỮ LIỆU TIN NHÁP 
        const draftDataString = sessionStorage.getItem("draftDataToEdit");
        let postData;
        if (draftDataString) {
          postData = JSON.parse(draftDataString);
          sessionStorage.removeItem("draftDataToEdit");
        } else {
          postData = await getPostById(draftId);
        }

        if (!postData || postData.authorId !== userProfile.uid) {
          alert("Không tìm thấy tin nháp hoặc bạn không có quyền sửa.");
          return navigate("/quan-ly-tin");
        }

        // 2. ĐỔ DỮ LIỆU VÀO FORM 
        const categoryConfig = categories.find(
          (cat) => cat.value === postData.category
        );
        const subcategoryConfig = categoryConfig?.subcategories.find(
          (sub) => sub.value === postData.subcategory
        );
        // Gộp dữ liệu từ postData và địa chỉ của user
        const initialFormData = {
          ...postData,
          rawPrice: postData.price.toString(),
          displayPrice: formatNumber(postData.price),
        };

        // 3. LOGIC LẤY ĐỊA CHỈ TỪ USER (THAY VÌ TỪ TIN NHÁP)
        const allProvinces = await fetchProvinces();
        setProvinces(allProvinces);

        if (userProfile.lastUsedAddress) {
          const lastAddress = userProfile.lastUsedAddress;
          console.log("Lấy địa chỉ lần cuối của user để điền vào form...");

          // Ghi đè địa chỉ trong form bằng địa chỉ của user
          initialFormData.province = lastAddress.province;
          initialFormData.district = lastAddress.district;
          initialFormData.ward = lastAddress.ward;
          initialFormData.streetAddress = lastAddress.streetAddress || "";
          initialFormData.provinceCode = lastAddress.provinceCode;
          initialFormData.districtCode = lastAddress.districtCode;

          // Kích hoạt lại các dropdown
          setSelectedProvinceCode(lastAddress.provinceCode);
          if (lastAddress.provinceCode) {
            const allDistricts = await fetchDistricts(lastAddress.provinceCode);
            setDistricts(allDistricts);

            if (lastAddress.districtCode) {
              setSelectedDistrictCode(lastAddress.districtCode);
              const allWards = await fetchWards(lastAddress.districtCode);
              setWards(allWards);
            }
          }
        }

        setFormData(initialFormData);
        setExistingImageUrls(postData.imageUrls || []);
        setSelectedCategory(categoryConfig);
        setSelectedSubcategory(subcategoryConfig);
      } catch (error) {
        console.error("Lỗi khi tải dữ liệu nháp:", error);
      } finally {
        setLoading(false);
      }
    };
    loadInitialData();
  }, [draftId, userProfile, navigate]);

  useEffect(() => {
    fetchProvinces().then(setProvinces);
  }, []);
  useEffect(() => {
    if (!selectedProvinceCode) return;
    setDistricts([]);
    fetchDistricts(selectedProvinceCode).then(setDistricts);
  }, [selectedProvinceCode]);
  useEffect(() => {
    if (!selectedDistrictCode) return;
    setWards([]);
    fetchWards(selectedDistrictCode).then(setWards);
  }, [selectedDistrictCode]);

  useEffect(() => {
    return () => newPreviewUrls.forEach((url) => URL.revokeObjectURL(url));
  }, [newPreviewUrls]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "price") {
      const rawValue = value.replace(/\D/g, "");
      setFormData((prev) => ({
        ...prev,
        rawPrice: rawValue,
        displayPrice: formatNumber(rawValue),
      }));
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };
  const handleProvinceChange = (e) => {
    const provinceCode = e.target.value;
    const provinceName = provinceCode
      ? e.target.options[e.target.selectedIndex].text
      : "";
    setSelectedProvinceCode(provinceCode);
    setFormData((prev) => ({
      ...prev,
      province: provinceName,
      provinceCode: provinceCode, 
      district: "",
      districtCode: "",
      ward: "",
    }));
    setSelectedDistrictCode(null);
  };

  const handleDistrictChange = (e) => {
    const districtCode = e.target.value;
    const districtName = districtCode
      ? e.target.options[e.target.selectedIndex].text
      : "";
    setSelectedDistrictCode(districtCode);

    setFormData((prev) => ({
      ...prev,
      district: districtName,
      districtCode: districtCode, 
      ward: "",
    }));
  };

  const handleWardChange = (e) => {
    const wardName = e.target.value
      ? e.target.options[e.target.selectedIndex].text
      : "";
    setFormData({ ...formData, ward: wardName });
  };
  const addFilesToState = (files) => {
    const validFiles = Array.from(files).filter((file) =>
      file.type.startsWith("image/")
    );
    const totalImages =
      existingImageUrls.length + newImageFiles.length + validFiles.length;
    if (totalImages > MAX_IMAGES) {
      alert(`Tổng số ảnh không được vượt quá ${MAX_IMAGES}.`);
      return;
    }
    setNewImageFiles((prev) => [...prev, ...validFiles]);
    setNewPreviewUrls((prev) => [
      ...prev,
      ...validFiles.map((file) => URL.createObjectURL(file)),
    ]);
  };
  const handleImageChange = (e) => {
    addFilesToState(e.target.files);
    e.target.value = null;
  };
  const handleRemoveExistingImage = (index) => {
    setExistingImageUrls((prev) => prev.filter((_, i) => i !== index));
  };
  const handleRemoveNewImage = (index) => {
    URL.revokeObjectURL(newPreviewUrls[index]);
    setNewImageFiles((prev) => prev.filter((_, i) => i !== index));
    setNewPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };
  const validateForm = () => {
    const newErrors = {};
    const totalImages = existingImageUrls.length + newImageFiles.length;
    if (totalImages === 0) {
      newErrors.images = "Vui lòng đăng ít nhất 1 ảnh.";
    }
    // Gọi reportValidity và kết hợp
    const isHtmlValid = formRef.current.reportValidity();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return false;
    }
    setErrors({});
    return isHtmlValid;
  };

  const handlePreview = () => {
    if (!validateForm()) return;
    const allPreviewUrls = [...existingImageUrls, ...newPreviewUrls];
    const previewData = {
      ...formData,
      price: Number(formData.rawPrice) || 0,
      imageUrls: allPreviewUrls,
      authorDisplayName: userProfile.displayName,
      authorAvatarUrl: userProfile.avatarUrl,
      authorPhoneNumber: userProfile.phoneNumber,
      authorId: userProfile.uid,
      createdAt: formData.createdAt?.toDate
        ? formData.createdAt.toDate()
        : new Date(),
      id: "preview-id",
    };
    sessionStorage.setItem("postPreviewData", JSON.stringify(previewData));
    window.open("/xem-truoc", "_blank");
  };

  const handleSelectPostType = (type) => {
    setSelectedPostType(type);
    setIsPostTypeModalOpen(false);
  };

  const handleUpdateDraft = async () => {
    if (!validateForm()) return;
    setDraftLoading(true);
    try {
      await updatePost(
        draftId,
        { ...formData, status: "draft" },
        existingImageUrls,
        newImageFiles,
        userProfile
      );
      alert("Đã cập nhật bản nháp!");
      navigate("/quan-ly-tin");
    } catch (error) {
      console.error("Lỗi khi cập nhật nháp:", error);
      alert(`Lỗi: ${error.message}`);
    } finally {
      setDraftLoading(false);
    }
  };

  const handleSubmitFromDraft = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    try {
      const wantsToPay = selectedPostType.value === "paid";
      let finalStatus = userProfile.isVip || wantsToPay ? "active" : "active";
      if (!userProfile.isVip && wantsToPay) {
        finalStatus = "pending_payment";
      }
      await updatePost(
        draftId,
        { ...formData, status: finalStatus },
        existingImageUrls,
        newImageFiles,
        userProfile
      );
      if (finalStatus === "pending_payment") {
        alert("Tin đã được gửi đi. Giờ hãy thanh toán để tin được đẩy top.");
        navigate("/quan-ly-tin");
      } else {
        alert("Đăng tin thành công!");
        navigate("/");
      }
    } catch (error) {
      console.error("Lỗi khi đăng tin từ bản nháp:", error);
      alert(`Lỗi: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !formData) {
    return (
      <div style={{ textAlign: "center", padding: "50px" }}>
        Đang tải dữ liệu tin nháp...
      </div>
    );
  }

  return (
    <>
      {isPostTypeModalOpen && (
        <div
          className={styles.modalOverlay}
          onClick={() => setIsPostTypeModalOpen(false)}
        >
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className={styles.closeModalButton}
              onClick={() => setIsPostTypeModalOpen(false)}
            >
              &times;
            </button>
            <h3>Chọn lượt đăng tin từ</h3>
            <div
              className={styles.postTypeOption}
              onClick={() =>
                handleSelectPostType({
                  value: "free",
                  label: "Đăng tin thường (Miễn phí)",
                })
              }
            >
              <h4>Đăng tin thường (Miễn phí)</h4>
              <p>Loại tin: Tin thường - 60 ngày</p>
            </div>
            <div
              className={styles.postTypeOption}
              onClick={() =>
                handleSelectPostType({
                  value: "paid",
                  label: "Đăng tin trả phí",
                })
              }
            >
              <h4>Đăng tin trả phí</h4>
              <p>Trả phí đăng tin cho mỗi lượt đăng tin</p>
            </div>
            <button
              className={styles.applyButton}
              onClick={() => setIsPostTypeModalOpen(false)}
            >
              Áp dụng
            </button>
          </div>
        </div>
      )}

      <div className={styles.formContainer}>
        <button
          onClick={() => navigate("/quan-ly-tin")}
          className={styles.backButton}
        >
          &larr; Quay lại Quản lý tin
        </button>
        <h1 style={{ textAlign: "center" }}>
          {`Tiếp tục soạn tin: "${selectedSubcategory?.label}"`}
        </h1>
        <form ref={formRef} onSubmit={handleSubmitFromDraft} noValidate>
          <div className={styles.formGrid}>
            <div className={styles.imageColumn}>
              <h3 className={styles.sectionTitle}>
                Hình ảnh ({existingImageUrls.length + newImageFiles.length}/
                {MAX_IMAGES})
              </h3>
              <div
                className={styles.imageUploadSection}
                onClick={() => fileInputRef.current.click()}
              >
                <span className={styles.imageUploadIcon}>📸</span>
                <p className={styles.imageUploadText}>Click để thêm ảnh mới</p>
                <input
                  type="file"
                  className={styles.imageInput}
                  onChange={handleImageChange}
                  multiple
                  accept="image/*"
                  ref={fileInputRef}
                />
              </div>
              <div className={styles.previewImagesContainer}>
                {existingImageUrls.map((url, index) => (
                  <div
                    key={`exist-${index}`}
                    className={styles.previewImageWrapper}
                  >
                    <img
                      src={url}
                      alt={`Ảnh cũ ${index + 1}`}
                      className={styles.previewImage}
                    />
                    <button
                      type="button"
                      className={styles.removeImageButton}
                      onClick={() => handleRemoveExistingImage(index)}
                    >
                      &times;
                    </button>
                  </div>
                ))}
                {newPreviewUrls.map((url, index) => (
                  <div
                    key={`new-${index}`}
                    className={styles.previewImageWrapper}
                  >
                    <img
                      src={url}
                      alt={`Ảnh mới ${index + 1}`}
                      className={styles.previewImage}
                    />
                    <button
                      type="button"
                      className={styles.removeImageButton}
                      onClick={() => handleRemoveNewImage(index)}
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
              {errors.images && (
                <p className={styles.errorText} style={{ textAlign: "center" }}>
                  {errors.images}
                </p>
              )}
            </div>

            <div className={styles.formFieldsSection}>
              <div className={styles.inputGroup}>
                <label className={styles.label}>
                  Danh mục (Không thể thay đổi)
                </label>
                <input
                  className={styles.input}
                  type="text"
                  value={`${selectedCategory?.label || ""} > ${
                    selectedSubcategory?.label || ""
                  }`}
                  disabled
                />
              </div>
              <hr className={styles.sectionDivider} />
              <h3 className={styles.sectionTitle}>Thông tin sản phẩm</h3>

              {selectedCategory && (
                <SpecificFields
                  fields={selectedCategory.specificFields}
                  formData={formData}
                  handleChange={handleChange}
                  errors={errors}
                  isDescriptionGuideVisible={isDescriptionGuideVisible}
                  onFocus={(fieldName) => {
                    if (fieldName === "description")
                      setIsDescriptionGuideVisible(true);
                  }}
                  onBlur={(fieldName) => {
                    if (fieldName === "description")
                      setIsDescriptionGuideVisible(false);
                  }}
                />
              )}

              <hr className={styles.sectionDivider} />
              <h3 className={styles.sectionTitle}>Địa chỉ</h3>

              <div className={styles.inputGroup}>
                <label className={styles.label}>Tỉnh/Thành phố *</label>
                <select
                  className={`${styles.input} ${styles.select}`}
                  onChange={handleProvinceChange}
                  required
                  value={selectedProvinceCode || ""}
                >
                  <option value="">-- Chọn Tỉnh/Thành phố --</option>
                  {provinces.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {errors.province && (
                  <p className={styles.errorText}>{errors.province}</p>
                )}
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.label}>Quận/Huyện *</label>
                <select
                  className={`${styles.input} ${styles.select}`}
                  onChange={handleDistrictChange}
                  required
                  disabled={!selectedProvinceCode}
                  value={selectedDistrictCode || ""}
                >
                  <option value="">-- Chọn Quận/Huyện --</option>
                  {districts.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.name}
                    </option>
                  ))}
                </select>
                {errors.district && (
                  <p className={styles.errorText}>{errors.district}</p>
                )}
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.label}>Phường/Xã *</label>
                <select
                  className={`${styles.input} ${styles.select}`}
                  onChange={handleWardChange}
                  required
                  disabled={!selectedDistrictCode}
                  value={formData.ward || ""}
                >
                  <option value="">-- Chọn Phường/Xã --</option>
                  {wards.map((w) => (
                    <option key={w.code} value={w.name}>
                      {w.name}
                    </option>
                  ))}
                </select>
                {errors.ward && (
                  <p className={styles.errorText}>{errors.ward}</p>
                )}
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.label}>
                  Địa chỉ cụ thể (Không bắt buộc)
                </label>
                <input
                  className={styles.input}
                  type="text"
                  name="streetAddress"
                  value={formData.streetAddress || ""}
                  onChange={handleChange}
                  placeholder="VD: Số nhà 123, đường ABC, ngõ 45"
                />
              </div>
            </div>
          </div>

          <div className={styles.footerActions}>
            <div
              className={styles.postTypeSelector}
              onClick={() => setIsPostTypeModalOpen(true)}
            >
              <span>{selectedPostType.label}</span>
              <MdKeyboardArrowDown />
            </div>
            <div className={styles.submitActions}>
              <button
                type="button"
                onClick={handlePreview}
                className={styles.secondaryButton}
              >
                Xem trước
              </button>
              <button
                type="button"
                onClick={handleUpdateDraft}
                disabled={draftLoading}
                className={styles.secondaryButton}
              >
                {draftLoading ? "Đang lưu..." : "Lưu nháp"}
              </button>
              <button
                type="submit"
                disabled={loading}
                className={styles.submitButton}
              >
                {loading ? "Đang Đăng..." : "Đăng Tin"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}

export default EditDraftPost;
