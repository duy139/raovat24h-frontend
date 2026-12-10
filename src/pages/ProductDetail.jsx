import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import ProductDetailLayout from '../components/ProductDetail/ProductDetailLayout';
import { getPostById } from '../services/postService'; 
import NotFound from '../components/NotFound'; 

function ProductDetail() {
    const { productId } = useParams();
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProduct = async () => {
            window.scrollTo(0, 0);
            setLoading(true);
            try {
                const data = await getPostById(productId);
                setProduct(data); 
            } catch (error) {
                console.error("Lỗi khi lấy chi tiết sản phẩm:", error);
                setProduct(null);
            } finally {
                setLoading(false);
            }
        };
        if (productId) fetchProduct();
    }, [productId]);

    if (loading) {
        return <div style={{ textAlign: 'center', padding: '50px' }}>Đang tải...</div>;
    }
    
    if (!product) {
        return (
            <NotFound 
                title="Sản phẩm không tồn tại" 
                message="Tin đăng này có thể đã bị xóa hoặc đường dẫn không chính xác."
                linkText="Tìm sản phẩm khác"
            />
        );
    }

    return <ProductDetailLayout product={product} />;
}

export default ProductDetail;