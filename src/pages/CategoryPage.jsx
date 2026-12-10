import { useState, useEffect, useMemo } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { useCategories } from "../contexts/CategoryContext";
import ProductCard from "../components/ProductCard";
import FilterBar from "../components/FilterBar"; 
import axios from "axios";
import { trackingService } from "../services/trackingService";

function CategoryPage() {
  const { categoryValue } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useCategories();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- BỘ NÃO MỚI ---
  const currentCategory = useMemo(() => {
    return categories.find((cat) => cat.value === categoryValue);
  }, [categories, categoryValue]);

  // Đọc các filter hiện tại từ URL
  const currentFilters = useMemo(() => {
    return Object.fromEntries(searchParams.entries());
  }, [searchParams]);

  useEffect(() => {
    const fetchProducts = async () => {
      if (!currentCategory) return;
      setLoading(true);
      try {
        // Tạo params cho API từ URL
        const apiParams = {
          category: categoryValue,
          ...currentFilters, // Ném hết các filter từ URL vào
        };

        // GỌI API SEARCH
        const response = await axios.get("/api/search", { params: apiParams });
        const resProducts = response.data.results || [];
        // Sắp xếp từ mới nhất đến cũ nhất
        resProducts.sort((a, b) => {
            const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return dateB - dateA;
        });
        setProducts(resProducts);

        // Ghi nhận sự kiện xem danh mục
        trackingService.logEvent('view_category', {
            categoryValue: categoryValue || '',
            categoryLabel: currentCategory?.label || '',
            filters: currentFilters,
            resultsCount: resProducts.length
        });
      } catch (error) {
        console.error("Lỗi khi lọc sản phẩm:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [categoryValue, searchParams, currentCategory]); // Chạy lại khi URL hoặc category thay đổi

  // Hàm này được gọi bởi FilterBar
  const handleApplyFilters = (newFilters) => {
    const nextParams = {};
    // Xóa các giá trị null/undefined để URL gọn gàng
    for (const key in newFilters) {
      if (newFilters[key]) {
        nextParams[key] = newFilters[key];
      }
    }
    setSearchParams(nextParams);
  };

  if (!currentCategory && !loading) {
    return <div>Danh mục không tồn tại.</div>;
  }

  return (
    <div style={{ padding: "20px" }}>
      <h1>{currentCategory?.label}</h1>

      <FilterBar
        subCategories={currentCategory?.subcategories || []}
        currentFilters={currentFilters}
        onApplyFilters={handleApplyFilters}
      />

      {loading ? (
        <div>Đang tải sản phẩm...</div>
      ) : products.length > 0 ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: "20px",
          }}
        >
          {products.map((product) => (
            <ProductCard
              key={product.objectID}
              product={{ id: product.objectID, ...product }}
            />
          ))}
        </div>
      ) : (
        <p>Không tìm thấy sản phẩm nào khớp với bộ lọc của bạn.</p>
      )}
    </div>
  );
}

export default CategoryPage;
