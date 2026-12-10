// src/admin/components/PostTable.jsx
import React from 'react';
import styles from '../pages/AdminPages.module.css';
import { FaSort } from 'react-icons/fa'; 
import { Link } from 'react-router-dom';

const PostTable = ({ 
    posts, 
    activeTab, 
    sortConfig, 
    requestSort, 
    getSortIcon, 
    formatDate, 
    handleApprove, 
    setPostToReview, 
    openHideModal, 
    handleUpdateStatus, 
    handleDeletePost, 
    handleRejectNew,
    visibleColumns,
    colFilters,
    setColFilters
}) => {
    
     const renderActions = (post) => {
        const hasReports = (post.reportCount || 0) > 0;
        
        const getActionButtons = () => {
            switch (post.status) {
                case 'pending_review':
                    return (
                        <>
                            <button onClick={() => handleApprove(post)} className={styles.approveButton} data-testid={`btn-approve-${post.id}`}>
                                Duyệt
                            </button>
                            <button onClick={() => handleRejectNew(post)} className={styles.banButton} data-testid={`btn-reject-${post.id}`}>
                                Từ chối
                            </button>
                        </>
                    );

                case 'pending_edit_review':
                    return (
                        <button onClick={() => setPostToReview(post)} className={styles.reviewButton} data-testid={`btn-review-edit-${post.id}`}>
                            Xem & Duyệt Sửa Đổi
                        </button>
                    );

                case 'active':
                case 'reported':
                    return (
                        <>
                            {post.editStatus !== 'pending' && (
                                <button onClick={() => openHideModal(post)} className={styles.banButton} data-testid={`btn-hide-${post.id}`}>
                                    Ẩn
                                </button>
                            )}
                        </>
                    );

                case 'hidden_by_admin':
                    return (
                        <>
                            <button onClick={() => handleUpdateStatus(post, 'active')} className={styles.unbanButton} data-testid={`btn-unhide-${post.id}`}>
                                Bỏ ẩn
                            </button>
                            <button onClick={() => handleDeletePost(post.id)} className={styles.deleteButton} data-testid={`btn-delete-${post.id}`}>
                                Xóa
                            </button>
                        </>
                    );

                case 'rejected':
                    return (
                        <button onClick={() => handleDeletePost(post.id)} className={styles.deleteButton} data-testid={`btn-delete-${post.id}`}>
                            Xóa vĩnh viễn
                        </button>
                    );
                
                default:
                    return null; 
            }
        };

        return (
            <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                {hasReports && (
                    <button 
                        onClick={() => {
                            if (typeof window !== 'undefined' && window.openReportDetailModal) {
                                window.openReportDetailModal(post);
                            }
                        }} 
                        className={styles.reviewButton} 
                        style={{ backgroundColor: '#ffba00', borderColor: '#ffba00', color: '#fff' }}
                    >
                        Xem báo cáo
                    </button>
                )}
                {getActionButtons()}
            </div>
        );
    };

    return (
        <div className={styles.tableContainer} data-testid="admin-post-table-container">
            <table className={styles.table} data-testid="admin-post-table">
                <thead>
                    <tr>
                        {visibleColumns.id && <th onClick={() => requestSort('id')} data-testid="sort-col-id">ID Tin {getSortIcon('id')}</th>}
                        {visibleColumns.image && <th>Ảnh</th>}
                        {visibleColumns.name && <th onClick={() => requestSort('name')} data-testid="sort-col-name">Tiêu đề {getSortIcon('name')}</th>}
                        {visibleColumns.author && <th>Người đăng</th>}
                        {visibleColumns.price && <th onClick={() => requestSort('price')} data-testid="sort-col-price">Giá {getSortIcon('price')}</th>}
                        {visibleColumns.postType && <th onClick={() => requestSort('postType')} data-testid="sort-col-type">Loại tin {getSortIcon('postType')}</th>}
                        {visibleColumns.createdAt && <th onClick={() => requestSort('createdAt')} data-testid="sort-col-created">Ngày đăng {getSortIcon('createdAt')}</th>}
                        {visibleColumns.updatedAt && <th onClick={() => requestSort('updatedAt')} data-testid="sort-col-updated">Ngày sửa {getSortIcon('updatedAt')}</th>}
                        {visibleColumns.aiCheck && <th>Kiểm duyệt tự động</th>}
                        
                        {activeTab === 'hidden_by_admin' && visibleColumns.hiddenReason && <th>Lý do ẩn</th>}
                        {activeTab === 'reported' && visibleColumns.reportCount && <th onClick={() => requestSort('reportCount')}>Báo cáo {getSortIcon('reportCount')}</th>}
                        
                        {visibleColumns.status && <th>Trạng thái</th>}
                        {visibleColumns.actions && <th>Hành động</th>}
                    </tr>
                    <tr className={styles.filterRow}>
                        {visibleColumns.id && (
                            <td>
                                <input 
                                    type="text" 
                                    placeholder="Lọc ID..." 
                                    value={colFilters.id} 
                                    onChange={e => setColFilters({ ...colFilters, id: e.target.value })}
                                    className={styles.colFilterInput}
                                />
                            </td>
                        )}
                        {visibleColumns.image && <td></td>}
                        {visibleColumns.name && (
                            <td>
                                <input 
                                    type="text" 
                                    placeholder="Lọc tiêu đề..." 
                                    value={colFilters.name} 
                                    onChange={e => setColFilters({ ...colFilters, name: e.target.value })}
                                    className={styles.colFilterInput}
                                />
                            </td>
                        )}
                        {visibleColumns.author && (
                            <td>
                                <input 
                                    type="text" 
                                    placeholder="Lọc người đăng..." 
                                    value={colFilters.author} 
                                    onChange={e => setColFilters({ ...colFilters, author: e.target.value })}
                                    className={styles.colFilterInput}
                                />
                            </td>
                        )}
                        {visibleColumns.price && (
                            <td>
                                <input 
                                    type="text" 
                                    placeholder="Lọc giá..." 
                                    value={colFilters.price} 
                                    onChange={e => setColFilters({ ...colFilters, price: e.target.value })}
                                    className={styles.colFilterInput}
                                />
                            </td>
                        )}
                        {visibleColumns.postType && (
                            <td>
                                <select 
                                    value={colFilters.postType} 
                                    onChange={e => setColFilters({ ...colFilters, postType: e.target.value })}
                                    className={styles.colFilterSelect}
                                >
                                    <option value="">Tất cả</option>
                                    <option value="free">THƯỜNG</option>
                                    <option value="boosted">TRẢ PHÍ</option>
                                </select>
                            </td>
                        )}
                        {visibleColumns.createdAt && (
                            <td>
                                <input 
                                    type="text" 
                                    placeholder="Lọc ngày..." 
                                    value={colFilters.createdAt} 
                                    onChange={e => setColFilters({ ...colFilters, createdAt: e.target.value })}
                                    className={styles.colFilterInput}
                                />
                            </td>
                        )}
                        {visibleColumns.updatedAt && (
                            <td>
                                <input 
                                    type="text" 
                                    placeholder="Lọc ngày..." 
                                    value={colFilters.updatedAt} 
                                    onChange={e => setColFilters({ ...colFilters, updatedAt: e.target.value })}
                                    className={styles.colFilterInput}
                                />
                            </td>
                        )}
                        {visibleColumns.aiCheck && <td></td>}
                        {activeTab === 'hidden_by_admin' && visibleColumns.hiddenReason && (
                            <td>
                                <input 
                                    type="text" 
                                    placeholder="Lọc lý do..." 
                                    value={colFilters.hiddenReason} 
                                    onChange={e => setColFilters({ ...colFilters, hiddenReason: e.target.value })}
                                    className={styles.colFilterInput}
                                />
                            </td>
                        )}
                        {activeTab === 'reported' && visibleColumns.reportCount && (
                            <td>
                                <input 
                                    type="text" 
                                    placeholder="Lọc lượt..." 
                                    value={colFilters.reportCount} 
                                    onChange={e => setColFilters({ ...colFilters, reportCount: e.target.value })}
                                    className={styles.colFilterInput}
                                />
                            </td>
                        )}
                        {visibleColumns.status && (
                            <td>
                                <input 
                                    type="text" 
                                    placeholder="Lọc TT..." 
                                    value={colFilters.status} 
                                    onChange={e => setColFilters({ ...colFilters, status: e.target.value })}
                                    className={styles.colFilterInput}
                                />
                            </td>
                        )}
                        {visibleColumns.actions && <td></td>}
                    </tr>
                </thead>
                <tbody>
                    {posts.length > 0 ? (
                        posts.map(post => (
                            <tr key={post.id} className={post.postType === 'boosted' ? styles.boostedRow : ''} data-testid={`post-row-${post.id}`}>
                                {visibleColumns.id && <td className={styles.postIdColumn} data-testid={`cell-id-${post.id}`}>{post.id}</td>}
                                {visibleColumns.image && (
                                    <td>
                                        {post.imageUrls && post.imageUrls[0] && 
                                            <img src={post.imageUrls[0]} alt="" className={styles.tableImage} />
                                        }
                                    </td>
                                )}
                                {visibleColumns.name && (
                                    <td>
                                        <a href={`/san-pham/${post.id}`} target="_blank" rel="noopener noreferrer" data-testid={`post-link-${post.id}`}>{post.name}</a>
                                    </td>
                                )}
                                {visibleColumns.author && (
                                    <td data-testid={`cell-author-${post.id}`}>
                                        {post.authorDisplayName}
                                        <br/><small>{post.authorEmail || ''}</small>
                                    </td>
                                )}
                                {visibleColumns.price && <td>{Number(post.price || 0).toLocaleString()}đ</td>}
                                {visibleColumns.postType && (
                                    <td>
                                        <span className={post.postType === 'boosted' ? styles.typeBoosted : styles.typeFree}>
                                            {post.postType === 'boosted' ? 'TRẢ PHÍ' : 'THƯỜNG'}
                                        </span>
                                    </td>
                                )}
                                {visibleColumns.createdAt && <td>{formatDate(post.createdAt)}</td>}
                                {visibleColumns.updatedAt && <td>{post.updatedAt && post.updatedAt !== post.createdAt ? formatDate(post.updatedAt) : '—'}</td>}
                                {visibleColumns.aiCheck && (
                                    <td>
                                        {post.aiCheckResult ? (
                                            <button 
                                                onClick={() => {
                                                    if (typeof window !== 'undefined' && window.openAiCheckModal) {
                                                        window.openAiCheckModal(post);
                                                    }
                                                }} 
                                                className={styles.infoButton || styles.reviewButton}
                                                style={{
                                                    padding: '4px 8px',
                                                    fontSize: '0.85em',
                                                    backgroundColor: 'transparent',
                                                    border: '1px solid #ffba00',
                                                    color: '#ffba00',
                                                    borderRadius: '4px',
                                                    cursor: 'pointer',
                                                    fontWeight: 'bold',
                                                    transition: 'all 0.2s'
                                                }}
                                            >
                                                Thông tin
                                            </button>
                                        ) : (
                                            <span style={{ color: '#aaa' }}>—</span>
                                        )}
                                    </td>
                                )}

                                {activeTab === 'hidden_by_admin' && visibleColumns.hiddenReason && <td>{post.hiddenReason || 'Không rõ'}</td>}
                                {activeTab === 'reported' && visibleColumns.reportCount && <td data-testid={`cell-report-${post.id}`}>{post.reportCount || 0}</td>}
                                
                                {visibleColumns.status && (
                                    <td data-testid={`cell-status-${post.id}`}>
                                        <span style={{fontWeight: 'bold'}}>{post.status}</span>
                                        {post.editStatus === 'pending' && <p style={{color: 'orange', margin: 0, fontSize: '0.8em'}}>Chờ duyệt sửa</p>}
                                    </td>
                                )}
                                
                                {visibleColumns.actions && <td>{renderActions(post)}</td>}
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan={12} style={{textAlign: 'center'}} data-testid="empty-table-message">
                                Không tìm thấy tin đăng nào phù hợp.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};

export default PostTable;