import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getPostsByIds } from '../services/postService';
import { unlikePost } from '../services/userService';
import ProductCard from '../components/ProductCard'; 
import styles from '../components/LikedPostsPage.module.css';

const LikedPostsPage = () => {
    const { userProfile } = useAuth();
    const [likedPosts, setLikedPosts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLikedPosts = async () => {
            const likedPostIds = userProfile?.likedPosts || [];

            if (likedPostIds.length > 0) {
                try {
                    // 1. Lấy tin còn sống từ API
                    const postsData = await getPostsByIds(likedPostIds);
                    setLikedPosts(postsData);

                    // --- LOGIC DỌN RÁC TỰ ĐỘNG ---
                    // Tìm những ID có trong userProfile nhưng không có trong danh sách trả về
                    const foundIds = postsData.map(p => p.id);
                    const deadIds = likedPostIds.filter(id => !foundIds.includes(id));

                    if (deadIds.length > 0) {
                        console.log("Phát hiện tin đã chết trong danh sách thích:", deadIds);
                        // Gọi API unlike cho từng ID chết để xóa nó khỏi userProfile
                        // Dùng Promise.all để chạy song song cho lẹ
                        await Promise.all(deadIds.map(id => unlikePost(id)));
                        console.log("Đã dọn dẹp danh sách yêu thích.");
                    }
                    // -----------------------------

                } catch (error) {
                    console.error("Không thể tải danh sách tin đã thích:", error);
                }
            } else {
                setLikedPosts([]);
            }
            setLoading(false);
        };

        if (userProfile) { 
            fetchLikedPosts();
        } else {
            setLoading(false);
        }
    }, [userProfile]); // Chạy lại khi userProfile thay đổi

    if (loading) {
        return <div className={styles.container} style={{textAlign: 'center', padding: '50px'}}>Đang tải...</div>;
    }

    return (
        <div className={styles.container}>
            <h1 style={{marginBottom: '20px'}}>Tin đăng đã thích ({likedPosts.length})</h1>
            {likedPosts.length > 0 ? (
                <div className={styles.gridContainer}>
                    {likedPosts.map(post => (
                        <ProductCard key={post.id} product={post} />
                    ))}
                </div>
            ) : (
                <div style={{textAlign: 'center', padding: '50px', color: '#666'}}>
                    <p>Bạn chưa thích tin đăng nào.</p>
                    <p>Hãy thả tim cho những món đồ bạn quan tâm nhé!</p>
                </div>
            )}
        </div>
    );
};

export default LikedPostsPage;