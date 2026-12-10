import { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getPublicUserProfile } from '../services/userService';
import { collection, query, where, getDocs, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import styles from '../components/PublicProfile.module.css';
import ProductCard from '../components/ProductCard'; 
import { FaCalendarAlt, FaCheckCircle, FaMapMarkerAlt, FaShare, FaUserEdit, FaFlag, FaStar, FaCamera, FaTimes, FaInfoCircle } from 'react-icons/fa';
import { formatDate } from '../utils/formatters';
import defaultAvatar from '../assets/raovat24h_logo.png'; // Import ảnh mặc định
import NotFound from '../components/NotFound'; 
import { uploadImages } from '../services/cloudinaryService';
function PublicProfile() {
    const { userId } = useParams();
    const navigate = useNavigate();
    const { userProfile: loggedInUserProfile } = useAuth(); 

    const [profileData, setProfileData] = useState(null); 
    const [userPosts, setUserPosts] = useState([]);
    const [activeTab, setActiveTab] = useState('active');
    const [loading, setLoading] = useState(true);

    // State cho Đánh giá người dùng
    const [reviews, setReviews] = useState([]);
    const [reviewRating, setReviewRating] = useState(5);
    const [hoverRating, setHoverRating] = useState(0);
    const [reviewComment, setReviewComment] = useState('');
    const [reviewImageFile, setReviewImageFile] = useState(null);
    const [reviewImagePreview, setReviewImagePreview] = useState('');
    const [submittingReview, setSubmittingReview] = useState(false);
    const [canReview, setCanReview] = useState(false);

    // State cho Báo cáo người dùng
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [reportReason, setReportReason] = useState('');
    const [reportImageFile, setReportImageFile] = useState(null);
    const [reportImagePreview, setReportImagePreview] = useState('');
    const [submittingReport, setSubmittingReport] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                // Fetch profile
                const profile = await getPublicUserProfile(userId);
                if (!profile) {
                    // Không cần navigate('/404') nữa, cứ để profileData là null
                    // Component sẽ tự render NotFound
                    setLoading(false);
                    return; 
                }
                setProfileData(profile);

                // Fetch posts
                const postsQuery = query(
                    collection(db, 'products'),
                    where('authorId', '==', userId),
                    orderBy('createdAt', 'desc')
                );
                const querySnapshot = await getDocs(postsQuery);
                const posts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setUserPosts(posts);

                // Fetch reviews
                const reviewsQuery = query(
                    collection(db, 'user_reviews'),
                    where('reviewedUserId', '==', userId),
                    orderBy('createdAt', 'desc')
                );
                const reviewsSnapshot = await getDocs(reviewsQuery);
                const reviewsData = reviewsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setReviews(reviewsData);

                // Kiểm tra xem đã có giao dịch thành công (successful deal) nào giữa 2 người hay chưa
                if (loggedInUserProfile && loggedInUserProfile.uid !== userId) {
                    const q1 = query(
                        collection(db, 'successful_deals'),
                        where('buyerId', '==', loggedInUserProfile.uid),
                        where('sellerId', '==', userId)
                    );
                    const snap1 = await getDocs(q1);

                    const q2 = query(
                        collection(db, 'successful_deals'),
                        where('buyerId', '==', userId),
                        where('sellerId', '==', loggedInUserProfile.uid)
                    );
                    const snap2 = await getDocs(q2);

                    if (!snap1.empty || !snap2.empty) {
                        setCanReview(true);
                    } else {
                        setCanReview(false);
                    }
                } else {
                    setCanReview(false);
                }

            } catch (error) {
                console.error("Lỗi khi tải trang cá nhân:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [userId, navigate, loggedInUserProfile]);

    // Tính điểm trung bình đánh giá
    const avgRating = useMemo(() => {
        if (reviews.length === 0) return 0;
        const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
        return (sum / reviews.length).toFixed(1);
    }, [reviews]);

    // Kiểm tra xem người dùng hiện tại đã đánh giá chưa
    const hasReviewed = useMemo(() => {
        if (!loggedInUserProfile) return false;
        return reviews.some(r => r.authorId === loggedInUserProfile.uid);
    }, [reviews, loggedInUserProfile]);

    if (loading) return <div style={{textAlign: 'center', padding: '50px'}}>Đang tải hồ sơ...</div>;
    // --- SỬ DỤNG NOTFOUND Ở ĐÂY ---
    if (!profileData) {
        return (
            <NotFound 
                title="Người dùng không tồn tại" 
                message="Có vẻ như người dùng bạn đang tìm kiếm không còn tồn tại hoặc tài khoản đã bị khóa."
                linkText="Quay về trang chủ"
            />
        );
    }

    const isOwner = loggedInUserProfile?.uid === userId;
    const postsToShow = userPosts.filter(post => post.status === activeTab);
    const isVip = profileData.isVip || false; // Kiểm tra VIP

    // Xử lý chọn ảnh đánh giá
    const handleReviewImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setReviewImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setReviewImagePreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleRemoveReviewImage = () => {
        setReviewImageFile(null);
        setReviewImagePreview('');
    };

    // Gửi đánh giá lên Firestore
    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        if (!loggedInUserProfile) {
            alert("Vui lòng đăng nhập để đánh giá.");
            navigate('/login');
            return;
        }
        if (isOwner) {
            alert("Bạn không thể tự đánh giá chính mình.");
            return;
        }
        if (hasReviewed) {
            alert("Bạn đã đánh giá người dùng này rồi.");
            return;
        }

        setSubmittingReview(true);
        try {
            let imageUrl = '';
            if (reviewImageFile) {
                const urls = await uploadImages([reviewImageFile]);
                if (urls && urls.length > 0) {
                    imageUrl = urls[0];
                }
            }

            const reviewDoc = {
                reviewedUserId: userId,
                authorId: loggedInUserProfile.uid,
                authorName: loggedInUserProfile.displayName || 'Người dùng RaoVat24h',
                authorAvatar: loggedInUserProfile.avatarUrl || '',
                rating: reviewRating,
                comment: reviewComment,
                image: imageUrl,
                createdAt: serverTimestamp()
            };

            const docRef = await addDoc(collection(db, 'user_reviews'), reviewDoc);

            const newLocalReview = {
                id: docRef.id,
                ...reviewDoc,
                createdAt: { toDate: () => new Date() } // Hiển thị tạm thời trước khi load lại từ server
            };

            setReviews(prev => [newLocalReview, ...prev]);
            
            setReviewComment('');
            setReviewRating(5);
            setReviewImageFile(null);
            setReviewImagePreview('');
            alert("Đánh giá của bạn đã được đăng thành công!");
        } catch (error) {
            console.error("Lỗi khi gửi đánh giá:", error);
            alert("Đăng đánh giá thất bại. Vui lòng thử lại sau.");
        } finally {
            setSubmittingReview(false);
        }
    };

    // Xử lý chọn ảnh bằng chứng báo cáo
    const handleReportImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setReportImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setReportImagePreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleRemoveReportImage = () => {
        setReportImageFile(null);
        setReportImagePreview('');
    };

    // Gửi báo cáo lên Firestore
    const handleReportSubmit = async (e) => {
        e.preventDefault();
        if (!loggedInUserProfile) {
            alert("Vui lòng đăng nhập để thực hiện báo cáo.");
            navigate('/login');
            return;
        }
        if (!reportReason.trim()) {
            alert("Vui lòng nhập lý do báo cáo.");
            return;
        }

        setSubmittingReport(true);
        try {
            let imageUrl = '';
            if (reportImageFile) {
                const urls = await uploadImages([reportImageFile]);
                if (urls && urls.length > 0) {
                    imageUrl = urls[0];
                }
            }

            const reportDoc = {
                reportedUserId: userId,
                reportedUserName: profileData.displayName || 'Người dùng',
                reporterId: loggedInUserProfile.uid,
                reporterName: loggedInUserProfile.displayName || 'Người dùng ẩn danh',
                reason: reportReason,
                evidenceImage: imageUrl,
                createdAt: serverTimestamp(),
                status: 'pending'
            };

            await addDoc(collection(db, 'user_reports'), reportDoc);

            alert("Gửi báo cáo thành công. Chúng tôi sẽ xem xét vụ việc trong thời gian sớm nhất.");
            
            setReportReason('');
            setReportImageFile(null);
            setReportImagePreview('');
            setIsReportModalOpen(false);
        } catch (error) {
            console.error("Lỗi khi gửi báo cáo:", error);
            alert("Không thể gửi báo cáo. Vui lòng thử lại sau.");
        } finally {
            setSubmittingReport(false);
        }
    };

    return (
        <div className={styles.container}>
            {/* --- SIDEBAR: THÔNG TIN CÁ NHÂN --- */}
            <aside className={styles.sidebar}>
                <div className={styles.profileCard}>
                    {/* Ảnh bìa (Cover) */}
                    <div className={styles.coverPhoto}></div>
                    
                    {/* Avatar & VIP Badge */}
                    <div className={styles.avatarWrapper}>
                        <img 
                            src={profileData.avatarUrl || defaultAvatar} 
                            alt={profileData.displayName} 
                            className={styles.avatar} 
                            onError={(e) => e.target.src = defaultAvatar}
                        />
                        {/* Huy hiệu VIP nhỏ ở góc avatar */}
                        {isVip && (
                            <div className={styles.vipBadge} title="Thành viên VIP">
                                <FaStar size={10} /> VIP
                            </div>
                        )}
                    </div>

                    <div className={styles.infoSection}>
                        {/* Tên & Icon VIP lớn */}
                        <h1 className={styles.displayName}>
                            {profileData.displayName}
                            {isVip && <FaStar className={styles.vipIconLarge} title="Thành viên VIP" />}
                        </h1>
                        
                        {/* Đánh giá sao trung bình ở Sidebar */}
                        <div className={styles.rating} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', marginBottom: '20px' }}>
                            {avgRating > 0 ? (
                                <>
                                    <span style={{ color: '#ffba00', fontWeight: 'bold' }}>{avgRating}/5</span>
                                    <span style={{ color: '#ffba00' }}>
                                        {'★'.repeat(Math.round(avgRating)) + '☆'.repeat(5 - Math.round(avgRating))}
                                    </span>
                                    <span style={{ color: '#666', fontSize: '0.85rem' }}>({reviews.length})</span>
                                </>
                            ) : (
                                <span style={{ color: '#888', fontSize: '0.9rem' }}>Chưa có đánh giá</span>
                            )}
                        </div>
                        
                        <div className={styles.actionButtons}>
                            {isOwner ? (
                                <>
                                    <button className={styles.actionButtonPrimary}><FaShare /> Chia sẻ trang</button>
                                    <Link to="/trang-ca-nhan" className={styles.actionButtonSecondary}><FaUserEdit /> Chỉnh sửa hồ sơ</Link>
                                </>
                            ) : (
                                <>
                                    <button className={styles.actionButtonPrimary}><FaShare /> Chia sẻ trang</button>
                                    <button 
                                        className={styles.actionButtonSecondary}
                                        onClick={async () => {
                                            if (!loggedInUserProfile) {
                                                alert("Vui lòng đăng nhập để báo cáo người dùng.");
                                                navigate('/login');
                                            } else {
                                                try {
                                                    const q = query(
                                                        collection(db, 'user_reports'),
                                                        where('reporterId', '==', loggedInUserProfile.uid),
                                                        where('reportedUserId', '==', userId)
                                                    );
                                                    const querySnapshot = await getDocs(q);
                                                    if (!querySnapshot.empty) {
                                                        alert("Bạn đã báo cáo người dùng này trước đó rồi.");
                                                        return;
                                                    }
                                                    setIsReportModalOpen(true);
                                                } catch (error) {
                                                    console.error("Lỗi khi kiểm tra báo cáo người dùng:", error);
                                                    alert("Có lỗi xảy ra, vui lòng thử lại sau.");
                                                }
                                            }
                                        }}
                                    >
                                        <FaFlag /> Báo cáo người dùng
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    <div className={styles.divider}></div>

                    {/* Thông tin thêm */}
                    <ul className={styles.extraInfo}>
                        <li>
                            <FaCalendarAlt /> 
                            <span>Đã tham gia: {formatDate(profileData.createdAt)}</span>
                        </li>
                        <li>
                            <FaCheckCircle style={{color: '#28a745'}} /> 
                            <span>Đã xác thực: Email</span>
                        </li>
                        <li>
                            <FaMapMarkerAlt /> 
                            <span>Địa chỉ: {profileData.lastUsedAddress?.province || 'Chưa cập nhật'}</span>
                        </li>
                    </ul>
                </div>
            </aside>

            {/* --- MAIN CONTENT: DANH SÁCH TIN & ĐÁNH GIÁ --- */}
            <main className={styles.mainContent}>
                <div className={styles.tabNav}>
                    <button 
                        onClick={() => setActiveTab('active')} 
                        className={activeTab === 'active' ? styles.tabActive : ''}
                    >
                        Đang bán ({userPosts.filter(p => p.status === 'active').length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('sold')} 
                        className={activeTab === 'sold' ? styles.tabActive : ''}
                    >
                        Đã bán ({userPosts.filter(p => p.status === 'sold').length})
                    </button>
                    <button 
                        onClick={() => setActiveTab('reviews')} 
                        className={activeTab === 'reviews' ? styles.tabActive : ''}
                    >
                        Đánh giá ({reviews.length})
                    </button>
                </div>
                
                {activeTab !== 'reviews' ? (
                    <div className={styles.postGrid}>
                        {postsToShow.length > 0 ? (
                            postsToShow.map(post => <ProductCard key={post.id} product={post} />)
                        ) : (
                            <div className={styles.emptyState}>
                                <p>{isOwner ? 'Bạn' : 'Người dùng này'} chưa có tin đăng nào trong mục này.</p>
                                {isOwner && <Link to="/dang-tin" className={styles.postNowButton}>ĐĂNG TIN NGAY</Link>}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className={styles.reviewsSection}>
                        {/* Tổng quan điểm số */}
                        <div className={styles.reviewsSummary}>
                            <div className={styles.avgRatingBig}>{avgRating}</div>
                            <div className={styles.avgRatingDetails}>
                                <div className={styles.avgRatingStars}>
                                    {'★'.repeat(Math.round(avgRating)) + '☆'.repeat(5 - Math.round(avgRating))}
                                </div>
                                <div className={styles.avgRatingText}>Điểm đánh giá trung bình ({reviews.length} nhận xét)</div>
                            </div>
                        </div>

                        {/* Form viết đánh giá mới */}
                        {loggedInUserProfile && !isOwner && !hasReviewed && (
                            canReview ? (
                                <form onSubmit={handleReviewSubmit} className={styles.reviewForm}>
                                    <h3>Viết nhận xét cho {profileData.displayName}</h3>
                                    
                                    {/* Chọn số sao từ 1 đến 5 */}
                                    <div className={styles.starRatingInput}>
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <FaStar 
                                                key={star}
                                                className={`${styles.starInput} ${(hoverRating || reviewRating) >= star ? styles.starInputActive : ''}`}
                                                onClick={() => setReviewRating(star)}
                                                onMouseEnter={() => setHoverRating(star)}
                                                onMouseLeave={() => setHoverRating(0)}
                                            />
                                        ))}
                                    </div>

                                    {/* Bình luận */}
                                    <textarea
                                        className={styles.reviewTextarea}
                                        placeholder="Nhập nội dung nhận xét chi tiết về thái độ giao dịch, uy tín..."
                                        value={reviewComment}
                                        onChange={(e) => setReviewComment(e.target.value)}
                                        required
                                    />

                                    {/* Tải ảnh minh chứng */}
                                    <div className={styles.fileInputWrapper}>
                                        <label className={styles.fileInputLabel}>
                                            <FaCamera /> Đính kèm ảnh giao dịch
                                            <input 
                                                type="file" 
                                                accept="image/*" 
                                                onChange={handleReviewImageChange}
                                                className={styles.fileInput}
                                            />
                                        </label>
                                        {reviewImagePreview && (
                                            <div className={styles.imagePreviewWrapper}>
                                                <img src={reviewImagePreview} alt="Preview" className={styles.imagePreview} />
                                                <button 
                                                    type="button" 
                                                    onClick={handleRemoveReviewImage}
                                                    className={styles.removeImageBtn}
                                                >
                                                    <FaTimes />
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <button 
                                        type="submit" 
                                        className={styles.submitBtn}
                                        disabled={submittingReview}
                                    >
                                        {submittingReview ? 'Đang gửi...' : 'Đăng đánh giá'}
                                    </button>
                                </form>
                            ) : (
                                <div className={styles.warningAlert}>
                                    <FaInfoCircle className={styles.warningIcon} />
                                    <span>Chỉ những người đã giao dịch thành công mới được đánh giá người dùng này.</span>
                                </div>
                            )
                        )}

                        {/* Danh sách các review */}
                        <div className={styles.reviewList}>
                            {reviews.length > 0 ? (
                                reviews.map((rev) => (
                                    <div key={rev.id} className={styles.reviewCard}>
                                        <img 
                                            src={rev.authorAvatar || defaultAvatar} 
                                            alt={rev.authorName} 
                                            className={styles.reviewAuthorAvatar}
                                            onError={(e) => e.target.src = defaultAvatar}
                                        />
                                        <div className={styles.reviewContent}>
                                            <div className={styles.reviewHeaderInfo}>
                                                <Link to={`/user/${rev.authorId}`} className={styles.reviewAuthorName}>
                                                    {rev.authorName}
                                                </Link>
                                                <span className={styles.reviewDate}>
                                                    {rev.createdAt?.toDate ? formatDate(rev.createdAt.toDate()) : 'Vừa xong'}
                                                </span>
                                            </div>
                                            <div className={styles.reviewStars}>
                                                {'★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating)}
                                            </div>
                                            <p className={styles.reviewComment}>{rev.comment}</p>
                                            {rev.image && (
                                                <a href={rev.image} target="_blank" rel="noopener noreferrer">
                                                    <img src={rev.image} alt="Ảnh giao dịch" className={styles.attachedImage} />
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className={styles.emptyState}>
                                    <p>Chưa có đánh giá nào cho người dùng này.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </main>

            {/* Modal Báo cáo người dùng */}
            {isReportModalOpen && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <div className={styles.modalHeader}>
                            <h3>Báo cáo vi phạm: {profileData.displayName}</h3>
                            <button 
                                className={styles.closeModalBtn}
                                onClick={() => setIsReportModalOpen(false)}
                            >
                                <FaTimes />
                            </button>
                        </div>
                        <form onSubmit={handleReportSubmit}>
                            <div className={styles.modalBody}>
                                <label>Lý do báo cáo:</label>
                                <div className={styles.quickReasons}>
                                    {[
                                        "Lừa đảo",
                                        "Ngôn từ không chuẩn",
                                        "Tài khoản giả mạo",
                                        "Spam / Tin ảo",
                                        "Thái độ thô lỗ"
                                    ].map((reason) => (
                                        <button
                                            key={reason}
                                            type="button"
                                            className={styles.quickReasonBtn}
                                            onClick={() => setReportReason(reason)}
                                        >
                                            {reason}
                                        </button>
                                    ))}
                                </div>
                                <textarea 
                                    className={styles.reviewTextarea}
                                    placeholder="Mô tả cụ thể hành vi vi phạm (lừa đảo, ngôn từ không phù hợp, hàng giả...)"
                                    value={reportReason}
                                    onChange={(e) => setReportReason(e.target.value)}
                                    required
                                />

                                <label>Ảnh chụp làm bằng chứng (nếu có):</label>
                                <div className={styles.fileInputWrapper}>
                                    <label className={styles.fileInputLabel}>
                                        <FaCamera /> Chọn ảnh bằng chứng
                                        <input 
                                            type="file" 
                                            accept="image/*" 
                                            onChange={handleReportImageChange}
                                            className={styles.fileInput}
                                        />
                                    </label>
                                    {reportImagePreview && (
                                        <div className={styles.imagePreviewWrapper}>
                                            <img src={reportImagePreview} alt="Evidence Preview" className={styles.imagePreview} />
                                            <button 
                                                type="button" 
                                                onClick={handleRemoveReportImage}
                                                className={styles.removeImageBtn}
                                            >
                                                <FaTimes />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className={styles.modalFooter} style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                                <div className={styles.infoTooltipContainer} style={{ marginRight: 'auto' }}>
                                    <FaInfoCircle className={styles.infoIcon} />
                                    <span className={styles.tooltipText}>
                                        Nếu spam báo cáo hoặc báo cáo sai sự thật có thể ảnh hưởng đến hoạt động hiện tại của tài khoản, thao tác không thể hoàn lại.
                                    </span>
                                </div>
                                <button 
                                    type="button" 
                                    className={styles.btnCancel}
                                    onClick={() => setIsReportModalOpen(false)}
                                    disabled={submittingReport}
                                >
                                    Hủy
                                </button>
                                <button 
                                    type="submit" 
                                    className={styles.btnConfirm}
                                    disabled={submittingReport}
                                >
                                    {submittingReport ? 'Đang gửi...' : 'Gửi báo cáo'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default PublicProfile;