import React from 'react';
import { Link } from 'react-router-dom';
import styles from './NotFound.module.css';
import { FaExclamationTriangle } from 'react-icons/fa';

const NotFound = ({ 
    title = "Không tìm thấy trang", 
    message = "Xin lỗi, trang bạn đang tìm kiếm không tồn tại hoặc đã bị xóa.",
    linkTo = "/",
    linkText = "Quay về trang chủ"
}) => {
    return (
        <div className={styles.container}>
            <div className={styles.content}>
                <div className={styles.iconWrapper}>
                    <FaExclamationTriangle className={styles.icon} />
                </div>
                <h1 className={styles.title}>{title}</h1>
                <p className={styles.message}>{message}</p>
                <Link to={linkTo} className={styles.button}>
                    {linkText}
                </Link>
            </div>
        </div>
    );
};

export default NotFound;