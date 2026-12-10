import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IoLocationSharp } from 'react-icons/io5';
import { FaHeart } from 'react-icons/fa';
import { useAuth } from '../contexts/AuthContext';
import { useCategories } from '../contexts/CategoryContext'; 
import { likePost, unlikePost } from '../services/userService';
import { formatRelativeTime } from '../utils/formatters';
import { trackingService } from '../services/trackingService';

// IMPORT CSS MODULE
import styles from './ProductCard.module.css';


/**
 * Component hiển thị thông tin chi tiết một sản phẩm dưới dạng thẻ (Card).
 * @param {object} product - Đối tượng sản phẩm (id, name, price, imageUrls, v.v...)
 */
const ProductCard = ({ product }) => {
    const { userProfile, currentUser } = useAuth();
    const { categories } = useCategories(); 
    const navigate = useNavigate();

    // --- LOGIC "THÍCH" (Giữ nguyên) ---
    const initialLikedState = userProfile?.likedPosts?.includes(product.id) || false;
    const [isLiked, setIsLiked] = useState(initialLikedState);
    const [isProcessingLike, setIsProcessingLike] = useState(false);

    useEffect(() => {
        setIsLiked(userProfile?.likedPosts?.includes(product.id) || false);
    }, [userProfile, product.id]);

    const handleToggleLike = async (e) => {
        e.preventDefault(); 
        e.stopPropagation(); 

        if (!currentUser) {
            alert("Vui lòng đăng nhập để thích tin này.");
            navigate('/login');
            return;
        }

        if (isProcessingLike) return; 
        setIsProcessingLike(true);

        try {
            if (isLiked) {
                await unlikePost(product.id);
                trackingService.logEvent('unlike_product', {
                    productId: product.id,
                    name: product.name,
                    category: product.category,
                    price: product.price
                });
            } else {
                await likePost(product.id);
                trackingService.logEvent('like_product', {
                    productId: product.id,
                    name: product.name,
                    category: product.category,
                    price: product.price
                });
            }
            setIsLiked(!isLiked); 
        } catch (error) {
            console.error("Lỗi khi thích/bỏ thích:", error);
            alert("Đã có lỗi xảy ra. Vui lòng thử lại.");
        } finally {
            setIsProcessingLike(false);
        }
    };
    // --- HẾT LOGIC "THÍCH" ---

    // --- LOGIC "DỊCH" TÊN DANH MỤC MỚI (Sử dụng useMemo) ---
    const categoryName = useMemo(() => {
        if (!product.category || !categories || categories.length === 0) {
            return null;
        }
        const mainCategory = categories.find(cat => cat.value === product.category);
        
        if (product.subcategory) {
            const subCategory = mainCategory?.subcategories?.find(sub => sub.value === product.subcategory);
            return subCategory?.label || mainCategory?.label || null;
        }
        
        return mainCategory?.label || null;
    }, [categories, product.category, product.subcategory]);


    // --- CÁC BIẾN ĐỊNH DẠNG KHÁC (Giữ nguyên) ---
    const imageUrl = product.imageUrls && product.imageUrls.length > 0 
        ? product.imageUrls[0] 
        : 'https://via.placeholder.com/400x300.png?text=No+Image';

    const formattedPrice = product.price 
        ? product.price.toLocaleString('vi-VN') + ' đ' 
        : 'Liên hệ';
    
    const location = product.province || 'Toàn quốc';

    const conditionText = product.condition === 'new' 
        ? 'Mới 100%' 
        : product.condition === 'used' 
        ? 'Đã sử dụng' 
        : 'Không rõ';
    
    const timePosted = formatRelativeTime(product.createdAt);
    const isBoosted = product.postType === 'boosted'; 

    return (
        <Link 
            to={`/san-pham/${product.id}`} 
            style={{ textDecoration: 'none', color: 'inherit' }}
        >
            <div 
                className={styles.cardContainer} 
                // Xóa onMouseEnter và onMouseLeave vì đã xử lý trong CSS module
            >
                {/* Khu vực Hình ảnh */}
                <div className={styles.imageWrapper}>
                    <img
                        src={imageUrl}
                        alt={product.name}
                        className={styles.mainImage}
                    />
                    
                    {/* Badge Quảng cáo */}
                    {isBoosted && <div className={styles.boostedBadge}>TIN NỔI BẬT</div>}
                    
                    {/* Badge thời gian */}
                    <div className={styles.timeBadge}>{timePosted}</div>
                    
                    {/* Badge số ảnh */}
                    {product.imageUrls && product.imageUrls.length > 0 && (
                        <div className={styles.photoCountBadge}>{product.imageUrls.length} ảnh</div>
                    )}

                    {/* NÚT "THÍCH" */}
                    <button 
                        className={styles.likeButton} 
                        onClick={handleToggleLike}
                        disabled={isProcessingLike}
                        title={isLiked ? "Bỏ thích" : "Thích tin này"}
                    >
                        <FaHeart 
                            size={18} 
                            color={isLiked ? '#ef4444' : '#ffffff'} 
                            className={styles.likeIcon}
                        />
                    </button>
                </div>

                {/* Khu vực Nội dung */}
                <div className={styles.contentWrapper}>
                    <h3 
                        className={styles.productName}
                        title={product.name}
                    >
                        {product.name}
                    </h3>

                    {/* Tên danh mục */}
                    {categoryName && (
                        <p className={styles.categoryText}>
                            {categoryName}
                        </p>
                    )}
                    
                    <p className={styles.priceText}>
                        {formattedPrice}
                    </p>

                    <div className={styles.locationWrapper}>
                        {/* Tăng size IoLocationSharp lên 18 để phù hợp với font 16px */}
                        <span style={{color: '#888', marginRight: '4px'}}><IoLocationSharp size={18} /></span> 
                        <span className={styles.locationText}>{location}</span>
                    </div>
                </div>
            </div>
        </Link>
    );
};

export default ProductCard;