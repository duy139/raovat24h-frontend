import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import apiClient from '../api/api'; 
import ProductCard from '../components/ProductCard'; 
import FilterBar from '../components/FilterBar';
import { useCategories } from '../contexts/CategoryContext';
import styles from '../components/SearchResultsPage.module.css';
import { IoInformationCircleOutline } from 'react-icons/io5';
import { trackingService } from '../services/trackingService';

const SearchResultsPage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSuggested, setIsSuggested] = useState(false);
    const [suggestedCategory, setSuggestedCategory] = useState(null);
    const [suggestedProducts, setSuggestedProducts] = useState([]);
    const { categories } = useCategories();

    // Lấy các tham số từ URL
    const query = searchParams.get('q');
    const categoryValue = searchParams.get('category');
    const provinceCode = searchParams.get('provinceCode');

    // --- LOGIC TÌM TÊN DANH MỤC ---
    const currentCategory = useMemo(() => {
        if (!categoryValue) return null;
        return categories.find(cat => cat.value === categoryValue);
    }, [categories, categoryValue]);

    // --- LOGIC HIỂN THỊ TIÊU ĐỀ ---
    const pageTitle = useMemo(() => {
        if (query) return `Kết quả tìm kiếm cho: "${query}"`;
        if (currentCategory) return currentCategory.label;
        if (provinceCode) return `Rao vặt tại khu vực này`; // Cần map mã tỉnh ra tên nếu muốn xịn hơn
        return 'Tất cả tin rao vặt';
    }, [query, currentCategory, provinceCode]);

    // --- LOGIC BỘ LỌC ---
    // Đọc các filter hiện tại từ URL để truyền vào FilterBar
    const currentFilters = useMemo(() => {
        return Object.fromEntries(searchParams.entries());
    }, [searchParams]);

    // Hàm xử lý khi user bấm "Áp dụng" trên FilterBar
    const handleApplyFilters = (newFilters) => {
        const nextParams = { ...currentFilters }; // Giữ lại các params cũ (như q, category)
        
        // Cập nhật các filter mới, xóa nếu null
        for (const key in newFilters) {
            if (newFilters[key]) {
                nextParams[key] = newFilters[key];
            } else {
                delete nextParams[key]; // Xóa filter nếu user chọn "Tất cả"
            }
        }
        setSearchParams(nextParams); // Cập nhật URL -> kích hoạt useEffect
    };

    // --- LOGIC GỌI API ---
    useEffect(() => {
        const fetchResults = async () => {
            setLoading(true);
            try {
                // Gọi API search bằng apiClient đã được cấu hình URL đúng
                const response = await apiClient.get(`/search`, { 
                    params: Object.fromEntries(searchParams) 
                });
                const resProducts = response.data.results || [];
                const resSuggestedProducts = response.data.suggestedProducts || [];

                // Sắp xếp kết quả tìm kiếm từ mới nhất đến cũ nhất
                resProducts.sort((a, b) => {
                    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                    return dateB - dateA;
                });

                // Sắp xếp sản phẩm gợi ý tương tự từ mới nhất đến cũ nhất
                resSuggestedProducts.sort((a, b) => {
                    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                    return dateB - dateA;
                });

                const resSuggested = response.data.isSuggested || false;
                setResults(resProducts); 
                setIsSuggested(resSuggested);
                setSuggestedCategory(response.data.suggestedCategory || null);
                setSuggestedProducts(resSuggestedProducts);

                // Ghi nhận sự kiện search
                trackingService.logEvent('search', {
                    query: query || '',
                    category: categoryValue || '',
                    provinceCode: provinceCode || '',
                    resultsCount: resProducts.length,
                    isSuggested: resSuggested
                });
            } catch (error) {
                console.error("Lỗi khi tìm kiếm:", error);
                setIsSuggested(false);
                setSuggestedCategory(null);
                setSuggestedProducts([]);

                // Ghi nhận sự kiện search thất bại
                trackingService.logEvent('search', {
                    query: query || '',
                    category: categoryValue || '',
                    provinceCode: provinceCode || '',
                    resultsCount: 0,
                    error: error.message
                });
            } finally {
                setLoading(false);
            }
        };

        fetchResults();
    }, [searchParams]); 

    return (
        <div className={styles.searchPage}>
            <header className={styles.header}>
                <h1>{pageTitle}</h1>
                {results.length > 0 && <p className={styles.subtitle}>Tìm thấy {results.length} tin rao</p>}
            </header>
            
            {/* --- THANH BỘ LỌC XỊN SÒ --- */}
            <FilterBar 
                // Truyền danh mục con nếu đang ở trong một danh mục cụ thể
                subCategories={currentCategory?.subcategories || []}
                currentFilters={currentFilters}
                onApplyFilters={handleApplyFilters}
            />

            {isSuggested && suggestedCategory && (
                <div className={styles.suggestionBanner}>
                    <IoInformationCircleOutline size={20} />
                    <span>
                        Không tìm thấy kết quả khớp cho từ khóa của bạn. Dưới đây là các sản phẩm tương tự trong danh mục <strong>{suggestedCategory.label}</strong>:
                    </span>
                </div>
            )}

            {loading ? (
                <div className={styles.loadingState}>
                    <p>Đang tải tin rao...</p>
                </div>
            ) : results.length > 0 ? (
                <div className={styles.resultsGrid}>
                    {results.map(product => (
                        <ProductCard 
                            key={product.id || product.objectID} 
                            product={{ ...product, id: product.objectID || product.id }} 
                        />
                    ))}
                </div>
            ) : (
                <div className={styles.noResults}>
                    <p>😞 Rất tiếc, không có tin rao nào khớp với tìm kiếm của bạn.</p>
                </div>
            )}

            {/* --- PHẦN SẢN PHẨM GỢI Ý --- */}
            {!loading && suggestedProducts.length > 0 && (
                <div className={styles.suggestedSection}>
                    <h2 className={styles.suggestedTitle}>
                        Sản phẩm gợi ý trong danh mục "{suggestedCategory?.label}"
                    </h2>
                    <div className={styles.resultsGrid}>
                        {suggestedProducts.map(product => (
                            <ProductCard 
                                key={product.id || product.objectID} 
                                product={{ ...product, id: product.objectID || product.id }} 
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SearchResultsPage;