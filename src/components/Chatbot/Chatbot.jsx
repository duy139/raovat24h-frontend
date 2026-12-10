import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FaRobot, FaPaperPlane, FaTimes, FaTrash, FaRegCommentDots, FaArrowLeft, FaInfoCircle, FaComments } from 'react-icons/fa';
import { useAuth } from '../../contexts/AuthContext';
import { getChatroomsListener, getMessagesListener, sendMessage, confirmDeal } from '../../services/chatService';
import { getPublicUserProfile } from '../../services/userService';
import { db } from '../../firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import { formatRelativeTime } from '../../utils/formatters';
import apiClient from '../../api/api';
import './Chatbot.css';
import defaultAvatar from '../../assets/raovat24h_logo.png';

function Chatbot() {
    const navigate = useNavigate();
    const { userProfile } = useAuth();

    // Bong bóng chatbot nổi (Floating bubble)
    const [isBubbleVisible, setIsBubbleVisible] = useState(() => {
        return localStorage.getItem('chatbot_bubble_visible') !== 'false';
    });
    const [isOpen, setIsOpen] = useState(false);

    // Quản lý Tab: 'chat' (Đoạn chat) hoặc 'bot' (Chatbot hỗ trợ)
    const [activeTab, setActiveTab] = useState(() => {
        return localStorage.getItem('chatbot_active_tab') || 'chat';
    });

    // --- AI CHATBOT STATES ---
    const [messages, setMessages] = useState([
        { 
            sender: 'bot', 
            text: 'Xin chào! Mình là RaoVat24H Assistant. Mình có thể giúp gì cho bạn hôm nay? 😊' 
        }
    ]);
    const [inputValue, setInputValue] = useState('');
    const [loading, setLoading] = useState(false);
    const [showTermsModal, setShowTermsModal] = useState(false);
    const [isTermsAccepted, setIsTermsAccepted] = useState(() => {
        return localStorage.getItem('chatbot_terms_accepted') === 'true';
    });
    const [pendingMessage, setPendingMessage] = useState(null);

    // --- QUICK CHATROOMS LIST & MINI CHATROOM STATES ---
    const [chatrooms, setChatrooms] = useState([]);
    const [chatroomsLoading, setChatroomsLoading] = useState(true);
    const [activeChatroomId, setActiveChatroomId] = useState(null);
    const [miniMessages, setMiniMessages] = useState([]);
    const [miniNewMessage, setMiniNewMessage] = useState('');
    const [miniOtherUser, setMiniOtherUser] = useState(null);
    const [isMiniDealConfirmed, setIsMiniDealConfirmed] = useState(false);
    const [isConfirmDealModalOpen, setIsConfirmDealModalOpen] = useState(false);
    const [miniClientPrompts, setMiniClientPrompts] = useState([]);

    const messagesEndRef = useRef(null);
    const miniMessagesEndRef = useRef(null);

    const quickQuestions = [
        "Làm sao để đăng tin?",
        "Gói tin VIP & Đẩy tin là gì?",
        "Tài khoản bị khóa phải làm sao?",
        "Làm sao để tải app di động?",
        "Làm thế nào để giao dịch an toàn?",
        "Chính sách bảo mật là gì?"
    ];

    // Ghi nhớ ẩn hiện bong bóng
    useEffect(() => {
        localStorage.setItem('chatbot_bubble_visible', isBubbleVisible.toString());
    }, [isBubbleVisible]);

    // Ghi nhớ tab hoạt động
    useEffect(() => {
        localStorage.setItem('chatbot_active_tab', activeTab);
    }, [activeTab]);

    // Tự động cuộn xuống dưới cùng của bot chat
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (isOpen && activeTab === 'bot') {
            scrollToBottom();
        }
    }, [messages, loading, isOpen, activeTab]);

    // Tự động cuộn xuống dưới cùng của mini chatroom
    const scrollMiniToBottom = () => {
        miniMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (activeChatroomId) {
            scrollMiniToBottom();
        }
    }, [miniMessages, miniClientPrompts, activeChatroomId]);

    // --- LẮNG NGHE DANH SÁCH PHÒNG CHAT ---
    useEffect(() => {
        if (!userProfile || activeTab !== 'chat') return;
        setChatroomsLoading(true);
        const unsubscribe = getChatroomsListener(userProfile.uid, (fetchedRooms) => {
            // Lọc bỏ tin đã xóa của người dùng
            const activeRooms = fetchedRooms.filter(room => {
                return !(room.deletedBy && room.deletedBy.includes(userProfile.uid));
            });
            setChatrooms(activeRooms);
            setChatroomsLoading(false);
        });
        return () => unsubscribe();
    }, [userProfile, activeTab]);

    // --- LẮNG NGHE TIN NHẮN TRONG MINI CHATROOM ---
    useEffect(() => {
        if (!activeChatroomId) return;
        const unsubscribe = getMessagesListener(activeChatroomId, (fetchedMsgs) => {
            setMiniMessages(fetchedMsgs);
        });
        return () => unsubscribe();
    }, [activeChatroomId]);

    // --- TẢI CHI TIẾT MINI CHATROOM ---
    useEffect(() => {
        const loadMiniDetails = async () => {
            if (!activeChatroomId || !userProfile) return;
            const room = chatrooms.find(r => r.id === activeChatroomId);
            if (room) {
                const otherUserId = room.members.find(id => id !== userProfile.uid);
                if (otherUserId) {
                    const profile = await getPublicUserProfile(otherUserId);
                    setMiniOtherUser(profile);
                    
                    if (room.productId) {
                        const dealId = `${otherUserId}_${userProfile.uid}_${room.productId}`;
                        const dealSnap = await getDoc(doc(db, "successful_deals", dealId));
                        setIsMiniDealConfirmed(dealSnap.exists());
                    }
                }
            }
        };
        loadMiniDetails();
    }, [activeChatroomId, chatrooms, userProfile]);

    // --- EFFECT QUẢN LÝ TIN NHẮN THĂM HỎI TỰ ĐỘNG MINI CHAT ---
    useEffect(() => {
        setMiniClientPrompts([]);
        if (!activeChatroomId || isMiniDealConfirmed) return;

        const initialPrompt = {
            id: `mini_prompt_initial_${activeChatroomId}`,
            text: "Hai bạn đã trao đổi giao dịch thành công chưa? Hãy xác nhận để đánh giá uy tín.",
            createdAt: new Date(),
        };
        setMiniClientPrompts([initialPrompt]);

        const interval = setInterval(() => {
            if (!isMiniDealConfirmed) {
                setMiniClientPrompts(prev => [
                    ...prev,
                    {
                        id: `mini_prompt_${Date.now()}`,
                        text: "Hai bạn đã tiến hành trao đổi chưa? Hãy xác nhận giao dịch nhé.",
                        createdAt: new Date(),
                    }
                ]);
            }
        }, 5 * 60 * 1000);

        return () => clearInterval(interval);
    }, [activeChatroomId, isMiniDealConfirmed]);

    // --- GỘP TIN NHẮN MINI CHATROOM ---
    const allMiniMessages = useMemo(() => {
        const dbMsgs = miniMessages.map(m => ({ ...m, isClientPrompt: false }));
        const prompts = miniClientPrompts.map(p => ({ ...p, isClientPrompt: true }));

        const getTimestampMs = (msg) => {
            if (msg.createdAt) {
                if (msg.createdAt.toDate) return msg.createdAt.toDate().getTime();
                if (msg.createdAt instanceof Date) return msg.createdAt.getTime();
                if (typeof msg.createdAt === 'string') return new Date(msg.createdAt).getTime();
                if (msg.createdAt.seconds) return msg.createdAt.seconds * 1000;
            }
            return Date.now();
        };

        return [...dbMsgs, ...prompts].sort((a, b) => getTimestampMs(a) - getTimestampMs(b));
    }, [miniMessages, miniClientPrompts]);

    // --- AI BOT LOGIC SEND ---
    const sendActualMessage = async (text) => {
        const userMessage = { sender: 'user', text };
        setMessages(prev => [...prev, userMessage]);
        setInputValue('');
        setLoading(true);

        try {
            const chatHistory = messages
                .filter((_, idx) => idx > 0)
                .map(msg => ({
                    sender: msg.sender,
                    text: msg.text
                }));

            const response = await apiClient.post('/ai/chatbot', { 
                message: text, 
                history: chatHistory 
            });

            const botReply = { 
                sender: 'bot', 
                text: response.data.reply || 'Mình gặp lỗi nhỏ, bạn hỏi lại nhé!' 
            };
            setMessages(prev => [...prev, botReply]);
        } catch (error) {
            console.error("Lỗi khi kết nối Chatbot:", error);
            const errorMessage = { 
                sender: 'bot', 
                text: 'Không thể kết nối đến máy chủ Trợ lý ảo. Vui lòng kiểm tra lại mạng hoặc thử lại sau! 😢' 
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setLoading(false);
        }
    };

    const handleSendMessage = async (text) => {
        if (!text.trim() || loading) return;

        if (!isTermsAccepted) {
            setPendingMessage(text);
            setShowTermsModal(true);
            return;
        }

        await sendActualMessage(text);
    };

    const handleClearHistory = () => {
        if (window.confirm("Bạn có muốn xóa toàn bộ lịch sử trợ lý AI này không?")) {
            setMessages([
                { 
                    sender: 'bot', 
                    text: 'Lịch sử cuộc trò chuyện đã được dọn dẹp. Mình có thể giúp gì thêm cho bạn? 😊' 
                }
            ]);
        }
    };

    // --- MINI CHATROOM LOGIC SEND ---
    const handleSendMiniText = async (e) => {
        e.preventDefault();
        if (miniNewMessage.trim() === "" || !userProfile || !activeChatroomId) return;

        const messageData = {
            type: 'text',
            text: miniNewMessage,
            senderId: userProfile.uid,
        };

        try {
            await sendMessage(activeChatroomId, messageData);
            setMiniNewMessage("");
        } catch (error) {
            console.error("Lỗi khi gửi tin nhắn mini:", error);
        }
    };

    const handleConfirmMiniDealSubmit = async () => {
        try {
            const otherUserId = miniOtherUser.uid || miniOtherUser.id;
            const room = chatrooms.find(r => r.id === activeChatroomId);
            await confirmDeal(otherUserId, userProfile.uid, room.productId);
            setIsMiniDealConfirmed(true);
            setMiniClientPrompts([]); // Xóa các tin nhắn ảo
            alert("Đã xác nhận giao dịch thành công! Hai bạn có thể đánh giá uy tín của đối phương.");
        } catch (error) {
            console.error("Lỗi xác nhận giao dịch:", error);
            alert("Xác nhận thất bại. Vui lòng thử lại sau.");
        }
    };

    if (!isBubbleVisible) {
        return (
            <div className="chatbot-toggle-handle" onClick={() => setIsBubbleVisible(true)} title="Hiện bong bóng chat">
                <FaRegCommentDots size={16} />
            </div>
        );
    }

    const currentRoomInfo = activeChatroomId ? chatrooms.find(r => r.id === activeChatroomId) : null;
    const isMiniSeller = currentRoomInfo && currentRoomInfo.members && currentRoomInfo.members[1] === userProfile?.uid;

    return (
        <div className="chatbot-wrapper">
            {/* Nút bong bóng nổi */}
            {!isOpen && (
                <div className="chatbot-bubble-container">
                    <button className="chatbot-bubble-btn" onClick={() => setIsOpen(true)} aria-label="Mở chat">
                        <FaRegCommentDots className="chatbot-bubble-icon" />
                    </button>
                    <button className="chatbot-bubble-close-btn" onClick={() => setIsBubbleVisible(false)} title="Ẩn nút chat">
                        <FaTimes />
                    </button>
                </div>
            )}

            {/* Cửa sổ chatbox */}
            {isOpen && (
                <div className="chatbot-window">
                    {/* Thanh tiêu đề cửa sổ */}
                    <div className="chatbot-window-topbar">
                        <span>Trò chuyện nhanh</span>
                        <button className="chatbot-window-close-btn-new" onClick={() => setIsOpen(false)} title="Thu nhỏ">
                            <FaTimes />
                        </button>
                    </div>
                    {/* Tabs Navigation */}
                    <div className="chatbot-tabs">
                        <button 
                            className={`chatbot-tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
                            onClick={() => { setActiveTab('chat'); setActiveChatroomId(null); }}
                        >
                            Đoạn chat
                        </button>
                        <button 
                            className={`chatbot-tab-btn ${activeTab === 'bot' ? 'active' : ''}`}
                            onClick={() => setActiveTab('bot')}
                        >
                            Chatbot hỗ trợ
                        </button>
                    </div>

                    {/* VIEW TAB 1: ĐOẠN CHAT */}
                    {activeTab === 'chat' && (
                        <div className="chatbot-tab-content">
                            {!userProfile ? (
                                <div className="chatbot-empty-state">
                                    <FaComments size={32} color="#cbd5e1" />
                                    <p>Vui lòng đăng nhập để xem tin nhắn</p>
                                </div>
                            ) : activeChatroomId ? (
                                /* MINI CHATROOM VIEW */
                                <div className="mini-chatroom-container">
                                    {/* Header mini chat */}
                                    <div className="mini-chat-header">
                                        <button className="mini-chat-back-btn" onClick={() => setActiveChatroomId(null)}>
                                            <FaArrowLeft />
                                        </button>
                                        {miniOtherUser && (
                                            <div className="mini-chat-user" onClick={() => navigate(`/user/${miniOtherUser.uid || miniOtherUser.id}`)}>
                                                <img src={miniOtherUser.avatarUrl || defaultAvatar} alt={miniOtherUser.displayName} />
                                                <div>
                                                    <h4>{miniOtherUser.displayName}</h4>
                                                    <span className="mini-chat-status">Đang hoạt động</span>
                                                </div>
                                            </div>
                                        )}
                                        {isMiniSeller && (
                                            <button 
                                                className={`mini-deal-btn ${isMiniDealConfirmed ? 'confirmed' : ''}`}
                                                disabled={isMiniDealConfirmed}
                                                onClick={() => setIsConfirmDealModalOpen(true)}
                                            >
                                                {isMiniDealConfirmed ? "✓ Đã bán" : "Đã bán?"}
                                            </button>
                                        )}
                                    </div>

                                    {/* Product bar mini chat */}
                                    {currentRoomInfo?.productInfo && (
                                        <Link to={`/san-pham/${currentRoomInfo.productId}`} className="mini-chat-product-bar">
                                            <img src={currentRoomInfo.productInfo.imageUrl || defaultAvatar} alt="Product" />
                                            <div>
                                                <h5>{currentRoomInfo.productInfo.name}</h5>
                                                <span>{currentRoomInfo.productInfo.price?.toLocaleString()} đ</span>
                                            </div>
                                        </Link>
                                    )}

                                    {/* Messages list mini chat */}
                                    <div className="mini-chat-body">
                                        {allMiniMessages.map((msg) => {
                                            if (msg.isClientPrompt) {
                                                return (
                                                    <div key={msg.id} className="mini-system-prompt">
                                                        <FaInfoCircle className="mini-prompt-icon" />
                                                        <div>
                                                            <p>{msg.text}</p>
                                                            <button onClick={() => setIsConfirmDealModalOpen(true)}>
                                                                Xác nhận giao dịch thành công
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            }
                                            const isMe = msg.senderId === userProfile.uid;
                                            return (
                                                <div key={msg.id} className={`mini-msg-row ${isMe ? 'sent' : 'received'}`}>
                                                    <div className="mini-msg-bubble">
                                                        {msg.type === 'image' ? (
                                                            <img src={msg.imageUrl} alt="Sent" className="mini-msg-image" />
                                                        ) : (
                                                            msg.text
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        <div ref={miniMessagesEndRef} />
                                    </div>

                                    {/* Input mini chat */}
                                    <form onSubmit={handleSendMiniText} className="mini-chat-input-form">
                                        <input 
                                            type="text" 
                                            placeholder="Nhập tin nhắn..." 
                                            value={miniNewMessage}
                                            onChange={(e) => setMiniNewMessage(e.target.value)}
                                        />
                                        <button type="submit" disabled={!miniNewMessage.trim()}>Gửi</button>
                                    </form>
                                </div>
                            ) : (
                                /* CHATROOMS LIST VIEW */
                                <div className="mini-chat-list">
                                    {chatroomsLoading ? (
                                        <div className="chatbot-empty-state"><p>Đang tải tin nhắn...</p></div>
                                    ) : chatrooms.length > 0 ? (
                                        chatrooms.map(room => {
                                            const isUnread = room.unreadBy && room.unreadBy.includes(userProfile.uid);
                                            return (
                                                <div 
                                                    key={room.id} 
                                                    className={`mini-chat-item ${isUnread ? 'unread' : ''}`}
                                                    onClick={() => setActiveChatroomId(room.id)}
                                                >
                                                    <div className="mini-avatar-stack">
                                                        <img src={room.otherUser?.avatarUrl || defaultAvatar} alt="User" className="mini-avatar" />
                                                        {room.productInfo?.imageUrl && (
                                                            <img src={room.productInfo.imageUrl} alt="Product" className="mini-prod-avatar" />
                                                        )}
                                                    </div>
                                                    <div className="mini-chat-info">
                                                        <span className="mini-chat-name">{room.otherUser?.displayName || 'Người dùng'}</span>
                                                        <span className="mini-chat-last-msg">{room.lastMessage?.text || 'Bắt đầu cuộc trò chuyện'}</span>
                                                    </div>
                                                    <div className="mini-chat-meta">
                                                        {room.lastMessage?.sentAt && (
                                                            <span className="mini-chat-time">{formatRelativeTime(room.lastMessage.sentAt)}</span>
                                                        )}
                                                        {isUnread && <span className="mini-chat-unread-dot"></span>}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="chatbot-empty-state">
                                            <FaComments size={32} color="#cbd5e1" />
                                            <p>Chưa có cuộc trò chuyện nào.</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* VIEW TAB 2: CHATBOT AI */}
                    {activeTab === 'bot' && (
                        <div className="chatbot-tab-content flex-column">
                            {/* Header AI chatbot */}
                            <div className="chatbot-header">
                                <div className="chatbot-header-info">
                                    <div className="chatbot-avatar-wrapper">
                                        <FaRobot className="chatbot-header-avatar" />
                                        <span className="chatbot-online-dot"></span>
                                    </div>
                                    <div>
                                        <h4 className="chatbot-header-title">RaoVat24H Assistant</h4>
                                        <span className="chatbot-header-subtitle">Hỗ trợ 24/7 (AI)</span>
                                    </div>
                                </div>
                                <div className="chatbot-header-actions">
                                    <button className="chatbot-action-btn delete-btn" onClick={handleClearHistory} title="Xóa lịch sử">
                                        <FaTrash />
                                    </button>
                                </div>
                            </div>

                            {/* Messages AI chatbot */}
                            <div className="chatbot-body">
                                <div className="chatbot-messages-list">
                                    {messages.map((msg, index) => (
                                        <div key={index} className={`chatbot-message-row ${msg.sender === 'user' ? 'user' : 'bot'}`}>
                                            <div className="chatbot-message-bubble">
                                                {msg.text}
                                            </div>
                                        </div>
                                    ))}
                                    {loading && (
                                        <div className="chatbot-message-row bot">
                                            <div className="chatbot-message-bubble loading">
                                                <span className="dot"></span>
                                                <span className="dot"></span>
                                                <span className="dot"></span>
                                            </div>
                                        </div>
                                    )}
                                    <div ref={messagesEndRef} />
                                </div>
                            </div>

                            {/* Suggestions AI chatbot */}
                            <div className="chatbot-quick-replies">
                                {quickQuestions.map((q, idx) => (
                                    <button 
                                        key={idx} 
                                        className="quick-reply-tag" 
                                        onClick={() => handleSendMessage(q)}
                                        disabled={loading}
                                    >
                                        {q}
                                    </button>
                                ))}
                            </div>

                            {/* Input AI chatbot */}
                            <form 
                                className="chatbot-input-form" 
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSendMessage(inputValue);
                                }}
                            >
                                <input 
                                    type="text" 
                                    className="chatbot-input-field" 
                                    placeholder="Nhập câu hỏi..." 
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    disabled={loading}
                                />
                                <button type="submit" className="chatbot-send-btn" disabled={!inputValue.trim() || loading}>
                                    <FaPaperPlane />
                                </button>
                            </form>
                        </div>
                    )}
                </div>
            )}

            {/* --- TERMS AND CONDITIONS MODAL AI CHATBOT --- */}
            {showTermsModal && (
                <div className="chatbot-terms-overlay">
                    <div className="chatbot-terms-card">
                        <h3 className="chatbot-terms-title">Điều khoản sử dụng Chatbot AI</h3>
                        <p className="chatbot-terms-text">
                            Bằng việc sử dụng Trợ lý ảo AI của RaoVat24H, bạn đồng ý rằng:
                            <br /><br />
                            1. Trợ lý AI cung cấp các thông tin mang tính chất tham khảo, hỗ trợ sử dụng dịch vụ của RaoVat24H.
                            <br />
                            2. Không sử dụng các từ ngữ tục tĩu, xúc phạm hoặc spam nội dung.
                            <br />
                            3. Thông tin cuộc hội thoại sẽ được bảo mật nhằm cải thiện chất lượng dịch vụ.
                        </p>
                        <div className="chatbot-terms-actions">
                            <button type="button" className="chatbot-terms-btn cancel" onClick={() => { setShowTermsModal(false); setPendingMessage(null); }}>
                                Hủy bỏ
                            </button>
                            <button 
                                type="button" 
                                className="chatbot-terms-btn accept" 
                                onClick={() => {
                                    localStorage.setItem('chatbot_terms_accepted', 'true');
                                    setIsTermsAccepted(true);
                                    setShowTermsModal(false);
                                    if (pendingMessage) {
                                        const msg = pendingMessage;
                                        setPendingMessage(null);
                                        setTimeout(() => sendActualMessage(msg), 100);
                                    }
                                }}
                            >
                                Đồng ý
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- MODAL CONFIRM DEAL TRONG MINI CHATROOM --- */}
            {isConfirmDealModalOpen && currentRoomInfo && miniOtherUser && (
                <div className="chatbot-terms-overlay">
                    <div className="chatbot-terms-card">
                        <h3 className="chatbot-terms-title">Xác nhận giao dịch thành công</h3>
                        <p className="chatbot-terms-text" style={{ fontSize: '0.88rem' }}>
                            Bạn và đối phương <strong>{miniOtherUser.displayName}</strong> đã giao dịch thành công sản phẩm <strong>"{currentRoomInfo.productInfo?.name}"</strong> chưa?
                            <br /><br />
                            Xác nhận này sẽ cho phép hai bên đánh giá uy tín trên trang cá nhân của nhau.
                        </p>
                        <div className="chatbot-terms-actions">
                            <button type="button" className="chatbot-terms-btn cancel" onClick={() => setIsConfirmDealModalOpen(false)}>
                                Chưa xong
                            </button>
                            <button 
                                type="button" 
                                className="chatbot-terms-btn accept" 
                                style={{ backgroundColor: '#28a745' }}
                                onClick={() => {
                                    handleConfirmMiniDealSubmit();
                                    setIsConfirmDealModalOpen(false);
                                }}
                            >
                                Xác nhận thành công
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Chatbot;
