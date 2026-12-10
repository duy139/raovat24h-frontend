import { useState, useEffect, useMemo } from 'react';
import ProductCard from '../components/ProductCard'; 
import CategoryGrid from '../components/CategoryGrid';
import { getActivePosts } from '../services/postService';
import { useAuth } from '../contexts/AuthContext';
import apiClient from '../api/api';
import styles from '../components/ProductList.module.css'; 

const getDate = (dateInput) => {
    if (!dateInput) return 0;
    if (dateInput._seconds) return dateInput._seconds * 1000;
    if (dateInput.toDate) return dateInput.toDate().getTime();
    return new Date(dateInput).getTime();
};

function ProductList() {
    const { currentUser } = useAuth();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [sortOrder, setSortOrder] = useState('recommend');
    const [hasRecommendations, setHasRecommendations] = useState(false);
    const [hasMore, setHasMore] = useState(true); 

    // State cho tab Thịnh hành
    const [trendingProducts, setTrendingProducts] = useState([]);
    const [loadingTrending, setLoadingTrending] = useState(false);
    const [trendingLoaded, setTrendingLoaded] = useState(false);

    // Tải dữ liệu Thịnh hành (lazy — chỉ load khi tab được chọn lần đầu)
    const loadTrending = async () => {
        if (trendingLoaded) return;
        setLoadingTrending(true);
        try {
            const res = await apiClient.get('/products/trending', { params: { hoursBack: 24, limit: 20 } });
            setTrendingProducts(res.data || []);
        } catch (err) {
            console.error('Lỗi khi tải Thịnh hành:', err);
            setTrendingProducts([]);
        } finally {
            setLoadingTrending(false);
            setTrendingLoaded(true);
        }
    };

    const loadProducts = async (isLoadMore = false, targetSort = sortOrder) => {
        if (targetSort === 'trending') return;

        if (isLoadMore) setLoadingMore(true);
        else setLoading(true);

        try {
            const lastId = isLoadMore && products.length > 0 ? products[products.length - 1].id : null;
            const limit = isLoadMore ? 10 : 15;
            const newProducts = await getActivePosts({}, lastId, limit);

            if (isLoadMore) {
                if (targetSort === 'recommend') {
                    // Lọc bỏ trùng lặp với các tin gợi ý ban đầu
                    const existingIds = new Set(products.map(p => p.id));
                    const filteredNew = newProducts.filter(p => !existingIds.has(p.id));
                    setProducts(prev => [...prev, ...filteredNew]);
                } else {
                    setProducts(prev => [...prev, ...newProducts]);
                }
            } else {
                setProducts(newProducts);
            }

            setHasMore(newProducts.length >= limit);
        } catch (error) {
            console.error("Lỗi khi lấy sản phẩm:", error);
        } finally {
            if (isLoadMore) setLoadingMore(false);
            else setLoading(false);
        }
    };

    // Tải lần đầu và xử lý logic fallback gợi ý
    useEffect(() => {
        const initLoad = async () => {
            setLoading(true);
            const sessId = sessionStorage.getItem('behavior_session_id') || '';
            try {
                const response = await apiClient.get('/products/recommendations', {
                    params: { sessionId: sessId }
                });

                const isPersonalized = response.data && response.data.length > 0 && response.data[0]._mlTier <= 3;

                if (isPersonalized) {
                    setProducts(response.data);
                    setHasRecommendations(true);
                    setSortOrder('recommend');
                    setHasMore(true); // Cho phép xem thêm tin thường tiếp theo ở tab gợi ý
                    setLoading(false);

                    // Log thuật toán đang dùng
                    const model = response.data[0]._mlModel || 'Không rõ';
                    const tier = response.data[0]._mlTier || 'Không rõ';
                    console.log(`[Gợi ý hệ thống] Đang sử dụng thuật toán: ${model} (Tầng ${tier})`);
                } else {
                    setSortOrder('newest');
                    setHasRecommendations(false);
                    await loadProducts(false, 'newest');
                }
            } catch (err) {
                console.error("Lỗi khi tải gợi ý cá nhân hóa:", err);
                setSortOrder('newest');
                setHasRecommendations(false);
                await loadProducts(false, 'newest');
            }
        };

        initLoad();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentUser]);

    const handleSortChange = async (newSort) => {
        if (newSort === sortOrder) return;
        setSortOrder(newSort);

        if (newSort === 'trending') {
            await loadTrending();
            return;
        }

        if (newSort === 'recommend') {
            setLoading(true);
            const sessId = sessionStorage.getItem('behavior_session_id') || '';
            try {
                const response = await apiClient.get('/products/recommendations', {
                    params: { sessionId: sessId }
                });
                const recommended = response.data || [];
                const isPersonalized = recommended.length > 0 && recommended[0]._mlTier <= 3;
                
                if (isPersonalized) {
                    setProducts(recommended);
                    setHasMore(recommended.length > 0);
                    
                    // Log thuật toán đang dùng khi chuyển tab
                    const model = recommended[0]._mlModel || 'Không rõ';
                    const tier = recommended[0]._mlTier || 'Không rõ';
                    console.log(`[Gợi ý hệ thống] Đang sử dụng thuật toán: ${model} (Tầng ${tier})`);
                } else {
                    setSortOrder('newest');
                    setHasRecommendations(false);
                    await loadProducts(false, 'newest');
                }
            } catch (err) {
                console.error("Lỗi khi tải gợi ý:", err);
            } finally {
                setLoading(false);
            }
        } else if (newSort === 'newest' || newSort === 'oldest') {
            if (sortOrder === 'recommend' || sortOrder === 'trending') {
                await loadProducts(false, newSort);
            }
        }
    };

    const sortedProducts = useMemo(() => {
        const sorted = [...products];
        sorted.sort((a, b) => {
            const dateA = getDate(a.createdAt);
            const dateB = getDate(b.createdAt);
            if (sortOrder === 'oldest') return dateA - dateB;
            return dateB - dateA;
        });
        return sorted;
    }, [products, sortOrder]);

    const sortedTrendingProducts = useMemo(() => {
        const sorted = [...trendingProducts];
        sorted.sort((a, b) => {
            const dateA = getDate(a.createdAt);
            const dateB = getDate(b.createdAt);
            return dateB - dateA;
        });
        return sorted;
    }, [trendingProducts]);

    // Tiêu đề động theo tab
    const headerTitle = sortOrder === 'recommend'
        ? 'Dành cho bạn'
        : sortOrder === 'trending'
        ? 'Đang thịnh hành'
        : 'Tin đăng mới nhất';

    // Sản phẩm và trạng thái loading theo tab đang chọn
    const displayProducts = sortOrder === 'trending' ? sortedTrendingProducts : sortedProducts;
    const isCurrentlyLoading = sortOrder === 'trending' ? loadingTrending : loading;

    if (isCurrentlyLoading && displayProducts.length === 0) {
        return <div style={{ textAlign: 'center', padding: '50px' }}>Đang tải...</div>;
    }

    return (
        <div className={styles.container}>
            <CategoryGrid />

            <div className={styles.headerSection}>
                <h2 className={styles.title}>{headerTitle}</h2>
                <div className={styles.sortControls}>
                    <span className={styles.sortLabel}>Xem theo:</span>
                    {hasRecommendations && (
                        <button 
                            className={`${styles.sortButton} ${sortOrder === 'recommend' ? styles.active : ''}`}
                            onClick={() => handleSortChange('recommend')}
                        >
                            Dành cho bạn
                        </button>
                    )}
                    <button
                        className={`${styles.sortButton} ${sortOrder === 'trending' ? styles.active : ''}`}
                        onClick={() => handleSortChange('trending')}
                        title="Các danh mục được nhiều người quan tâm nhất trong 24h qua"
                    >
                        Thịnh hành
                    </button>
                    <button 
                        className={`${styles.sortButton} ${sortOrder === 'newest' ? styles.active : ''}`}
                        onClick={() => handleSortChange('newest')}
                    >
                        Mới nhất
                    </button>
                    <button 
                        className={`${styles.sortButton} ${sortOrder === 'oldest' ? styles.active : ''}`}
                        onClick={() => handleSortChange('oldest')}
                    >
                        Cũ nhất
                    </button>
                </div>
            </div>

            {/* Subtitle mô tả tab Thịnh hành */}
            {sortOrder === 'trending' && (
                <p style={{ color: '#94a3b8', fontSize: '0.88rem', marginBottom: '16px', marginTop: '-8px' }}>
                    Dựa trên hành vi của tất cả người dùng trong 24 giờ qua
                </p>
            )}
            
            <div className={styles.productGrid}>
                {displayProducts.map(product => (
                    <ProductCard key={product.id} product={product} /> 
                ))}
            </div>

            {/* NÚT XEM THÊM (không hiện ở tab Thịnh hành) */}
            {hasMore && sortOrder !== 'trending' && (
                <div style={{ textAlign: 'center', marginTop: '30px', marginBottom: '20px' }}>
                    <button 
                        onClick={() => loadProducts(true)} 
                        disabled={loadingMore}
                        className={styles.loadMoreButton} 
                    >
                        {loadingMore ? 'Đang tải thêm...' : 'Xem thêm tin đăng'}
                    </button>
                </div>
            )}

            {displayProducts.length === 0 && !isCurrentlyLoading && (
                <p className={styles.emptyMessage}>
                    {sortOrder === 'trending' 
                        ? 'Chưa có dữ liệu thịnh hành trong 24 giờ qua.' 
                        : 'Chưa có tin đăng nào.'}
                </p>
            )}
        </div>
    );
}

export default ProductList;