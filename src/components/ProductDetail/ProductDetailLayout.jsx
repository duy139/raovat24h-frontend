import React, { useState, useEffect, useRef } from 'react'; 
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { findOrCreateChatroom } from '../../services/chatService';
import { useCategories } from '../../contexts/CategoryContext';
import { formatRelativeTime } from '../../utils/formatters'; 
import { likePost, unlikePost } from '../../services/userService'; 
import { trackingService } from '../../services/trackingService';
import { db } from '../../firebase/config';
import { collection, addDoc, serverTimestamp, doc, updateDoc, increment, query, where, getDocs } from 'firebase/firestore';
import { uploadImages } from '../../services/cloudinaryService';

import { 
    getCommentsByPostId, 
    addComment, 
    updateComment,
    deleteComment
} from '../../services/commentService'; 

import { 
    FaRegHeart, 
    FaHeart, 
    FaFlag, 
    FaLocationDot, 
    FaRegClock,
    FaPhone,
    FaRegCommentDots,
    FaChevronRight,
    FaRegComment,
    FaArrowRight,
    FaStar
} from 'react-icons/fa6'; // Dành cho các icon của Font Awesome 6

// Icon FaEllipsisV, FaPen, FaTrash thường thuộc về Font Awesome 5 (fa)
import { FaEllipsisV, FaPen, FaTrash, FaCamera, FaTimes, FaInfoCircle } from 'react-icons/fa';

import styles from './ProductDetail.module.css';
import ImageCarousel from './ImageCarousel';
import SimilarProducts from './SimilarProducts';
import defaultAvatar from '../../assets/raovat24h_logo.png';

const formatUpdateStatus = (timestamp) => {
    if (!timestamp) return 'Vừa đăng';
    const relativeTime = formatRelativeTime(timestamp);
    return `Cập nhật ${relativeTime}`;
};

const formatAddress = (product) => {
    const addressParts = [product.ward, product.district, product.province];
    return addressParts.filter(Boolean).join(', ');
};

// =================================================================
// 1. PhoneNumberButton
// =================================================================
const PhoneNumberButton = ({ author, isPreview, currentUser, productId }) => {
    const [isPhoneVisible, setIsPhoneVisible] = useState(false);
    const navigate = useNavigate();

    if (!author.phoneNumber) return (
        <button className={styles.phoneButtonBox} disabled>
            <FaPhone /> Chưa có SĐT
        </button>
    );

    const handlePhoneClick = () => {
        if (isPreview) return;
        if (!currentUser) {
            alert("Vui lòng đăng nhập để xem số điện thoại.");
            navigate('/login');
            return;
        }
        trackingService.logEvent('click_contact', {
            productId: productId,
            contactType: 'phone',
            sellerId: author.id
        });
        setIsPhoneVisible(true);
    };

    const phoneDisplay = isPhoneVisible 
        ? author.phoneNumber 
        : author.phoneNumber.slice(0, -5) + '*****';

    const phoneContent = isPhoneVisible 
        ? <a href={`tel:${author.phoneNumber}`} className={styles.fullPhoneIcon} onClick={(e) => e.stopPropagation()}>
              <FaPhone /> {phoneDisplay}
          </a>
        : <div className={styles.hiddenPhoneContent}>
              <FaPhone /> Hiện số {phoneDisplay}
          </div>;

    return (
        <button
            className={styles.phoneButtonBox}
            onClick={isPhoneVisible ? undefined : handlePhoneClick}
            disabled={isPreview}
        >
            {phoneContent}
        </button>
    );
};

// =================================================================
// 2. AuthorInfo (Giữ nguyên)
// =================================================================
const AuthorInfo = ({ author }) => {
    const [avatarSrc, setAvatarSrc] = useState(author.avatarUrl || defaultAvatar);

    useEffect(() => {
        setAvatarSrc(author.avatarUrl || defaultAvatar);
    }, [author.avatarUrl]);

    return (
        <div className={styles.authorBox}>
            <Link to={`/user/${author.id}`} className={styles.authorLink}>
                <img 
                    src={avatarSrc} 
                    alt={author.displayName} 
                    className={styles.authorAvatar} 
                    onError={() => setAvatarSrc(defaultAvatar)}
                />
                <div className={styles.authorText}>
                    <p className={styles.authorName}>{author.displayName}</p>
                </div>
                <FaChevronRight />
            </Link>
        </div>
    );
};

// =================================================================
// 3. ProductSpecs (Giữ nguyên)
// =================================================================
const ProductSpecs = ({ product }) => {
    const { categories } = useCategories();
    
    const categoryConfig = categories.find(cat => cat.value === product.category);
    if (!categoryConfig || !categoryConfig.specificFields) {
        return null;
    }
    
    return (
        <div className={styles.specBox}>
            <h2 className={styles.sectionTitle}>Thông tin chi tiết</h2>
            {categoryConfig.specificFields.map(field => {
                if (field.name === 'description') {
                    return null;
                }
                const value = product[field.name];
                if (value) {
                    return (
                        <div key={field.name} className={styles.specItem}>
                            <span>{field.label}</span>
                            <strong>{value}</strong>
                        </div>
                    );
                }
                return null;
            })}
        </div>
    );
};

const CommentItem = ({ comment, currentUser, onUpdate, onDelete }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editContent, setEditContent] = useState(comment.content);
    const [showMenu, setShowMenu] = useState(false);
    const menuRef = useRef(null);

    // Xử lý click outside để đóng menu
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setShowMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSaveEdit = async () => {
        if (editContent.trim() === comment.content || editContent.trim() === '') {
            setIsEditing(false);
            return;
        }
        try {
            await onUpdate(comment.id, editContent.trim());
            setIsEditing(false);
            setShowMenu(false);
        } catch (error) {
            alert("Sửa thất bại");
        }
    };

    const handleDeleteClick = async () => {
        if (window.confirm("Bạn có chắc muốn xóa bình luận này?")) {
            try {
                await onDelete(comment.id);
            } catch (error) {
                alert("Xóa thất bại");
            }
        }
    };

    const isOwner = currentUser && currentUser.uid === comment.userId;

    return (
        <div className={styles.commentItem}>
            <Link to={`/user/${comment.userId}`}>
                <img 
                    src={comment.userAvatarUrl || defaultAvatar} 
                    alt={comment.userDisplayName} 
                    className={styles.commentUserAvatar} 
                    onError={(e) => e.target.src = defaultAvatar}
                />
            </Link>
            
            <div className={styles.commentContentWrapper}>
                <div className={styles.commentContent}>
                    <div className={styles.commentHeader}>
                        <Link to={`/user/${comment.userId}`} className={styles.commentUserName}>
                            {comment.userDisplayName}
                        </Link>
                        <span className={styles.commentTime}>
                            {formatRelativeTime(comment.createdAt)}
                            {comment.isEdited && <span className={styles.editedTag}> (đã chỉnh sửa)</span>}
                        </span>
                    </div>

                    {/* LOGIC HIỂN THỊ NỘI DUNG HOẶC INPUT SỬA */}
                    {isEditing ? (
                        <div className={styles.editBox}>
                            <input 
                                type="text" 
                                className={styles.editInput}
                                value={editContent} 
                                onChange={(e) => setEditContent(e.target.value)}
                                autoFocus
                                onKeyPress={(e) => e.key === 'Enter' && handleSaveEdit()}
                            />
                            <div className={styles.editActions}>
                                <button onClick={() => setIsEditing(false)} className={styles.cancelEditBtn}>Hủy</button>
                                <button onClick={handleSaveEdit} className={styles.saveEditBtn} disabled={!editContent.trim()}>Lưu</button>
                            </div>
                        </div>
                    ) : (
                        <p className={`${styles.commentText} ${comment.isDeleted ? styles.deletedText : ''}`}>
                            {comment.isDeleted ? "[Bình luận đã bị xóa]" : comment.content}
                        </p>
                    )}
                </div>

                {/* MENU 3 CHẤM (Chỉ hiện nếu là chủ sở hữu, chưa bị xóa, và không đang sửa) */}
                {isOwner && !comment.isDeleted && !isEditing && (
                    <div className={styles.menuWrapper} ref={menuRef}>
                        <button className={styles.menuTrigger} onClick={() => setShowMenu(!showMenu)}>
                            <FaEllipsisV size={12}/>
                        </button>
                        {showMenu && (
                            <div className={styles.optionsMenu}>
                                <button onClick={() => { setIsEditing(true); setShowMenu(false); }}>
                                    <FaPen size={12} /> Chỉnh sửa
                                </button>
                                <button onClick={handleDeleteClick} className={styles.deleteOption}>
                                    <FaTrash size={12} /> Xóa
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

const CommentCard = ({ postId, currentUser, userProfile }) => {
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchComments = async () => {
            if (postId) {
                const data = await getCommentsByPostId(postId);
                setComments(data);
            }
        };
        fetchComments();
    }, [postId]);

    const handleSendComment = async () => {
        if (!currentUser) return alert("Vui lòng đăng nhập.");
        if (!newComment.trim()) return;

        setLoading(true);
        try {
            // Service addComment tự động thêm các thông tin userDisplayName, userAvatarUrl, isEdited: false...
            const addedComment = await addComment(postId, newComment.trim()); 
            trackingService.logEvent('comment_product', {
                productId: postId,
                commentId: addedComment.id
            });
            setComments([addedComment, ...comments]);
            setNewComment('');
        } catch (error) {
            alert("Gửi thất bại.");
        } finally {
            setLoading(false);
        }
    };

    // Hàm cập nhật state khi sửa
    const handleUpdateCommentState = async (commentId, newContent) => {
        // Gọi API sửa
        const updated = await updateComment(commentId, newContent);
        // Cập nhật state cục bộ
        setComments(comments.map(c => c.id === commentId ? updated : c));
        return updated;
    };

    // Hàm cập nhật state khi xóa (thay thế content bằng [Bình luận đã bị xóa] và set isDeleted: true)
    const handleDeleteCommentState = async (commentId) => {
        // Gọi API xóa
        const deleted = await deleteComment(commentId);
        // Cập nhật state cục bộ
        setComments(comments.map(c => c.id === commentId ? deleted : c));
        return deleted;
    };

    const myAvatar = userProfile?.avatarUrl || defaultAvatar;

    return (
        <div className={styles.commentCard}>
            <h2 className={styles.sectionTitle}>Bình luận ({comments.length})</h2>
            
            <div className={styles.commentInputBox}>
               <img src={myAvatar} alt="Me" className={styles.commentAvatar} onError={(e) => e.target.src = defaultAvatar} />
                <input 
                    type="text" 
                    placeholder={currentUser ? "Viết bình luận..." : "Đăng nhập để bình luận"} 
                    className={styles.commentInput}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendComment()}
                    disabled={!currentUser || loading}
                />
                <button 
                    className={styles.sendCommentBtn} 
                    onClick={handleSendComment}
                    disabled={!currentUser || loading || !newComment.trim()}
                >
                    <FaArrowRight />
                </button>
            </div>

            <div className={styles.commentList}>
                {comments.length > 0 ? (
                    comments.map(comment => (
                        <CommentItem 
                            key={comment.id} 
                            comment={comment} 
                            currentUser={currentUser}
                            onUpdate={handleUpdateCommentState}
                            onDelete={handleDeleteCommentState}
                        />
                    ))
                ) : (
                    <div className={styles.noComment}>
                        <FaRegComment className={styles.commentIcon} />
                        <p>Chưa có bình luận nào.</p>
                        <p>Hãy là người đầu tiên bình luận về sản phẩm này.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

function ProductDetailLayout({ product, isPreview = false }) {
    const navigate = useNavigate();
    const { userProfile, currentUser } = useAuth();
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
    
    // State cho Báo cáo tin đăng
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [reportReason, setReportReason] = useState('');
    const [reportImageFile, setReportImageFile] = useState(null);
    const [reportImagePreview, setReportImagePreview] = useState('');
    const [submittingReport, setSubmittingReport] = useState(false);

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

    const handleReportSubmit = async (e) => {
        e.preventDefault();
        if (!currentUser) {
            alert("Vui lòng đăng nhập để báo cáo tin đăng.");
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
                reportedPostId: product.id,
                reportedPostName: product.name,
                reportedPostAuthorId: product.authorId,
                reportedPostAuthorName: product.authorDisplayName || 'Người bán',
                reporterId: userProfile.uid,
                reporterName: userProfile.displayName || 'Người dùng ẩn danh',
                reason: reportReason,
                evidenceImage: imageUrl,
                createdAt: serverTimestamp(),
                status: 'pending'
            };

            // 1. Ghi nhận báo cáo vào post_reports
            await addDoc(collection(db, 'post_reports'), reportDoc);

            // 2. Tăng trường reportCount của tin đăng trên Firestore
            const postRef = doc(db, 'products', product.id);
            await updateDoc(postRef, {
                reportCount: increment(1)
            });

            alert("Gửi báo cáo thành công. Chúng tôi sẽ xem xét tin đăng này trong thời gian sớm nhất.");
            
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
    
    // --- LOGIC THÍCH (Giữ nguyên) ---
    const initialLikedState = userProfile?.likedPosts?.includes(product.id) || false;
    const [isLiked, setIsLiked] = useState(initialLikedState);
    const [isProcessingLike, setIsProcessingLike] = useState(false);

    useEffect(() => {
        setIsLiked(userProfile?.likedPosts?.includes(product.id) || false);
    }, [userProfile, product.id]);

    // --- TRACKING VIEW PRODUCT ---
    useEffect(() => {
        if (product && product.id && !isPreview) {
            trackingService.logEvent('view_product', {
                productId: product.id,
                name: product.name,
                category: product.category,
                subcategory: product.subcategory || null,
                price: product.price,
                province: product.province || null,
                authorId: product.authorId
            });
        }
    }, [product.id, isPreview]);

    const handleToggleLike = async () => {
        if (isPreview) return;

        if (!currentUser) {
            alert("Vui lòng đăng nhập để thích tin này.");
            return navigate('/login');
        }

        if (isProcessingLike) return; 
        setIsProcessingLike(true);

        try {
            if (isLiked) {
                await unlikePost(product.id);
                trackingService.logEvent('unlike_product', {
                    productId: product.id,
                    name: product.name,
                    category: product.category,
                    price: product.price
                });
            } else {
                await likePost(product.id);
                trackingService.logEvent('like_product', {
                    productId: product.id,
                    name: product.name,
                    category: product.category,
                    price: product.price
                });
            }
            setIsLiked(!isLiked); 
        } catch (error) {
            console.error("Lỗi khi thích/bỏ thích:", error);
            alert("Đã có lỗi xảy ra. Vui lòng thử lại.");
        } finally {
            setIsProcessingLike(false);
        }
    };


    const TRUNCATE_LENGTH = 300;
    const isLongDescription = product.description && product.description.length > TRUNCATE_LENGTH;
    const descriptionText = (isDescriptionExpanded || !isLongDescription)
        ? product.description
        : `${product.description.substring(0, TRUNCATE_LENGTH)}...`;

    const authorData = {
        id: product.authorId,
        displayName: product.authorDisplayName,
        avatarUrl: product.authorAvatarUrl,
        phoneNumber: product.authorPhoneNumber,
    };


    const handleStartChat = async () => {
        if (isPreview) return;

        if (!userProfile) {
            alert("Bạn cần đăng nhập để chat!");
            return navigate('/login');
        }
        if (userProfile.uid === product.authorId) {
            return alert("Bạn không thể tự chat với chính mình.");
        }

        try {
            trackingService.logEvent('click_contact', {
                productId: product.id,
                contactType: 'chat',
                sellerId: product.authorId
            });
            const chatroomId = await findOrCreateChatroom(userProfile.uid, product.authorId, product.id);
            navigate(`/tin-nhan/${chatroomId}`);
        } catch (error) {
            console.error("Lỗi khi bắt đầu chat:", error);
            alert("Không thể bắt đầu cuộc trò chuyện. Vui lòng thử lại.");
        }
    };
    
    const lastUpdateDate = product.updatedAt || product.createdAt;
    
    // --- CHECK TIN BOOTSED ---
    const isBoosted = product.postType === 'boosted';

    const getDaysSinceCreated = () => {
        if (!product.createdAt) return 0;
        let createdDate = null;
        if (product.createdAt.toDate) {
            createdDate = product.createdAt.toDate();
        } else if (product.createdAt._seconds) {
            createdDate = new Date(product.createdAt._seconds * 1000);
        } else if (product.createdAt.seconds) {
            createdDate = new Date(product.createdAt.seconds * 1000);
        } else {
            createdDate = new Date(product.createdAt);
        }
        
        if (isNaN(createdDate.getTime())) return 0;
        
        const now = new Date();
        const diffTime = now.getTime() - createdDate.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    };
    const daysSinceCreated = getDaysSinceCreated();
    const isOldPost = daysSinceCreated > 60;

    return (
        <div className={styles.container}>
            {isOldPost && (
                <div style={{
                    backgroundColor: '#fff3cd',
                    border: '1px solid #ffeeba',
                    color: '#856404',
                    padding: '12px 16px',
                    borderRadius: '8px',
                    marginBottom: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '0.9rem',
                    lineHeight: '1.5'
                }}>
                    <FaInfoCircle size={20} style={{ color: '#856404', flexShrink: 0 }} />
                    <div>
                        <strong>Lưu ý:</strong> Tin đăng này đã được đăng hơn 60 ngày. Vui lòng cẩn thận khi giao dịch và kiểm tra kỹ thông tin sản phẩm trước khi chuyển khoản hoặc đặt cọc.
                    </div>
                </div>
            )}
            <div className={styles.mainGrid}>
                
                {/* --- CỘT TRÁI --- */}
                <div className={styles.leftColumn}>
                    <ImageCarousel imageUrls={product.imageUrls} productName={product.name} />
                    
                    <div className={styles.detailSection}>
                        <h2 className={styles.sectionTitle}>Mô tả chi tiết</h2>
                        <div className={styles.descriptionWrapper}>
                            <p className={styles.description}>{descriptionText}</p>
                            {isLongDescription && (
                                <button onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)} className={styles.toggleDescBtn}>
                                    {isDescriptionExpanded ? 'Thu gọn' : 'Xem thêm'}
                                </button>
                            )}
                        </div>
                    </div>
                    
                    <div className={styles.detailSection}>
                           <ProductSpecs product={product} /> 
                    </div>
                </div>

                {/* --- CỘT PHẢI --- */}
                <div className={styles.rightColumn}>
                    
                    {/* --- Card: Tên, Giá, Action --- */}
                    <div className={styles.productInfoCard}>
                        <div className={styles.nameAndActions}>
                            <div style={{flex: 1}}>
                                {/* --- TAG TIN NỔI BẬT --- */}
                                {isBoosted && (
                                    <span className={styles.boostedLabel}>
                                        <FaStar size={12} style={{marginRight: 4}}/> 
                                        Tin Nổi Bật
                                    </span>
                                )}
                                <h1 className={styles.productName} style={{marginTop: isBoosted ? 8 : 0}}>
                                    {product.name}
                                </h1>
                            </div>
                            
                            <div className={styles.actionIcons}>
                                <button 
                                    className={styles.iconButton} 
                                    onClick={handleToggleLike} 
                                    disabled={isPreview || isProcessingLike}
                                    title={isLiked ? "Bỏ thích" : "Thêm vào danh sách yêu thích"}
                                >
                                    {isLiked ? <FaHeart style={{ color: '#ef4444' }} /> : <FaRegHeart />}
                                </button>
                                <button 
                                    className={styles.iconButton} 
                                    disabled={isPreview}
                                    onClick={async () => {
                                        if (!currentUser) {
                                            alert("Vui lòng đăng nhập để báo cáo tin đăng.");
                                            navigate('/login');
                                        } else if (userProfile?.uid === product.authorId) {
                                            alert("Bạn không thể tự báo cáo tin đăng của chính mình.");
                                        } else {
                                            try {
                                                const q = query(
                                                    collection(db, 'post_reports'),
                                                    where('reporterId', '==', userProfile.uid),
                                                    where('reportedPostId', '==', product.id)
                                                );
                                                const querySnapshot = await getDocs(q);
                                                if (!querySnapshot.empty) {
                                                    alert("Bạn đã báo cáo tin đăng này trước đó rồi.");
                                                    return;
                                                }
                                                setIsReportModalOpen(true);
                                            } catch (error) {
                                                console.error("Lỗi khi kiểm tra báo cáo:", error);
                                                alert("Có lỗi xảy ra, vui lòng thử lại sau.");
                                            }
                                        }
                                    }}
                                    title="Báo cáo tin đăng vi phạm"
                                >
                                    <FaFlag />
                                </button>
                            </div>
                        </div>
                        
                        {/* GIÁ VÀ THÔNG SỐ */}
                        <div className={styles.priceAndMeta}>
                            <p className={styles.conditionStatus}>
                                {product.condition || 'Mới'} | {product.warranty || 'Không bảo hành'}
                            </p>
                            <h2 className={styles.price}>{product.price ? product.price.toLocaleString() : 'Thỏa thuận'} đ</h2>
                            <div className={styles.metaInfo}>
                                <FaLocationDot />
                                <span className={styles.addressText}>{formatAddress(product)}</span>
                            </div>
                            <div className={styles.metaInfo}>
                                <FaRegClock />
                                <span className={styles.updateTime}>{formatUpdateStatus(lastUpdateDate)}</span>
                            </div>
                        </div>

                        {/* NÚT CHAT ... */}
                        <div className={styles.actionButtons}>
                            <PhoneNumberButton author={authorData} isPreview={isPreview} currentUser={currentUser} productId={product.id} />
                            <button onClick={handleStartChat} className={styles.chatButton} disabled={isPreview}>
                                <FaRegCommentDots /> Chat
                            </button>
                        </div>
                    </div>
                    
                    <div className={styles.authorInfoCard}>
                        <AuthorInfo author={authorData} />
                    </div>
                    
                    {/* TRUYỀN PROPS CHO COMMENT CARD */}
                    <CommentCard 
                        postId={product.id} 
                        currentUser={currentUser}
                        userProfile={userProfile}
                    />

                </div>
            </div>

            {!isPreview && <SimilarProducts category={product.category} currentProductId={product.id} />}

            {/* Modal Báo cáo tin đăng vi phạm */}
            {isReportModalOpen && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <div className={styles.modalHeader}>
                            <h3>Báo cáo tin đăng: {product.name}</h3>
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
                                        "Lừa đảo, giả mạo",
                                        "Hàng giả, hàng nhái",
                                        "Sản phẩm cấm kinh doanh",
                                        "Tin đăng trùng lặp, tin ảo",
                                        "Thông tin không đúng thực tế"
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
                                    placeholder="Mô tả cụ thể hành vi vi phạm của tin đăng này..."
                                    value={reportReason}
                                    onChange={(e) => setReportReason(e.target.value)}
                                    required
                                />

                                <label>Ảnh chụp bằng chứng vi phạm (nếu có):</label>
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

export default ProductDetailLayout;