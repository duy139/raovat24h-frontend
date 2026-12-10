// import React from 'react';
// import styles from './ProductDetail.module.css';
// import { categories } from '../../data/categoryData';

// const ProductSpecs = ({ product }) => {
//     // Tìm cấu hình của thể loại trong "bộ não"
//     const categoryConfig = categories.find(cat => cat.value === product.category);

//     // Nếu không có cấu hình hoặc không có trường đặc thù nào được định nghĩa,
//     // thì không render ra cái gì cả.
//     if (!categoryConfig || !categoryConfig.specificFields) {
//         return null; 
//     }

//     return (
//         <div className={styles.specBox}>
//             {/* 
//                 Chỉ lặp qua các trường đặc thù đã được định nghĩa trong categoryData.js.
//                 Không còn dòng nào hiển thị 'condition' chung nữa.
//             */}
//             {categoryConfig.specificFields.map(field => {
//                 const value = product[field.name]; // Lấy giá trị từ object product (VD: product.tinhTrang)
                
//                 // Chỉ render nếu field đó có giá trị
//                 if (value) {
//                     return (
//                         <div key={field.name} className={styles.specItem}>
//                             <span>{field.label}</span>
//                             <strong>{value}</strong>
//                         </div>
//                     );
//                 }
//                 return null;
//             })}
//         </div>
//     );
// };

// export default ProductSpecs;