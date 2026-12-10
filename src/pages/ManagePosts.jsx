// src/pages/ManagePosts.jsx

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase/config';
import { collection, query, where, getDocs, orderBy, doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { Link, useNavigate } from 'react-router-dom';
import styles from '../components/ManagePosts.module.css'; 
import { IoSearch } from 'react-icons/io5';
import defaultAvatar from '../assets/raovat24h_logo.png';
import { useConfig } from '../contexts/ConfigContext';
import { createPaymentSession } from '../services/paymentService';
import { clearEditStatus } from '../services/postService';

const TABS = [
    { label: 'Đang hiển thị', status: 'active' },
    { label: 'Chờ thanh toán', status: 'pending_payment' },
    { label: 'Tin nháp', status: 'draft' },
    { label: 'Đã ẩn', status: 'archived' },
    { label: 'Đã bán', status: 'sold' },
    { label: 'Chờ duyệt', status: 'pending_review' },
    { label: 'Bị từ chối', status: 'rejected' },
];

// Component Modal Ẩn tin riêng biệt
const HidePostModal = ({ isOpen, onClose, onConfirmHide, postName }) => {
    if (!isOpen) return null;

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
                <h3 className={styles.modalTitle}>Bạn muốn ẩn tin "{postName}" vì lý do gì?</h3>
                <p className={styles.modalSubtitle}>Thông tin này giúp chúng tôi cải thiện dịch vụ và đề xuất tốt hơn.</p>
                
                <div className={styles.modalActions}>
                    <button 
                        onClick={() => onConfirmHide('sold')} 
                        className={`${styles.modalButton} ${styles.soldButton}`}
                    >
                        ĐÃ BÁN ĐƯỢC
                        <span className={styles.modalReason}> (Tin sẽ chuyển sang trạng thái "Đã bán")</span>
                    </button>
                    <button 
                        onClick={() => onConfirmHide('archived')} 
                        className={`${styles.modalButton} ${styles.archiveButton}`}
                    >
                        TẠM THỜI KHÔNG BÁN
                        <span className={styles.modalReason}> (Tin sẽ chuyển sang trạng thái "Đã ẩn")</span>
                    </button>
                </div>

                <button onClick={onClose} className={styles.modalCloseButton}>Đóng</button>
            </div>
        </div>
    );
};


function ManagePosts() {
    const { userProfile } = useAuth();
    const navigate = useNavigate();
    const [allPosts, setAllPosts] = useState([]);
    const [activeTab, setActiveTab] = useState('active');
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPost, setSelectedPost] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const config = useConfig();

    // --- LOGIC FETCH DỮ LIỆU ---
    useEffect(() => {
        if (!userProfile) return;
        const fetchMyPosts = async () => {
            setLoading(true);
            try {
                const postsRef = collection(db, 'products');
                const q = query(postsRef, where("authorId", "==", userProfile.uid), orderBy("createdAt", "desc"));
                const querySnapshot = await getDocs(q);
                const posts = querySnapshot.docs.map(doc => ({ 
                    id: doc.id, 
                    ...doc.data(), 
                    createdAt: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date(),
                }));
                setAllPosts(posts);
            } catch (error) {
                console.error("Lỗi khi lấy tin đăng của bạn:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchMyPosts();
    }, [userProfile]);

    // --- LOGIC LỌC TIN THEO TAB VÀ TÌM KIẾM ---
    // Thêm 'pending_edit_review' vào activeTab để hiển thị đúng
    const filteredPosts = useMemo(() => {
        const statusesToFilter = ['pending_review', 'pending_edit_review'].includes(activeTab) 
            ? ['pending_review', 'pending_edit_review'] 
            : [activeTab];

        return allPosts
            .filter(post => statusesToFilter.includes(post.status))
            .filter(post => post.name?.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [allPosts, activeTab, searchTerm]);
    
    // --- CÁC HÀM XỬ LÝ HÀNH ĐỘNG ---
    const updatePostInState = (postId, updates) => {
        setAllPosts(allPosts.map(p => p.id === postId ? { ...p, ...updates } : p));
    };

    const removePostFromState = (postId) => {
        setAllPosts(allPosts.filter(p => p.id !== postId));
    };

    const handleOpenHideModal = (post) => { 
        setSelectedPost(post); 
        setIsModalOpen(true); 
    };

    const handleConfirmHide = async (reason) => {
        if (!selectedPost) return;
        const newStatus = reason === 'sold' ? 'sold' : 'archived';
        try {
            await updateDoc(doc(db, 'products', selectedPost.id), { status: newStatus, updatedAt: serverTimestamp() });
            updatePostInState(selectedPost.id, { status: newStatus });
            setIsModalOpen(false);
            alert(`Tin đã được chuyển sang trạng thái "${newStatus === 'sold' ? 'Đã bán' : 'Đã ẩn'}".`);
        } catch (error) { 
            console.error("Lỗi khi ẩn tin:", error); 
            alert("Lỗi khi cập nhật trạng thái tin.");
        }
    };

    const handleRelist = async (postId) => {
        if (window.confirm("Bạn có muốn đăng lại tin này không? Tin sẽ được đẩy lên đầu trang.")) {
            try {
                await updateDoc(doc(db, 'products', postId), { 
                    status: 'active', // Đăng lại luôn
                    createdAt: serverTimestamp(), // Đẩy lên đầu bằng cách cập nhật createdAt
                    updatedAt: serverTimestamp() 
                });
                updatePostInState(postId, { status: 'active' });
            } catch (error) { console.error("Lỗi khi đăng lại tin:", error); }
        }
    };

    const handleDelete = async (postId) => {
        if (window.confirm("BẠN CÓ CHẮC MUỐN XÓA VĨNH VIỄN TIN NÀY KHÔNG?")) {
            try {
                await deleteDoc(doc(db, 'products', postId));
                removePostFromState(postId);
            } catch (error) { console.error("Lỗi khi xóa tin:", error); }
        }
    };

   const handlePayment = async (post) => {
        if (!post) return;
        
        try {
            const { sessionId } = await createPaymentSession('boost_post', post.id, null);
            
            navigate(`/thanh-toan/${sessionId}`);
        } catch (error) {
            console.error("Lỗi khi tạo phiên thanh toán:", error);
            alert("Không thể bắt đầu thanh toán. Vui lòng thử lại.");
        }
    };
    
    // --- HÀM "HỒI SINH" TIN NHÁP HOẶC TIN CHỜ THANH TOÁN ---
    const handleContinueDraft = (draftPost) => {
        // Chuẩn bị dữ liệu để lưu vào sessionStorage
        const draftData = {
             ...draftPost,
             // Đảm bảo createdAt là Date object cho việc sửa chữa
             createdAt: draftPost.createdAt instanceof Date ? draftPost.createdAt : new Date(), 
        };
        // Lưu dữ liệu vào sessionStorage
        sessionStorage.setItem('draftDataToEdit', JSON.stringify(draftData));
        // Điều hướng đến trang ĐĂNG TIN, có thể dùng ID để xử lý update thay vì add mới
        navigate(`/dang-tin`); 
    };

    const handleClearEditStatus = async (postId) => {
        try {
            await clearEditStatus(postId);
            // Cập nhật state local để ẩn thông báo cảnh báo
            setAllPosts(prevPosts => prevPosts.map(p => 
                p.id === postId ? { ...p, editStatus: null, editRejectReason: null } : p
            ));
        } catch (error) {
            console.error("Lỗi khi xóa trạng thái từ chối sửa:", error);
            alert("Không thể xóa trạng thái cảnh báo.");
        }
    };

    const handleInternalPreview = (post) => {
        const previewData = {
            ...post,
            createdAt: post.createdAt instanceof Date ? post.createdAt : new Date(), 
        };
        sessionStorage.setItem('postPreviewData', JSON.stringify(previewData));
        window.open('/xem-truoc', '_blank');
    };
    
    // --- BỘ NÃO RENDER NÚT BẤM MỚI ---
    const renderActions = (post) => {
        switch (post.status) {
            case 'active':
                return (
                    <>
                        <button onClick={() => navigate(`/sua-tin/${post.id}`)} className={`${styles.actionButton} ${styles.editButton}`}>Sửa</button>
                        <button onClick={() => handleOpenHideModal(post)} className={`${styles.actionButton} ${styles.hideButton}`}>Ẩn tin</button>
                    </>
                );
            case 'draft':
                return (
                    <>
                        <button onClick={() => handleContinueDraft(post)} className={`${styles.actionButton} ${styles.editButton}`}>Tiếp tục soạn</button>
                        <button onClick={() => handleDelete(post.id)} className={`${styles.actionButton} ${styles.deleteButton}`}>Xóa nháp</button>
                    </>
                );
            case 'pending_payment':
            return (
                <>
                    <button onClick={() => handlePayment(post)} className={`${styles.actionButton} ${styles.paymentButton}`}>Thanh toán</button>
                    <button onClick={() => handleDelete(post.id)} className={`${styles.actionButton} ${styles.deleteButton}`}>Hủy & Xóa</button>
                </>
            );
            case 'archived':
                return (
                    <>
                        <button onClick={() => handleRelist(post.id)} className={`${styles.actionButton} ${styles.relistButton}`}>Đăng lại</button>
                        <button onClick={() => handleDelete(post.id)} className={`${styles.actionButton} ${styles.deleteButton}`}>Xóa</button>
                    </>
                );
            case 'sold':
                return <span className={styles.soldTag}>ĐÃ BÁN</span>;
            case 'pending_review':
            case 'pending_edit_review': // Chung giao diện: không cho sửa, chỉ chờ duyệt
                return (
                    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '5px'}}>
                        <span className={styles.pendingTag}>ĐANG CHỜ DUYỆT</span>
                        <button onClick={() => handleInternalPreview(post)} className={`${styles.actionButton} ${styles.previewButton}`}>Xem trước</button>
                    </div>
                );
            case 'rejected':
                return (
                    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '5px'}}>
                        <button onClick={() => navigate(`/sua-tin/${post.id}`)} className={`${styles.actionButton} ${styles.editButton}`}>Sửa & Đăng lại</button>
                        <button onClick={() => handleDelete(post.id)} className={`${styles.actionButton} ${styles.deleteButton}`}>Xóa tin</button>
                    </div>
                );
            default:
                return null;
        }
    };
    
    const getStatusStyle = (status) => {
        switch (status) {
            case 'active': return { color: '#28a745', fontWeight: 'bold' };
            case 'sold': return { color: '#dc3545', fontWeight: 'bold' };
            case 'archived': return { color: '#6c757d' };
            case 'draft': return { color: '#ffc107' };
            case 'pending_review': 
            case 'pending_edit_review': return { color: '#17a2b8' }; // Gộp chung màu chờ duyệt
            case 'pending_payment': return { color: '#fd7e14' };
            case 'rejected': return { color: '#dc3545', fontWeight: 'bold' };
            default: return { color: '#6c757d' };
        }
    };
    
    // Thêm logic gộp chung trạng thái pending_review và pending_edit_review
    const getTabLabel = (status) => {
        if (status === 'pending_edit_review') return 'Chờ duyệt';
        return TABS.find(t => t.status === status)?.label.toUpperCase() || status.toUpperCase();
    };

    if (loading) return <div style={{textAlign: 'center', padding: '50px'}}>Đang tải dữ liệu...</div>;
    if (!userProfile) return <div style={{textAlign: 'center', padding: '50px'}}>Vui lòng đăng nhập để xem trang này.</div>;


    return (
    <>
        <HidePostModal 
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onConfirmHide={handleConfirmHide}
            postName={selectedPost?.name || 'tin này'}
        />
        <div className={styles.pageContainer}>
            

            <div className={styles.header}>
                <p className={styles.breadcrumb}><Link to="/">Trang chủ</Link> <span>›</span> Quản lý tin</p>
                <div className={styles.topSection}>
                    
                    <div className={styles.userInfo}>
                        <img src={userProfile.avatarUrl || defaultAvatar} alt={userProfile.displayName} className={styles.avatar} />
                        <div>
                            <h1 className={styles.userName}>{userProfile.displayName}</h1>
                            <Link to="/trang-ca-nhan" style={{fontSize: '0.9rem'}}>Chỉnh sửa hồ sơ</Link>
                        </div>
                    </div>
                    
                    <div className={styles.searchBarHeader}>
                        <IoSearch style={{ marginLeft: '15px', color: '#888' }} size={22} />
                        <input 
                            type="text" 
                            placeholder="Tìm trong tin đăng của bạn..." 
                            className={styles.searchInputHeader} 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <button className={styles.searchButtonHeader}><IoSearch size={22} /></button>
                    </div>

                </div>
            </div>

            <div className={styles.mainContent}>
                <nav className={styles.tabNav}>
                    {TABS.map(tab => {
                        // Tính toán số lượng tin cho tab "Chờ duyệt" bao gồm cả pending_review và pending_edit_review
                        const count = tab.status === 'pending_review' 
                            ? allPosts.filter(p => p.status === 'pending_review' || p.status === 'pending_edit_review').length
                            : allPosts.filter(p => p.status === tab.status).length;
                        
                        return (
                            <button
                                key={tab.status}
                                className={`${styles.tabButton} ${activeTab === tab.status ? styles.tabButtonActive : ''}`}
                                onClick={() => setActiveTab(tab.status)}
                            >
                                {tab.label} ({count})
                            </button>
                        );
                    })}
                </nav>

                <div className={styles.postListContainer}>
                    {filteredPosts.length === 0 ? (
                        <div className={styles.emptyState}>
                            <p>Bạn không có tin nào trong mục này.</p>
                            <button className={`${styles.actionButton} ${styles.relistButton}`} onClick={() => navigate('/dang-tin')}>Đăng tin mới</button>
                        </div>
                    ) : (
                        <div className={styles.postList}>
                            {filteredPosts.map(post => (
                                <div key={post.id} className={styles.postItem} style={post.status !== 'active' ? { backgroundColor: '#f8f9fa' } : {}}>
                                    <img src={post.imageUrls?.[0] || 'https://via.placeholder.com/100'} alt={post.name} className={styles.postImage} />
                                    
                                    <div className={styles.postInfo}>
                                        {(post.status === 'draft' || post.status === 'pending_payment' || post.status.includes('pending_review')) ? (
                                            <button onClick={() => handleInternalPreview(post)} className={styles.draftTitleButton}>
                                                {post.name || '(Chưa có tiêu đề)'}
                                            </button>
                                        ) : (
                                            <Link to={`/san-pham/${post.id}`} className={styles.postTitle}>
                                                {post.name}
                                            </Link>
                                        )}
                                        <p className={styles.postPrice}>{post.price ? post.price.toLocaleString() + ' VNĐ' : 'Chưa có giá'}</p>
                                        <p className={styles.postStatus}>Trạng thái: <strong style={getStatusStyle(post.status)}>{getTabLabel(post.status).toUpperCase()}</strong></p>
                                        
                                        {/* Cảnh báo từ chối tin gốc */}
                                        {post.status === 'rejected' && post.rejectReason && (
                                            <p style={{ color: '#dc3545', fontSize: '0.85rem', margin: '5px 0 0 0', fontWeight: 'bold' }}>
                                                Lý do từ chối: {post.rejectReason}
                                            </p>
                                        )}

                                        {/* Cảnh báo từ chối bản chỉnh sửa */}
                                        {post.editStatus === 'rejected' && post.editRejectReason && (
                                            <div style={{ 
                                                display: 'flex', 
                                                alignItems: 'center', 
                                                gap: '10px', 
                                                backgroundColor: '#fff5f5', 
                                                border: '1px solid #ffe3e3', 
                                                padding: '6px 12px', 
                                                borderRadius: '6px', 
                                                marginTop: '8px' 
                                            }}>
                                                <p style={{ color: '#e53e3e', fontSize: '0.8rem', margin: 0, lineHeight: '1.4' }}>
                                                    ⚠️ <strong>Yêu cầu chỉnh sửa bị từ chối:</strong> {post.editRejectReason}
                                                </p>
                                                <button 
                                                    onClick={() => handleClearEditStatus(post.id)}
                                                    style={{ 
                                                        backgroundColor: '#e53e3e', 
                                                        color: '#fff', 
                                                        border: 'none', 
                                                        padding: '3px 8px', 
                                                        borderRadius: '4px', 
                                                        fontSize: '0.75rem', 
                                                        cursor: 'pointer', 
                                                        fontWeight: 'bold',
                                                        whiteSpace: 'nowrap'
                                                    }}
                                                >
                                                    Đã hiểu
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    <div className={styles.postActions}>
                                        {renderActions(post)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    </>
);
}

export default ManagePosts;