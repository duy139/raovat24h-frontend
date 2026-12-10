// src/pages/PreviewPost.jsx
// TRANG CHUYÊN DỤNG ĐỂ HIỂN THỊ BẢN XEM TRƯỚC

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ProductDetailLayout from '../components/ProductDetail/ProductDetailLayout'; 

function PreviewPost() {
    const navigate = useNavigate();
    const [previewData, setPreviewData] = useState(null);

    // Dùng useEffect để đọc dữ liệu từ sessionStorage ngay khi trang được tải
    useEffect(() => {
        const dataString = sessionStorage.getItem('postPreviewData');
        
        if (dataString) {
            // Nếu có dữ liệu, chuyển nó từ chuỗi về object
            setPreviewData(JSON.parse(dataString));
            // Không xóa sessionStorage ở đây, để user có thể F5 lại trang preview
        } else {
            // Nếu ai đó vào thẳng link này mà không có dữ liệu, đá về trang chủ
            alert("Không có dữ liệu để xem trước.");
            navigate('/');
        }
    }, [navigate]); // Dependency là navigate

    // Hiển thị màn hình chờ trong khi đọc sessionStorage
    if (!previewData) {
        return <div style={{ textAlign: 'center', padding: '50px' }}>Đang tải bản xem trước...</div>;
    }

    return (
        <div>
            {/* Thanh banner thông báo đây là trang xem trước */}
            <div style={{
                backgroundColor: '#fff3cd',
                color: '#856404',
                textAlign: 'center',
                padding: '15px',
                fontWeight: 'bold',
                border: '1px solid #ffeeba',
                marginBottom: '20px'
            }}>
                ĐÂY LÀ BẢN XEM TRƯỚC - TIN CHƯA ĐƯỢC ĐĂNG
            </div>
            
            {/* 
                Tái sử dụng layout chi tiết sản phẩm.
                Truyền prop `isPreview={true}` để nó biết cách vô hiệu hóa các nút bấm.
            */}
            <ProductDetailLayout product={previewData} isPreview={true} />
        </div>
    );
}

export default PreviewPost;