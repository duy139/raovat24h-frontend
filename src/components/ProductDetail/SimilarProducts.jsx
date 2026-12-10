// src/components/ProductDetail/SimilarProducts.jsx
import React, { useState, useEffect } from 'react';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '../../firebase/config';
import styles from './ProductDetail.module.css';
// THÊM IMPORT ProductCard
import ProductCard from '../ProductCard'; 


/**
 * Component hiển thị danh sách sản phẩm tương tự.
 * Sử dụng ProductCard để đảm bảo giao diện nhất quán.
 */
const SimilarProducts = ({ category, currentProductId }) => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchSimilar = async () => {
            setLoading(true);
            // Bỏ products/ ra khỏi where, vì 'products' đã có ở collection(db, 'products')
            const productsRef = collection(db, 'products'); 
            
            try {
                // Tăng limit để đảm bảo có đủ 4 sản phẩm sau khi loại trừ
                const q = query(
                    productsRef, 
                    where('category', '==', category), 
                    where('status', '==', 'active'), 
                    limit(6) // Lấy nhiều hơn 4 để loại trừ sản phẩm hiện tại
                );
                
                const snapshot = await getDocs(q);
                const list = snapshot.docs
                    .map(doc => ({ id: doc.id, ...doc.data() }))
                    .filter(p => p.id !== currentProductId)
                    .slice(0, 4); // Chỉ lấy 4 sản phẩm cuối cùng
                    
                setProducts(list);
            } catch (error) {
                console.error("Lỗi khi lấy sản phẩm tương tự:", error);
            } finally {
                setLoading(false);
            }
        };
        // Chỉ fetch khi có category
        if (category) fetchSimilar();
    }, [category, currentProductId]);
    
    // Hiển thị loading hoặc không hiển thị gì nếu không có sản phẩm
    if (loading) {
        return <div className={styles.similarSection}>Đang tải...</div>;
    }
    if (products.length === 0) return null; 

    return (
        <div className={styles.similarSection}>
            <h2 className={styles.sectionTitle}>Tin đăng tương tự</h2>
            <div className={styles.similarGrid}>
                {products.map(p => (
                    // SỬ DỤNG LẠI COMPONENT PRODUCT CARD
                    <ProductCard key={p.id} product={p} />
                ))}
            </div>
        </div>
    );
};

export default SimilarProducts;