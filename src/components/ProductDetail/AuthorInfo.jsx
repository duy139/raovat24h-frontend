// import React, { useState } from 'react';
// import { Link } from 'react-router-dom';
// import styles from './ProductDetail.module.css';
// import defaultAvatar from '../../assets/raovat24h_logo.png';

// const AuthorInfo = ({ author }) => {
//     const [isPhoneVisible, setIsPhoneVisible] = useState(false);

//     const renderPhoneNumber = () => {
//         if (!author.phoneNumber) return <p className={styles.noPhone}>Chưa cập nhật SĐT</p>;
//         if (isPhoneVisible) {
//             return <a href={`tel:${author.phoneNumber}`} className={styles.fullPhone}>{author.phoneNumber}</a>;
//         }
//         const hiddenPhone = author.phoneNumber.slice(0, -5) + '*****';
//         return (
//             <div className={styles.phoneContainer}>
//                 <span>{hiddenPhone}</span>
//                 <button onClick={() => setIsPhoneVisible(true)} className={styles.showPhoneBtn}>Hiện số</button>
//             </div>
//         );
//     };

//     return (
//         <div className={styles.authorBox}>
//             <Link to={`/user/${author.id}`}>
//                 <img src={author.avatarUrl || defaultAvatar} alt={author.displayName} className={styles.authorAvatar} />
//             </Link>
//             <div className={styles.authorText}>
//                 <Link to={`/user/${author.id}`} className={styles.authorName}>{author.displayName}</Link>
//                 {renderPhoneNumber()}
//             </div>
//         </div>
//     );
// };
// export default AuthorInfo;