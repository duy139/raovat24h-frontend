// src/components/Chat/ChatList.jsx

import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getChatroomsListener, hideChatroom, unhideChatroom, deleteChatroom, markAsUnread, markAsRead } from '../../services/chatService';
import { formatRelativeTime } from '../../utils/formatters';
import { FaEllipsisV, FaEye, FaEyeSlash, FaTrash, FaEnvelope, FaSearch } from 'react-icons/fa';
import defaultAvatar from '../../assets/raovat24h_logo.png';
import styles from './Chat.module.css'; 

function ChatList({ onToggleSidebar }) {
    const { userProfile } = useAuth();
    const { chatId: activeChatId } = useParams();
    const [chatrooms, setChatrooms] = useState([]);
    const [loading, setLoading] = useState(true);

    const [viewMode, setViewMode] = useState('normal'); // 'normal' hoặc 'hidden'
    const [showSettingsMenu, setShowSettingsMenu] = useState(false);
    const [activeRoomMenuId, setActiveRoomMenuId] = useState(null);
    const [chatroomSearchQuery, setChatroomSearchQuery] = useState("");
    const [filterTab, setFilterTab] = useState('all'); // 'all' hoặc 'unread'

    // Lắng nghe danh sách phòng chat
    useEffect(() => {
        if (!userProfile) return;

        const unsubscribe = getChatroomsListener(userProfile.uid, (fetchedChatrooms) => {
            setChatrooms(fetchedChatrooms);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [userProfile]);

    // Tự động đánh dấu đã đọc khi xem tin nhắn
    useEffect(() => {
        if (!userProfile || !activeChatId) return;
        markAsRead(activeChatId, userProfile.uid).catch(err => console.error("Lỗi markAsRead:", err));
    }, [activeChatId, userProfile]);

    // Đóng dropdown khi click ra ngoài
    useEffect(() => {
        const closeAllDropdowns = () => {
            setActiveRoomMenuId(null);
            setShowSettingsMenu(false);
        };
        document.addEventListener('click', closeAllDropdowns);
        return () => document.removeEventListener('click', closeAllDropdowns);
    }, []);

    // Lọc danh sách phòng chat theo chế độ hiển thị (Ẩn/Hiện/Xóa), từ khóa tìm kiếm và tab
    const filteredChatrooms = useMemo(() => {
        if (!userProfile) return [];
        return chatrooms.filter(room => {
            const isMember = room.members.includes(userProfile.uid);
            const isHidden = room.hiddenBy && room.hiddenBy.includes(userProfile.uid);
            const isDeleted = room.deletedBy && room.deletedBy.includes(userProfile.uid);
            const isUnread = room.unreadBy && room.unreadBy.includes(userProfile.uid);
            
            let matchesSearch = true;
            if (chatroomSearchQuery.trim()) {
                const displayName = room.otherUser?.displayName || "";
                matchesSearch = displayName.toLowerCase().includes(chatroomSearchQuery.toLowerCase());
            }

            let matchesTab = true;
            if (filterTab === 'unread') {
                matchesTab = isUnread;
            }

            if (viewMode === 'hidden') {
                return isMember && isHidden && matchesSearch && matchesTab;
            } else {
                return isMember && !isHidden && !isDeleted && matchesSearch && matchesTab;
            }
        });
    }, [chatrooms, viewMode, userProfile, chatroomSearchQuery, filterTab]);

    const handleRoomMenuClick = (e, roomId) => {
        e.preventDefault();
        e.stopPropagation();
        setActiveRoomMenuId(activeRoomMenuId === roomId ? null : roomId);
        setShowSettingsMenu(false);
    };

    const handleHeaderMenuClick = (e) => {
        e.stopPropagation();
        setShowSettingsMenu(!showSettingsMenu);
        setActiveRoomMenuId(null);
    };

    if (loading) return <div>Đang tải danh sách chat...</div>;

    return (
        <div className={styles.chatListContainer}>
            <div className={styles.chatListHeader}>
                <h2>Đoạn chat</h2>
                <div className={styles.headerMenuWrapper}>
                    <button className={styles.headerMenuBtn} onClick={handleHeaderMenuClick}>
                        <FaEllipsisV />
                    </button>
                    {showSettingsMenu && (
                        <div className={styles.headerDropdown}>
                            <button onClick={() => setViewMode('normal')}>
                                <FaEnvelope /> Tin nhắn chính
                            </button>
                            <button onClick={() => setViewMode('hidden')}>
                                <FaEyeSlash /> Tin nhắn đã ẩn
                            </button>
                        </div>
                    )}
                </div>
                {/* NÚT "X" CHỈ HIỆN TRÊN MOBILE */}
                <button className={styles.closeSidebarButton} onClick={onToggleSidebar}>
                    &times; 
                </button>
            </div>
            
            <div className={styles.chatListSearchWrapper}>
                <div className={styles.chatListSearchInput}>
                    <FaSearch className={styles.searchIcon} />
                    <input 
                        type="text" 
                        placeholder="Tìm kiếm cuộc trò chuyện..." 
                        value={chatroomSearchQuery}
                        onChange={(e) => setChatroomSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {/* Các Tab lọc: Tất cả | Chưa đọc */}
            <div className={styles.chatListTabs}>
                <button 
                    className={`${styles.chatListTabBtn} ${filterTab === 'all' ? styles.activeTab : ''}`}
                    onClick={() => setFilterTab('all')}
                >
                    Tất cả
                </button>
                <button 
                    className={`${styles.chatListTabBtn} ${filterTab === 'unread' ? styles.activeTab : ''}`}
                    onClick={() => setFilterTab('unread')}
                >
                    Chưa đọc
                </button>
            </div>

            <div className={styles.chatList}>
                {filteredChatrooms.length > 0 ? (
                    filteredChatrooms.map(room => {
                        const isUnread = room.unreadBy && room.unreadBy.includes(userProfile.uid);
                        return (
                            <Link 
                                key={room.id} 
                                to={`/tin-nhan/${room.id}`} 
                                data-testid="chat-item"
                                className={`${styles.chatItem} ${room.id === activeChatId ? styles.active : ''} ${isUnread ? styles.unread : ''}`}
                            >
                                <div className={styles.avatarStack}>
                                    {/* 1. Avatar User */}
                                    <img 
                                        src={room.otherUser?.avatarUrl || defaultAvatar}
                                        alt={room.otherUser?.displayName} 
                                        className={styles.avatar} 
                                    />
                                    {/* 2. Ảnh Sản phẩm (nếu có) */}
                                    {room.productInfo?.imageUrl && (
                                        <img
                                            src={room.productInfo.imageUrl}
                                            alt="Sản phẩm"
                                            className={styles.productCover}
                                        />
                                    )}
                                </div>
                                <div className={styles.chatInfo}>
                                    <p className={styles.chatName}>{room.otherUser?.displayName || 'Người dùng đã xóa'}</p>
                                    <p className={styles.lastMessage}>{room.lastMessage?.text || 'Bắt đầu cuộc trò chuyện'}</p>
                                </div>
                                <div className={styles.itemMeta}>
                                    {room.lastMessage?.sentAt && (
                                        <span className={styles.chatItemTimestamp}>
                                            {formatRelativeTime(room.lastMessage.sentAt)}
                                        </span>
                                    )}
                                    {isUnread && <span className={styles.unreadBadge}></span>}
                                </div>

                                <div className={styles.itemMenuWrapper}>
                                    <button className={styles.itemMenuBtn} onClick={(e) => handleRoomMenuClick(e, room.id)}>
                                        <FaEllipsisV />
                                    </button>
                                    {activeRoomMenuId === room.id && (
                                        <div className={styles.itemDropdown}>
                                            {viewMode === 'normal' ? (
                                                <>
                                                    <button onClick={() => hideChatroom(room.id, userProfile.uid)}>
                                                        <FaEyeSlash /> Ẩn tin nhắn
                                                    </button>
                                                    <button onClick={() => { if (window.confirm("Bạn có chắc muốn xóa lịch sử đoạn chat này không?")) deleteChatroom(room.id, userProfile.uid); }}>
                                                        <FaTrash /> Xóa đoạn chat
                                                    </button>
                                                    <button onClick={() => markAsUnread(room.id, userProfile.uid)}>
                                                        <FaEnvelope /> Chưa đọc
                                                    </button>
                                                </>
                                            ) : (
                                                <button onClick={() => unhideChatroom(room.id, userProfile.uid)}>
                                                    <FaEye /> Hủy ẩn tin nhắn
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </Link>
                        );
                    })
                ) : (
                    <div className={styles.emptyList}>Không có cuộc trò chuyện nào.</div>
                )}
            </div>
        </div>
    );
}

export default ChatList;