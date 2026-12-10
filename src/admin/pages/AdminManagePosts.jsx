// src/admin/pages/AdminManagePosts.jsx

import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { getAllPostsForAdmin, updatePostStatusByAdmin, approvePostEdit, rejectPostEdit } from '../../services/adminService';
import { deletePost } from '../../services/postService'; 
import styles from './AdminManagePosts.module.css';
import { FaSort, FaSortUp, FaSortDown, FaFilter, FaSlidersH, FaTimes, FaNewspaper, FaCheckCircle, FaPercentage, FaExclamationTriangle, FaChartPie, FaChartLine, FaChartBar } from 'react-icons/fa'; 
import { db } from '../../firebase/config';
import { collection, query, where, getDocs, doc, deleteDoc, updateDoc } from 'firebase/firestore';

// --- IMPORT COMPONENT MỚI ---
import PostTable from '../components/PostTable'; 
import { HideReasonModal, EditReviewModal, RejectionModal } from '../components/PostModals';

import chartStyles from './AdminPages.module.css';
import { categories } from '../../data/categoryData';
import { 
    Chart as ChartJS, 
    ArcElement, 
    Tooltip, 
    Legend, 
    CategoryScale, 
    LinearScale, 
    PointElement, 
    LineElement, 
    BarElement, 
    Title,
    Filler
} from 'chart.js';
import { Doughnut, Line, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Filler);


// --- TABS (GIỮ NGUYÊN) ---
const TABS = [
    { label: 'Tất cả tin', status: 'all' },
    { label: 'Tin trả phí', status: 'boosted_only' },
    { label: 'Chờ duyệt tin mới', status: 'pending_review' },
    { label: 'Chờ duyệt sửa đổi', status: 'pending_edit_review' }, 
    { label: 'Bị báo cáo', status: 'reported' },
    { label: 'Đã bị ẩn', status: 'hidden_by_admin' },
    { label: 'Đã từ chối', status: 'rejected' },
];

/**
 * Hàm loại bỏ dấu tiếng Việt (chuẩn hóa Unicode)
 */
const normalizeString = (str) => {
    if (!str) return ''; 
    return str
        .toLowerCase()
        .normalize("NFD") 
        .replace(/[\u0300-\u036f]/g, "") 
        .replace(/đ/g, 'd'); 
};

function AdminManagePosts() {
    const [allPosts, setAllPosts] = useState([]);
    const [loading, setLoading] = useState(true);

    // --- THỐNG KÊ TIN ĐĂNG CHO ADMIN ---
    const postStats = useMemo(() => {
        let total = allPosts.length;
        let active = 0;
        let boosted = 0;
        let totalReports = 0;

        allPosts.forEach(p => {
            if (p.status === 'active') active++;
            if (p.postType === 'boosted') boosted++;
            totalReports += Number(p.reportCount || 0);
        });

        const boostedRate = total > 0 ? ((boosted / total) * 100).toFixed(1) : 0;

        return {
            total,
            active,
            boosted,
            boostedRate,
            totalReports
        };
    }, [allPosts]);

    const postCatData = useMemo(() => {
        const counts = {};
        categories.forEach(cat => {
            counts[cat.value] = 0;
        });
        counts['other'] = 0;

        allPosts.forEach(post => {
            const catValue = post.category;
            if (catValue && counts[catValue] !== undefined) {
                counts[catValue]++;
            } else {
                counts['other']++;
            }
        });

        const labels = categories.map(cat => cat.label);
        const data = categories.map(cat => counts[cat.value]);
        
        if (counts['other'] > 0) {
            labels.push('Khác');
            data.push(counts['other']);
        }

        return {
            labels,
            datasets: [{
                label: 'Số lượng tin đăng',
                data,
                backgroundColor: '#17a2b8',
                borderRadius: 4
            }]
        };
    }, [allPosts]);

    const postStatusData = useMemo(() => {
        let active = 0;
        let pendingReview = 0;
        let pendingEdit = 0;
        let hidden = 0;
        let rejected = 0;

        allPosts.forEach(p => {
            if (p.status === 'active') active++;
            else if (p.status === 'pending_review') pendingReview++;
            else if (p.status === 'pending_edit_review') pendingEdit++;
            else if (p.status === 'hidden_by_admin') hidden++;
            else if (p.status === 'rejected') rejected++;
        });

        return {
            labels: ['Hoạt động', 'Chờ duyệt tin mới', 'Chờ duyệt sửa đổi', 'Bị ẩn', 'Bị từ chối'],
            datasets: [{
                data: [active, pendingReview, pendingEdit, hidden, rejected],
                backgroundColor: ['#28a745', '#ffc107', '#fd7e14', '#dc3545', '#6c757d'],
                borderColor: '#ffffff',
                borderWidth: 2
            }]
        };
    }, [allPosts]);

    const postsDailyGrowth = useMemo(() => {
        const counts = {};
        const labels = [];
        const now = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
            const dateStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
            labels.push(dateStr);
            counts[dateStr] = 0;
        }
        
        allPosts.forEach(p => {
            if (!p.createdAt) return;
            let date;
            if (p.createdAt.toDate) date = p.createdAt.toDate();
            else if (p.createdAt._seconds) date = new Date(p.createdAt._seconds * 1000);
            else date = new Date(p.createdAt);
            
            const dateStr = date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
            if (counts[dateStr] !== undefined) {
                counts[dateStr]++;
            }
        });
        
        return {
            labels,
            datasets: [{
                label: 'Tin đăng mới',
                data: labels.map(l => counts[l]),
                borderColor: '#28a745',
                backgroundColor: 'rgba(40, 167, 69, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#28a745',
                pointRadius: 4
            }]
        };
    }, [allPosts]);
    // Mặc định vào tab chờ duyệt tin mới (hoặc để 'all')
    const [activeTab, setActiveTab] = useState('pending_review'); 
    
    const [searchTerm, setSearchTerm] = useState('');
    const DEFAULT_SORT_CONFIG = { key: 'createdAt', direction: 'desc' };
    const [sortConfig, setSortConfig] = useState(DEFAULT_SORT_CONFIG);
    
    // --- STATE CHO MODAL ---
    const [isHideModalOpen, setIsHideModalOpen] = useState(false);
    const [postToHide, setPostToHide] = useState(null);
    
    const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
    const [postToReview, setPostToReview] = useState(null);

    // --- STATE MỚI CHO VIỆC TỪ CHỐI ---
    const [isRejectionModalOpen, setIsRejectionModalOpen] = useState(false);
    const [postToReject, setPostToReject] = useState(null);
    const [isRejectNewModalOpen, setIsRejectNewModalOpen] = useState(false);
    const [postToRejectNew, setPostToRejectNew] = useState(null);

    // State cho việc xem chi tiết báo cáo tin đăng vi phạm
    const [isReportDetailModalOpen, setIsReportDetailModalOpen] = useState(false);
    const [selectedPostReports, setSelectedPostReports] = useState([]);
    const [selectedReportedPost, setSelectedReportedPost] = useState(null);
    const [loadingReports, setLoadingReports] = useState(false);

    // --- STATE MỚI CHO KIỂM DUYỆT AI ---
    const [isAiModalOpen, setIsAiModalOpen] = useState(false);
    const [selectedPostForAi, setSelectedPostForAi] = useState(null);

    // Đăng ký window function để PostTable gọi
    useEffect(() => {
        window.openReportDetailModal = async (post) => {
            setSelectedReportedPost(post);
            setIsReportDetailModalOpen(true);
            setLoadingReports(true);
            try {
                const q = query(collection(db, 'post_reports'), where('reportedPostId', '==', post.id));
                const querySnapshot = await getDocs(q);
                const reportsList = [];
                querySnapshot.forEach((doc) => {
                    reportsList.push({ id: doc.id, ...doc.data() });
                });
                setSelectedPostReports(reportsList);
            } catch (error) {
                console.error("Lỗi khi lấy danh sách báo cáo tin đăng:", error);
            } finally {
                setLoadingReports(false);
            }
        };

        window.openAiCheckModal = (post) => {
            setSelectedPostForAi(post);
            setIsAiModalOpen(true);
        };

        return () => {
            delete window.openReportDetailModal;
            delete window.openAiCheckModal;
        };
    }, []);

    const [postTypeFilter, setPostTypeFilter] = useState('all');

    // State cho ẩn/hiện cột
    const [visibleColumns, setVisibleColumns] = useState({
        id: true,
        image: true,
        name: true,
        author: true,
        price: true,
        postType: true,
        createdAt: true,
        updatedAt: true,
        aiCheck: true,
        hiddenReason: true,
        reportCount: true,
        status: true,
        actions: true
    });
    const [showColumnDropdown, setShowColumnDropdown] = useState(false);
    const dropdownRef = useRef(null);

    // State cho bộ lọc từng cột
    const [colFilters, setColFilters] = useState({
        id: '',
        name: '',
        author: '',
        price: '',
        postType: '',
        createdAt: '',
        updatedAt: '',
        hiddenReason: '',
        reportCount: '',
        status: ''
    });

    // Đóng dropdown khi click ngoài
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowColumnDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // --- useEffect fetchPosts (GIỮ NGUYÊN) ---
    useEffect(() => {
        const fetchPosts = async () => {
            setLoading(true);
            try {
                const posts = await getAllPostsForAdmin();
                // Bỏ tin nháp (draft) ra khỏi danh sách quản lý chung
                setAllPosts(posts.filter(post => post.status !== 'draft')); 
            } catch (error) {
                console.error("Lỗi khi tải tin đăng:", error);
                alert("Lỗi khi tải tin đăng!");
            } finally {
                setLoading(false);
            }
        };
        fetchPosts();
    }, []);

    // --- BỘ NÃO LỌC + TÌM KIẾM + SẮP XẾP ---
    const processedPosts = useMemo(() => {
        let posts = [...allPosts]; 
        const normalizedSearchTerm = normalizeString(searchTerm); 

        // 1. Lọc theo tab (ĐÃ THÊM pending_edit_review)
        if (activeTab === 'pending_edit_review') { 
            posts = posts.filter(post => post.status === 'pending_edit_review');
        } else if (activeTab === 'reported') {
            posts = posts.filter(post => (post.reportCount || 0) > 0);
        } else if (activeTab === 'boosted_only') { 
            posts = posts.filter(post => post.postType === 'boosted');
        } else if (activeTab !== 'all') {
            posts = posts.filter(post => post.status === activeTab);
        }

        // 2. Lọc theo từ khóa tìm kiếm (SỬ DỤNG normalizedString)
        if (normalizedSearchTerm) {
            posts = posts.filter(post => 
                normalizeString(post.name).includes(normalizedSearchTerm) ||
                normalizeString(post.authorDisplayName).includes(normalizedSearchTerm) ||
                normalizeString(post.authorEmail).includes(normalizedSearchTerm) ||
                normalizeString(post.id).includes(normalizedSearchTerm) 
            );
        }
        
        // 3. Lọc theo loại tin (chỉ áp dụng khi không phải tab 'Tin trả phí' hay 'Chờ duyệt sửa đổi')
        if (activeTab !== 'boosted_only' && activeTab !== 'pending_edit' && postTypeFilter !== 'all') {
             posts = posts.filter(post => post.postType === postTypeFilter);
        }

        // 3b. Lọc chi tiết theo từng cột
        if (colFilters.id) {
            posts = posts.filter(post => post.id?.toLowerCase().includes(colFilters.id.toLowerCase()));
        }
        if (colFilters.name) {
            posts = posts.filter(post => normalizeString(post.name).includes(normalizeString(colFilters.name)));
        }
        if (colFilters.author) {
            posts = posts.filter(post => 
                normalizeString(post.authorDisplayName).includes(normalizeString(colFilters.author)) ||
                normalizeString(post.authorEmail).includes(normalizeString(colFilters.author))
            );
        }
        if (colFilters.price) {
            posts = posts.filter(post => String(post.price || '').includes(colFilters.price));
        }
        if (colFilters.postType) {
            posts = posts.filter(post => post.postType === colFilters.postType);
        }
        if (colFilters.createdAt) {
            posts = posts.filter(post => {
                const dateStr = formatDate(post.createdAt);
                return dateStr.toLowerCase().includes(colFilters.createdAt.toLowerCase());
            });
        }
        if (colFilters.updatedAt) {
            posts = posts.filter(post => {
                const dateStr = post.updatedAt ? formatDate(post.updatedAt) : '—';
                return dateStr.toLowerCase().includes(colFilters.updatedAt.toLowerCase());
            });
        }
        if (colFilters.hiddenReason && activeTab === 'hidden_by_admin') {
            posts = posts.filter(post => (post.hiddenReason || '').toLowerCase().includes(colFilters.hiddenReason.toLowerCase()));
        }
        if (colFilters.reportCount && activeTab === 'reported') {
            posts = posts.filter(post => String(post.reportCount || 0).includes(colFilters.reportCount));
        }
        if (colFilters.status) {
            posts = posts.filter(post => post.status.toLowerCase().includes(colFilters.status.toLowerCase()));
        }

        // 4. Sắp xếp
        const isDefaultSort = sortConfig.key === DEFAULT_SORT_CONFIG.key && sortConfig.direction === DEFAULT_SORT_CONFIG.direction;
        
        if (activeTab !== 'pending_review' && activeTab !== 'reported' && activeTab !== 'pending_edit' && isDefaultSort) {
            posts.sort((a, b) => {
                const aIsBoosted = a.postType === 'boosted';
                const bIsBoosted = b.postType === 'boosted';

                if (aIsBoosted && !bIsBoosted) return -1; 
                if (!aIsBoosted && bIsBoosted) return 1;  
                
                if (a.createdAt < b.createdAt) return 1;
                if (a.createdAt > b.createdAt) return -1;
                return 0;
            });
        } 
        else if (sortConfig.key) {
             posts.sort((a, b) => {
                let aValue = a[sortConfig.key];
                let bValue = b[sortConfig.key];
                
                if (sortConfig.key === 'price' || sortConfig.key === 'reportCount') {
                    aValue = Number(aValue || 0);
                    bValue = Number(bValue || 0);
                }
                
                if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
                return 0;
            });
        }
        
        return posts;
    }, [allPosts, activeTab, searchTerm, sortConfig, postTypeFilter, colFilters]);

    const handleToggleColumn = (colKey) => {
        setVisibleColumns(prev => ({
            ...prev,
            [colKey]: !prev[colKey]
        }));
    };

    const handleSelectAllColumns = () => {
        const allVisible = Object.keys(visibleColumns).reduce((acc, key) => {
            acc[key] = true;
            return acc;
        }, {});
        setVisibleColumns(allVisible);
    };

    const isAllColumnsVisible = Object.values(visibleColumns).every(val => val);

    // --- CÁC HÀM TIỆN ÍCH (GIỮ NGUYÊN) ---
    const requestSort = (key) => {
        let direction = 'asc';
        
        if (sortConfig.key === key) {
            if (sortConfig.direction === 'asc') {
                direction = 'desc'; 
            } else if (sortConfig.direction === 'desc') {
                if (key === DEFAULT_SORT_CONFIG.key) {
                    direction = 'desc';
                    setSortConfig(DEFAULT_SORT_CONFIG);
                    return;
                } else {
                    setSortConfig(DEFAULT_SORT_CONFIG);
                    return;
                }
            }
        }
        
        setSortConfig({ key, direction });
    };

    const getSortIcon = (key) => {
        if (sortConfig.key !== key) return <FaSort />;
        if (sortConfig.direction === 'asc') return <FaSortUp style={{opacity: 1}} />;
        return <FaSortDown style={{opacity: 1}} />;
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return '—';
        
        if (timestamp._seconds) {
            const date = new Date(timestamp._seconds * 1000);
            return date.toLocaleDateString('vi-VN');
        }
        const date = new Date(timestamp);
        if (isNaN(date.getTime())) return '—';
        return date.toLocaleDateString('vi-VN');
    }
        
    const getTabCount = (status) => {
        if (status === 'all') return allPosts.length;
        if (status === 'reported') {
            return allPosts.filter(p => (p.reportCount || 0) > 0).length;
        }
        if (status === 'boosted_only') { 
            return allPosts.filter(p => p.postType === 'boosted').length;
        }
        if (status === 'pending_edit_review') { 
            return allPosts.filter(p => p.status === 'pending_edit_review').length;
        }
        return allPosts.filter(p => p.status === status).length;
    }

    // --- CÁC HÀM HÀNH ĐỘNG (GIỮ NGUYÊN) ---
    const handleUpdateStatus = async (post, newStatus) => {
        const postId = post.id;
        try {
            await updatePostStatusByAdmin(postId, newStatus);
            
            const updateData = newStatus === 'active' 
                ? { status: newStatus, hiddenReason: null } 
                : { status: newStatus };

            setAllPosts(allPosts.map(p => p.id === postId ? { ...p, ...updateData } : p));
        } catch (error) { 
            console.error("Lỗi cập nhật:", error); 
            alert("Cập nhật thất bại!");
        }
    };
    
    const openHideModal = (post) => {
        setPostToHide(post);
        setIsHideModalOpen(true);
    };

    const handleApprove = async (post) => {
        if (window.confirm(`Bạn có chắc muốn DUYỆT tin "${post.name}" không?`)) {
            try {
                const response = await updatePostStatusByAdmin(post.id, 'approve', null, post.postType);
                const newStatus = response.newStatus;
                
                setAllPosts(allPosts.map(p => p.id === post.id ? { ...p, status: newStatus } : p));
                alert("Duyệt tin thành công!");

            } catch (error) { 
                console.error("Lỗi khi duyệt tin:", error); 
                alert("Duyệt tin thất bại!");
            }
        }
    };

   const confirmHidePost = async (reason) => {
        if (!postToHide) return;
        try {
            await updatePostStatusByAdmin(postToHide.id, 'hidden_by_admin', reason);
            setAllPosts(allPosts.map(p => 
                p.id === postToHide.id ? { ...p, status: 'hidden_by_admin', hiddenReason: reason } : p
            ));
            setIsHideModalOpen(false);
            setPostToHide(null);
        } catch (error) { 
            console.error("Lỗi khi ẩn tin:", error); 
            alert("Ẩn tin thất bại!");
        }
    };

    const openReviewModal = (post) => {
        setPostToReview(post);
        setIsReviewModalOpen(true);
    };

    const handleDeletePost = async (postId) => {
        if (window.confirm("XÓA VĨNH VIỄN? Hành động này không thể hoàn tác!")) {
            try {
                await deletePost(postId); 
                setAllPosts(allPosts.filter(p => p.id !== postId));
            } catch (error) { 
                console.error("Lỗi khi xóa vĩnh viễn:", error); 
                alert("Xóa thất bại!");
            }
        }
    };

    // --- TẠO LUỒNG TỪ CHỐI TIN MỚI RIÊNG BIỆT ---
    
    // Bước 1: Mở modal hỏi lý do từ chối
    const openRejectNewModal = (post) => {
        setPostToRejectNew(post);
        setIsRejectNewModalOpen(true);
    };

    // Bước 2: Xác nhận từ chối và gọi API với status 'rejected'
    const confirmRejectNewPost = async (reason) => {
        if (!postToRejectNew) return;
        try {
            const response = await updatePostStatusByAdmin(postToRejectNew.id, 'rejected', reason);
            const newStatus = response.newStatus;

            setAllPosts(allPosts.map(p => 
                p.id === postToRejectNew.id ? { ...p, status: newStatus, hiddenReason: reason } : p
            ));
            
            setIsRejectNewModalOpen(false);
            setPostToRejectNew(null);
            alert("Đã từ chối tin đăng.");
        } catch (error) {
             console.error("Lỗi khi từ chối tin:", error); 
             alert(`Từ chối thất bại! Lỗi: ${error.response?.data?.message || error.message}`);
        }
    };

    // --- LOGIC TỪ CHỐI SỬA ĐỔI MỚI (2 BƯỚC) ---

    // Bước 1: Khi admin bấm nút "Từ chối" trong modal duyệt, nó sẽ gọi hàm này
    const handleStartRejectEdit = () => {
        if (!postToReview) return;
        setPostToReject(postToReview);
        setIsReviewModalOpen(false);
        setPostToReview(null);
        setIsRejectionModalOpen(true);
    };

    // Bước 2: Khi admin xác nhận lý do trong modal từ chối
    const confirmRejectEdit = async (reason) => {
        if (!postToReject) return;
        try {
            const response = await rejectPostEdit(postToReject.id, reason);
            const newStatus = response.newStatus;
            
            setAllPosts(allPosts.map(p => p.id === postToReject.id 
                ? { ...p, editStatus: null, pendingData: null, status: newStatus } 
                : p
            ));
            
            setIsRejectionModalOpen(false);
            setPostToReject(null);
            alert("Đã từ chối sửa đổi.");
        } catch (error) { 
            console.error("Lỗi từ chối sửa đổi:", error);
            alert(`Từ chối sửa đổi thất bại! Lỗi: ${error.response?.data?.message || error.message}`); 
        }
    };
    
    // --- CÁC HÀM XỬ LÝ "GIT" MỚI (GIỮ NGUYÊN) ---
    const handleApproveEdit = async () => {
        if (!postToReview) return;
        try {
            const response = await approvePostEdit(postToReview.id);
            const newStatus = response.newStatus; 
            
            setAllPosts(allPosts.map(p => 
                p.id === postToReview.id 
                ? { 
                    ...p, 
                    ...p.pendingData, 
                    editStatus: null, 
                    pendingData: null,
                    status: newStatus, 
                    updatedAt: new Date(),
                } 
                : p
            ));
            setPostToReview(null);
            alert("Duyệt sửa đổi thành công! Tin đã được cập nhật.");
        } catch (error) { 
            console.error("Lỗi duyệt sửa đổi:", error);
            alert("Duyệt sửa đổi thất bại!"); 
        }
    };
    
    const handleDismissReport = async (reportId) => {
        if (!window.confirm("Bạn có chắc chắn muốn bỏ qua báo cáo này không?")) return;
        try {
            await deleteDoc(doc(db, 'post_reports', reportId));
            setSelectedPostReports(selectedPostReports.filter(r => r.id !== reportId));
            
            // Cập nhật lại reportCount của bài đăng trên Firestore (giảm đi 1)
            if (selectedReportedPost) {
                const postRef = doc(db, 'products', selectedReportedPost.id);
                const updatedReportCount = Math.max(0, (selectedReportedPost.reportCount || 1) - 1);
                await updateDoc(postRef, {
                    reportCount: updatedReportCount
                });
                
                // Cập nhật state local
                setAllPosts(allPosts.map(p => p.id === selectedReportedPost.id ? { ...p, reportCount: updatedReportCount } : p));
                setSelectedReportedPost({ ...selectedReportedPost, reportCount: updatedReportCount });
            }
            alert("Đã bỏ qua báo cáo thành công.");
        } catch (error) {
            console.error("Lỗi khi bỏ qua báo cáo:", error);
            alert("Không thể bỏ qua báo cáo.");
        }
    };

    const handleDeletePostAndReports = async (postId) => {
        if (!window.confirm("Bạn có chắc chắn muốn xóa tin đăng vi phạm này cùng tất cả báo cáo liên quan không?")) return;
        try {
            // 1. Xóa tất cả báo cáo liên quan trong post_reports
            const q = query(collection(db, 'post_reports'), where('reportedPostId', '==', postId));
            const querySnapshot = await getDocs(q);
            const deletePromises = [];
            querySnapshot.forEach((document) => {
                deletePromises.push(deleteDoc(doc(db, 'post_reports', document.id)));
            });
            await Promise.all(deletePromises);

            // 2. Xóa tin đăng chính bằng service có sẵn
            await deletePost(postId);

            // 3. Cập nhật state local
            setAllPosts(allPosts.filter(p => p.id !== postId));
            setIsReportDetailModalOpen(false);
            setSelectedReportedPost(null);
            setSelectedPostReports([]);
            alert("Đã xóa tin đăng và các báo cáo liên quan thành công.");
        } catch (error) {
            console.error("Lỗi khi xóa tin đăng và báo cáo:", error);
            alert("Không thể xóa tin đăng. Vui lòng thử lại sau.");
        }
    };

    // --- RENDER ---

    if (loading) return <div data-testid="admin-loading">Đang tải...</div>;

  return (
    <>
        {/* --- CỤM MODAL HỢP NHẤT --- */}

        {/* Modal chi tiết Báo cáo tin đăng vi phạm */}
        {isReportDetailModalOpen && (
            <div className={styles.modalOverlay}>
                <div className={styles.modalContent} style={{ maxWidth: '650px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eee', paddingBottom: '12px', marginBottom: '15px' }}>
                        <h3 style={{ margin: 0 }}>Chi tiết báo cáo: {selectedReportedPost?.name}</h3>
                        <button 
                            onClick={() => {
                                setIsReportDetailModalOpen(false);
                                setSelectedReportedPost(null);
                                setSelectedPostReports([]);
                            }}
                            style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: '#666', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                            <FaTimes />
                        </button>
                    </div>

                    <div style={{ textAlign: 'left', marginBottom: '20px', fontSize: '14px', color: '#555', backgroundColor: '#fafafa', padding: '12px', borderRadius: '8px', border: '1px solid #eee' }}>
                        <p style={{ margin: '4px 0' }}><strong>ID Tin đăng:</strong> {selectedReportedPost?.id}</p>
                        <p style={{ margin: '4px 0' }}><strong>Người đăng:</strong> {selectedReportedPost?.authorDisplayName} ({selectedReportedPost?.authorEmail || 'Không có email'})</p>
                        <p style={{ margin: '4px 0' }}><strong>Tổng số lượt báo cáo:</strong> <span style={{ color: '#dc3545', fontWeight: 'bold' }}>{selectedReportedPost?.reportCount || 0}</span></p>
                    </div>

                    <div className={styles.reportListModalBody}>
                        {loadingReports ? (
                            <p style={{ textAlign: 'center', color: '#888' }}>Đang tải danh sách báo cáo...</p>
                        ) : selectedPostReports.length > 0 ? (
                            selectedPostReports.map((report) => (
                                <div key={report.id} className={styles.reportItem}>
                                    <div className={styles.reportItemHeader}>
                                        <span>Người báo cáo: <strong>{report.reporterName}</strong></span>
                                        <span>{report.createdAt ? new Date(report.createdAt.seconds * 1000).toLocaleString('vi-VN') : 'Mới đây'}</span>
                                    </div>
                                    <p className={styles.reportItemReason}>
                                        <strong>Lý do:</strong> {report.reason}
                                    </p>
                                    {report.evidenceImage && (
                                        <div className={styles.reportItemEvidence}>
                                            <a href={report.evidenceImage} target="_blank" rel="noopener noreferrer">
                                                <img src={report.evidenceImage} alt="Evidence" className={styles.reportEvidenceImg} />
                                            </a>
                                        </div>
                                    )}
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                                        <button 
                                            onClick={() => handleDismissReport(report.id)}
                                            style={{ backgroundColor: '#6c757d', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', fontSize: '12px', cursor: 'pointer', transition: 'background 0.2s' }}
                                        >
                                            Bỏ qua báo cáo này
                                        </button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p style={{ textAlign: 'center', color: '#888' }}>Không tìm thấy chi tiết báo cáo nào.</p>
                        )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px', paddingTop: '15px', borderTop: '1px solid #eee' }}>
                        <button 
                            onClick={() => {
                                setIsReportDetailModalOpen(false);
                                setSelectedReportedPost(null);
                                setSelectedPostReports([]);
                            }}
                            className={styles.btnCancel}
                            style={{ padding: '8px 16px', borderRadius: '6px', cursor: 'pointer' }}
                        >
                            Đóng
                        </button>
                        <button 
                            onClick={() => handleDeletePostAndReports(selectedReportedPost.id)}
                            style={{ backgroundColor: '#dc3545', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer', transition: 'background 0.2s' }}
                        >
                            Xóa tin đăng vi phạm
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* 1. Modal Ẩn tin */}
        {isHideModalOpen && (
            <HideReasonModal 
                data-testid="modal-hide-reason"
                isOpen={isHideModalOpen} 
                onConfirm={confirmHidePost} 
                onCancel={() => {
                    setIsHideModalOpen(false);
                    setPostToHide(null);
                }} 
            />
        )}
        
        {/* 2. Modal Duyệt sửa đổi */}
        <EditReviewModal 
            data-testid="modal-edit-review"
            isOpen={isReviewModalOpen} 
            post={postToReview} 
            onApprove={handleApproveEdit} 
            onReject={handleStartRejectEdit}
            onClose={() => { 
                setIsReviewModalOpen(false);
                setPostToReview(null);
            }}
        />

        {/* 3. Modal Từ chối Sửa đổi */}
        {isRejectionModalOpen && (
            <RejectionModal
                data-testid="modal-reject-edit-reason"
                isOpen={isRejectionModalOpen}
                title="Lý do từ chối sửa đổi"
                onConfirm={confirmRejectEdit}
                onCancel={() => {
                    setIsRejectionModalOpen(false);
                    setPostToReject(null); 
                }}
            />
        )}

        {/* 4. Modal Từ chối Tin mới */}
        {isRejectNewModalOpen && (
            <RejectionModal
                data-testid="modal-reject-new-reason"
                isOpen={isRejectNewModalOpen}
                title="Lý do từ chối tin đăng mới"
                onConfirm={confirmRejectNewPost}
                onCancel={() => setIsRejectNewModalOpen(false)}
            />
        )}
        
        {/* --- NỘI DUNG TRANG ADMIN --- */}
        <div className={styles.adminPage} data-testid="admin-manage-posts-page">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
                <h1 style={{ margin: 0 }}>Quản lý tin đăng</h1>
                
                {/* Menu Tùy chỉnh ẩn/hiện cột */}
                <div className={styles.columnSelectorWrapper} ref={dropdownRef}>
                    <button onClick={() => setShowColumnDropdown(!showColumnDropdown)} className={styles.columnSelectorBtn}>
                        <FaSlidersH /> Hiển thị cột
                    </button>
                    {showColumnDropdown && (
                        <div className={styles.columnSelectorDropdown}>
                            <div className={styles.dropdownOption} onClick={handleSelectAllColumns}>
                                <input type="checkbox" checked={isAllColumnsVisible} readOnly />
                                <span style={{ fontWeight: 'bold' }}>Tất cả</span>
                            </div>
                            <hr />
                            <div className={styles.dropdownOption} onClick={() => handleToggleColumn('id')}>
                                <input type="checkbox" checked={visibleColumns.id} readOnly />
                                <span>ID Tin</span>
                            </div>
                            <div className={styles.dropdownOption} onClick={() => handleToggleColumn('image')}>
                                <input type="checkbox" checked={visibleColumns.image} readOnly />
                                <span>Ảnh</span>
                            </div>
                            <div className={styles.dropdownOption} onClick={() => handleToggleColumn('name')}>
                                <input type="checkbox" checked={visibleColumns.name} readOnly />
                                <span>Tiêu đề</span>
                            </div>
                            <div className={styles.dropdownOption} onClick={() => handleToggleColumn('author')}>
                                <input type="checkbox" checked={visibleColumns.author} readOnly />
                                <span>Người đăng</span>
                            </div>
                            <div className={styles.dropdownOption} onClick={() => handleToggleColumn('price')}>
                                <input type="checkbox" checked={visibleColumns.price} readOnly />
                                <span>Giá</span>
                            </div>
                            <div className={styles.dropdownOption} onClick={() => handleToggleColumn('postType')}>
                                <input type="checkbox" checked={visibleColumns.postType} readOnly />
                                <span>Loại tin</span>
                            </div>
                            <div className={styles.dropdownOption} onClick={() => handleToggleColumn('createdAt')}>
                                <input type="checkbox" checked={visibleColumns.createdAt} readOnly />
                                <span>Ngày đăng</span>
                            </div>
                            <div className={styles.dropdownOption} onClick={() => handleToggleColumn('updatedAt')}>
                                <input type="checkbox" checked={visibleColumns.updatedAt} readOnly />
                                <span>Ngày sửa</span>
                            </div>
                            <div className={styles.dropdownOption} onClick={() => handleToggleColumn('aiCheck')}>
                                <input type="checkbox" checked={visibleColumns.aiCheck} readOnly />
                                <span>Kiểm duyệt tự động</span>
                            </div>
                            {activeTab === 'hidden_by_admin' && (
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('hiddenReason')}>
                                    <input type="checkbox" checked={visibleColumns.hiddenReason} readOnly />
                                    <span>Lý do ẩn</span>
                                </div>
                            )}
                            {activeTab === 'reported' && (
                                <div className={styles.dropdownOption} onClick={() => handleToggleColumn('reportCount')}>
                                    <input type="checkbox" checked={visibleColumns.reportCount} readOnly />
                                    <span>Báo cáo</span>
                                </div>
                            )}
                            <div className={styles.dropdownOption} onClick={() => handleToggleColumn('status')}>
                                <input type="checkbox" checked={visibleColumns.status} readOnly />
                                <span>Trạng thái</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Thống kê tin đăng - Tabler Dashboard style */}
            <div className={chartStyles.statsGrid} style={{ marginTop: '20px', marginBottom: '25px' }}>
                <div className={chartStyles.statCard}>
                    <div className={chartStyles.cardStatusTop} style={{ backgroundColor: '#28a745' }} />
                    <div className={chartStyles.statHeader}>
                        <span className={chartStyles.statTitle}>Tổng tin đăng</span>
                        <span className={chartStyles.statIcon} style={{ color: '#28a745' }}><FaNewspaper /></span>
                    </div>
                    <div className={chartStyles.statBody}>
                        <span className={chartStyles.statValue}>{postStats.total}</span>
                        <span className={chartStyles.statSubtext}>Không tính tin nháp</span>
                    </div>
                </div>
                <div className={chartStyles.statCard}>
                    <div className={chartStyles.cardStatusTop} style={{ backgroundColor: '#206bc4' }} />
                    <div className={chartStyles.statHeader}>
                        <span className={chartStyles.statTitle}>Tin đang hiển thị</span>
                        <span className={chartStyles.statIcon} style={{ color: '#206bc4' }}><FaCheckCircle /></span>
                    </div>
                    <div className={chartStyles.statBody}>
                        <span className={chartStyles.statValue}>{postStats.active}</span>
                        <span className={chartStyles.statSubtext}>Trạng thái active</span>
                    </div>
                </div>
                <div className={chartStyles.statCard}>
                    <div className={chartStyles.cardStatusTop} style={{ backgroundColor: '#f76707' }} />
                    <div className={chartStyles.statHeader}>
                        <span className={chartStyles.statTitle}>Tỷ lệ tin trả phí</span>
                        <span className={chartStyles.statIcon} style={{ color: '#f76707' }}><FaPercentage /></span>
                    </div>
                    <div className={chartStyles.statBody}>
                        <span className={chartStyles.statValue}>{postStats.boostedRate}%</span>
                        <span className={chartStyles.statSubtext}>Số lượng: {postStats.boosted} tin</span>
                    </div>
                </div>
                <div className={chartStyles.statCard}>
                    <div className={chartStyles.cardStatusTop} style={{ backgroundColor: '#d63939' }} />
                    <div className={chartStyles.statHeader}>
                        <span className={chartStyles.statTitle}>Tổng số báo cáo</span>
                        <span className={chartStyles.statIcon} style={{ color: '#d63939' }}><FaExclamationTriangle /></span>
                    </div>
                    <div className={chartStyles.statBody}>
                        <span className={chartStyles.statValue}>{postStats.totalReports}</span>
                        <span className={chartStyles.statSubtext}>Lượt tin bị report</span>
                    </div>
                </div>
            </div>

            <div className={chartStyles.dashboardCharts} style={{ marginBottom: '35px' }}>
                <div className={chartStyles.chartCard} style={{ flex: 1.5 }}>
                    <h3 className={chartStyles.chartTitle}>
                        <FaChartLine style={{ color: '#28a745', marginRight: '8px' }} /> 
                        Tin đăng mới 7 ngày qua
                    </h3>
                    <div className={chartStyles.chartContainer} style={{ height: '300px' }}>
                        <Line 
                            data={postsDailyGrowth} 
                            options={{ 
                                responsive: true, 
                                maintainAspectRatio: false,
                                plugins: { legend: { display: false } },
                                scales: {
                                    y: {
                                        ticks: { stepSize: 1 }
                                    }
                                }
                            }} 
                        />
                    </div>
                </div>
                <div className={chartStyles.chartCard} style={{ flex: 1 }}>
                    <h3 className={chartStyles.chartTitle}>
                        <FaChartPie style={{ color: '#fd7e14', marginRight: '8px' }} /> 
                        Cơ cấu trạng thái tin
                    </h3>
                    <div className={chartStyles.chartContainer} style={{ height: '300px' }}>
                        <Doughnut 
                            data={postStatusData} 
                            options={{ 
                                responsive: true, 
                                maintainAspectRatio: false,
                                plugins: {
                                    legend: {
                                        position: 'bottom'
                                    }
                                }
                            }} 
                        />
                    </div>
                </div>
            </div>

            <div className={chartStyles.dashboardCharts} style={{ marginBottom: '35px', gridTemplateColumns: '1fr' }}>
                <div className={chartStyles.chartCard}>
                    <h3 className={chartStyles.chartTitle}>
                        <FaChartBar style={{ color: '#17a2b8', marginRight: '8px' }} /> 
                        Số lượng tin đăng theo danh mục
                    </h3>
                    <div className={chartStyles.chartContainer} style={{ height: '320px' }}>
                        <Bar 
                            data={postCatData} 
                            options={{ 
                                responsive: true, 
                                maintainAspectRatio: false,
                                plugins: { legend: { display: false } },
                                scales: {
                                    y: {
                                        ticks: { stepSize: 1 }
                                    }
                                }
                            }} 
                        />
                    </div>
                </div>
            </div>
            
            <div className={styles.controlsHeader}>
                {/* --- THANH TÌM KIẾM --- */}
                <input 
                    type="text" 
                    placeholder="Tìm theo tiêu đề, người đăng, email, ID..." 
                    className={styles.searchInput}
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    data-testid="admin-search-input"
                />
                
                {/* --- BỘ LỌC LOẠI TIN --- */}
                {activeTab !== 'boosted_only' && activeTab !== 'pending_edit_review' && ( 
                    <div className={styles.filterGroup}>
                        <FaFilter />
                        <select 
                            value={postTypeFilter} 
                            onChange={(e) => setPostTypeFilter(e.target.value)}
                            className={styles.filterSelect}
                            data-testid="admin-post-type-filter"
                        >
                            <option value="all">Tất cả loại tin</option>
                            <option value="free">Tin thường</option>
                            <option value="boosted">Tin trả phí</option>
                        </select>
                    </div>
                )}
            </div>

            <div className={styles.tabNav}>
                {/* --- TABS BỘ LỌC --- */}
                {TABS.map(tab => (
                    <button 
                        key={tab.status}
                        className={`${styles.tabButton} ${activeTab === tab.status ? styles.tabButtonActive : ''}`}
                        onClick={() => {
                            setActiveTab(tab.status);
                            if (tab.status !== 'boosted_only' && tab.status !== 'pending_edit_review') setPostTypeFilter('all');
                        }}
                        data-testid={`admin-tab-${tab.status}`}
                    >
                        {tab.label} ({getTabCount(tab.status)})
                    </button>
                ))}
            </div>
            
            {/* --- COMPONENT POSTTABLE --- */}
            <PostTable 
                data-testid="admin-post-table"
                posts={processedPosts}
                activeTab={activeTab}
                sortConfig={sortConfig}
                requestSort={requestSort}
                getSortIcon={getSortIcon}
                formatDate={formatDate}
                handleApprove={handleApprove}
                setPostToReview={openReviewModal}
                openHideModal={openHideModal}
                handleUpdateStatus={handleUpdateStatus}
                handleDeletePost={handleDeletePost}
                handleRejectNew={openRejectNewModal}
                visibleColumns={visibleColumns}
                colFilters={colFilters}
                setColFilters={setColFilters}
            />
        </div>

        {/* Modal thông tin Kiểm duyệt AI */}
        {isAiModalOpen && selectedPostForAi && (
            <div className={styles.modalOverlay}>
                <div className={styles.modalContent} style={{ maxWidth: '600px', borderRadius: '12px', padding: '24px', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eee', paddingBottom: '12px', marginBottom: '15px' }}>
                        <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#1d273b' }}>
                            Kiểm duyệt Tự động (Mô hình Naive Bayes)
                        </h3>
                        <button 
                            onClick={() => {
                                setIsAiModalOpen(false);
                                setSelectedPostForAi(null);
                            }}
                            style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: '#666', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                            <FaTimes />
                        </button>
                    </div>

                    <div style={{ textAlign: 'left', marginBottom: '20px', flex: 1, overflowY: 'auto', paddingRight: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', backgroundColor: '#f8f9fa', padding: '12px', borderRadius: '8px', border: '1px solid #e9ecef' }}>
                            <div>
                                <span style={{ fontSize: '0.9rem', color: '#6c757d' }}>Đánh giá bài viết:</span>
                                <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: selectedPostForAi.aiCheckResult?.isBlacklisted ? '#721c24' : selectedPostForAi.aiCheckResult?.label === 'spam' ? '#dc3545' : '#28a745', marginTop: '2px' }}>
                                    {selectedPostForAi.aiCheckResult?.isBlacklisted 
                                        ? `BỊ CẤM (Từ cấm: "${selectedPostForAi.aiCheckResult.matchedWord}")`
                                        : selectedPostForAi.aiCheckResult?.label === 'spam' 
                                            ? 'TIN VI PHẠM / TIN RÁC' 
                                            : 'TIN HỢP LỆ'
                                    }
                                </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <span style={{ fontSize: '0.9rem', color: '#6c757d' }}>Mức độ tự tin:</span>
                                <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#206bc4', marginTop: '2px' }}>
                                    {((selectedPostForAi.aiCheckResult?.confidence || 0) * 100).toFixed(1)}%
                                </div>
                            </div>
                        </div>

                        {/* Progress Bar độ tin cậy */}
                        <div style={{ marginBottom: '20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#6c757d', marginBottom: '4px' }}>
                                <span>Phân phối độ tin cậy</span>
                                <span>{selectedPostForAi.aiCheckResult?.isBlacklisted ? 'Bị chặn bởi bộ lọc từ cấm' : selectedPostForAi.aiCheckResult?.label === 'spam' ? 'Thiên hướng Vi phạm' : 'Thiên hướng Hợp lệ'}</span>
                            </div>
                            <div style={{ width: '100%', height: '10px', backgroundColor: '#e9ecef', borderRadius: '5px', overflow: 'hidden', display: 'flex' }}>
                                {selectedPostForAi.aiCheckResult?.isBlacklisted ? (
                                    <div style={{ width: '100%', backgroundColor: '#721c24', height: '100%' }} />
                                ) : selectedPostForAi.aiCheckResult?.label === 'spam' ? (
                                    <>
                                        <div style={{ width: `${(selectedPostForAi.aiCheckResult.confidence * 100)}%`, backgroundColor: '#dc3545', height: '100%' }} />
                                        <div style={{ width: `${(1 - selectedPostForAi.aiCheckResult.confidence) * 100}%`, backgroundColor: '#e9ecef', height: '100%' }} />
                                    </>
                                ) : (
                                    <>
                                        <div style={{ width: `${(selectedPostForAi.aiCheckResult?.confidence || 0.5) * 100}%`, backgroundColor: '#28a745', height: '100%' }} />
                                        <div style={{ width: `${(1 - (selectedPostForAi.aiCheckResult?.confidence || 0.5)) * 100}%`, backgroundColor: '#e9ecef', height: '100%' }} />
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Hành động tự động */}
                        <div style={{ marginBottom: '20px', padding: '12px', borderRadius: '8px', border: '1px solid', borderColor: selectedPostForAi.status === 'rejected' ? '#f8d7da' : selectedPostForAi.status === 'active' ? '#d4edda' : '#fff3cd', backgroundColor: selectedPostForAi.status === 'rejected' ? '#f8d7da' : selectedPostForAi.status === 'active' ? '#d4edda' : '#fff3cd', color: selectedPostForAi.status === 'rejected' ? '#721c24' : selectedPostForAi.status === 'active' ? '#155724' : '#856404' }}>
                            <strong>Hành động của hệ thống: </strong>
                            {selectedPostForAi.status === 'rejected' && (
                                <span>
                                    {selectedPostForAi.aiCheckResult?.isBlacklisted
                                        ? `Hệ thống tự động từ chối đăng tin do phát hiện từ ngữ thô tục hoặc cấm: "${selectedPostForAi.aiCheckResult.matchedWord}".`
                                        : 'Hệ thống tự động từ chối đăng tin do phát hiện nội dung có khả năng cao là tin rác hoặc vi phạm.'
                                    }
                                </span>
                            )}
                            {selectedPostForAi.status === 'active' && (
                                <span>Hệ thống tự động duyệt tin (Hiển thị) vì bài đăng có mức độ hợp lệ cao.</span>
                            )}
                            {selectedPostForAi.status === 'pending_payment' && (
                                <span>Hệ thống thông qua kiểm duyệt tự động, đang chờ người dùng thanh toán phí để hiển thị.</span>
                            )}
                            {selectedPostForAi.status === 'pending_review' && (
                                <span>Hệ thống chuyển tin đăng vào hàng chờ duyệt thủ công (Admin duyệt tay) do độ tin cậy chưa đạt ngưỡng tuyệt đối.</span>
                            )}
                            {selectedPostForAi.status !== 'rejected' && selectedPostForAi.status !== 'active' && selectedPostForAi.status !== 'pending_review' && selectedPostForAi.status !== 'pending_payment' && (
                                <span>Trạng thái hiện tại: {selectedPostForAi.status}</span>
                            )}
                        </div>

                        {/* Từ ngữ, đoạn văn nghi ngờ */}
                        <div style={{ marginTop: '15px' }}>
                            <h4 style={{ margin: '0 0 8px 0', fontSize: '0.95rem', color: '#1d273b' }}>Đoạn văn được mô hình phân tích:</h4>
                            <div style={{ maxHeight: '180px', overflowY: 'auto', backgroundColor: '#f1f3f5', padding: '12px', borderRadius: '6px', fontSize: '0.85rem', color: '#495057', whiteSpace: 'pre-wrap', border: '1px solid #dee2e6', lineHeight: '1.5' }}>
                                <strong>Tiêu đề: </strong>{selectedPostForAi.name}
                                {"\n\n"}
                                <strong>Mô tả: </strong>{selectedPostForAi.description || '(Không có mô tả)'}
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px', borderTop: '1px solid #eee', paddingTop: '15px' }}>
                        <button 
                            onClick={() => {
                                setIsAiModalOpen(false);
                                setSelectedPostForAi(null);
                            }}
                            className={styles.btnCancel}
                            style={{ padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            </div>
        )}
    </>
);
}

export default AdminManagePosts;