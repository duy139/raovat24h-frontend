// src/components/Chat/ChatWindow.jsx

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { getMessagesListener, sendMessage, confirmDeal } from "../../services/chatService";
import { getPublicUserProfile } from "../../services/userService";
import { uploadImages } from '../../services/cloudinaryService';
import { getPostById } from '../../services/postService';
import styles from "./Chat.module.css";
import { db } from "../../firebase/config";
import { doc, getDoc, collection, addDoc, updateDoc, increment, serverTimestamp, query, where, getDocs, onSnapshot } from "firebase/firestore";
import { FaEllipsisV, FaImage, FaFlag, FaCamera, FaTimes, FaInfoCircle, FaSearch, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { IoChatboxEllipses } from "react-icons/io5";
import defaultAvatar from '../../assets/raovat24h_logo.png';

import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";

function ChatWindow({ onToggleSidebar }) {
  const { chatId } = useParams();
  const { userProfile } = useAuth();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [otherUser, setOtherUser] = useState(null);
  const [chatroomInfo, setChatroomInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // --- STATE MỚI ĐỂ LƯU DỮ LIỆU "LIVE" CỦA SẢN PHẨM ---
  const [liveProductData, setLiveProductData] = useState(null);

  const [hasNewMessage, setHasNewMessage] = useState(false);
  const chatContainerRef = useRef(null);
  const fileInputRef = useRef(null);

  // --- STATE ĐIỀU KHIỂN LIGHTBOX ---
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImageIndex, setLightboxImageIndex] = useState(0);

  // --- STATE MỚI CHO KÉO THẢ ẢNH ---
  const [isDragging, setIsDragging] = useState(false);

  // --- STATE MỚI CHO MENU DROPDOWN & DEALS ---
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [isDealConfirmed, setIsDealConfirmed] = useState(false);

  // --- STATE BÁO CÁO NGƯỜI DÙNG & TIN ĐĂNG ---
  const [isReportUserModalOpen, setIsReportUserModalOpen] = useState(false);
  const [reportUserReason, setReportUserReason] = useState("");
  const [reportUserImageFile, setReportUserImageFile] = useState(null);
  const [reportUserImagePreview, setReportUserImagePreview] = useState("");
  const [submittingUserReport, setSubmittingUserReport] = useState(false);

  const [isReportPostModalOpen, setIsReportPostModalOpen] = useState(false);
  const [reportPostReason, setReportPostReason] = useState("");
  const [reportPostImageFile, setReportPostImageFile] = useState(null);
  const [reportPostImagePreview, setReportPostImagePreview] = useState("");
  const [submittingPostReport, setSubmittingPostReport] = useState(false);

  // --- STATE CHO TIN NHẮN TỰ ĐỘNG CLIENT-SIDE & MODAL XÁC NHẬN ---
  const [isConfirmDealModalOpen, setIsConfirmDealModalOpen] = useState(false);
  const [clientPrompts, setClientPrompts] = useState([]);

  // --- STATE CHO RIGHT SIDEBAR VÀ TÌM KIẾM TIN NHẮN ---
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [messageSearchQuery, setMessageSearchQuery] = useState("");
  const [isMessageSearching, setIsMessageSearching] = useState(false);

  useEffect(() => {
    let unsubscribeDeal = null;
    const fetchChatData = async () => {
      if (!chatId || !userProfile) return;
      setLoading(true);
      try {
        const chatroomRef = doc(db, "chatrooms", chatId);
        const docSnap = await getDoc(chatroomRef);

        if (docSnap.exists()) {
          const roomData = { id: docSnap.id, ...docSnap.data() };
          setChatroomInfo(roomData);

          const otherUserId = roomData.members.find(
            (id) => id !== userProfile.uid
          );
          if (otherUserId) {
            const otherProfile = await getPublicUserProfile(otherUserId);
            setOtherUser(otherProfile);
            
            // Lắng nghe real-time xem đã có deal thành công hay chưa
            if (roomData.productId) {
              const q = query(
                collection(db, "successful_deals"),
                where("productId", "==", roomData.productId)
              );
              unsubscribeDeal = onSnapshot(q, (snapshot) => {
                setIsDealConfirmed(!snapshot.empty);
              });
            }
          }
          
          if (roomData.productId) {
              const product = await getPostById(roomData.productId);
              setLiveProductData(product); // Lưu dữ liệu live vào state
          }
        }
      } catch (error) {
        console.error("Lỗi khi tải thông tin chat:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchChatData();

    return () => {
      if (unsubscribeDeal) {
        unsubscribeDeal();
      }
    };
  }, [chatId, userProfile]);

  // --- EFFECT QUẢN LÝ TIN NHẮN THĂM HỎI TỰ ĐỘNG CLIENT-SIDE ---
  useEffect(() => {
    setClientPrompts([]);
    if (!chatId || isDealConfirmed) return;

    // Thêm tin nhắn đầu tiên khi mở đoạn chat
    const initialPrompt = {
      id: `prompt_initial_${chatId}`,
      text: "Hai bạn đã trao đổi giao dịch thành công chưa? Hãy xác nhận để đánh giá uy tín của nhau.",
      createdAt: new Date(),
    };
    setClientPrompts([initialPrompt]);

    // Thêm tin nhắn định kỳ 5 phút/lần
    const interval = setInterval(() => {
      if (!isDealConfirmed) {
        setClientPrompts(prev => [
          ...prev,
          {
            id: `prompt_${Date.now()}`,
            text: "Hai bạn đã tiến hành trao đổi chưa? Xác nhận giao dịch để đánh giá lẫn nhau nhé.",
            createdAt: new Date(),
          }
        ]);
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [chatId, isDealConfirmed]);

  // Listener tin nhắn
  useEffect(() => {
    if (!chatId) return;
    const unsubscribe = getMessagesListener(chatId, (fetchedMessages) => {
      if (chatContainerRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
        const isScrolledUp = scrollHeight - scrollTop > clientHeight + 100;
        
        if (isScrolledUp && fetchedMessages.length > messages.length) {
          setHasNewMessage(true);
        } else if (!isScrolledUp) {
          setHasNewMessage(false);
        }
      }
      setMessages(fetchedMessages);
    });
    return () => unsubscribe();
  }, [chatId, messages.length]);

  // Đóng dropdown header khi click ra ngoài
  useEffect(() => {
    const closeHeaderMenu = () => {
      setShowHeaderMenu(false);
    };
    document.addEventListener("click", closeHeaderMenu);
    return () => document.removeEventListener("click", closeHeaderMenu);
  }, []);

  // Tự động cuộn khi messages thay đổi (nếu không có tin mới chờ)
  useEffect(() => {
    if (!hasNewMessage) {
      scrollToBottom("auto");
    }
  }, [messages, hasNewMessage]);

  const scrollToBottom = (behavior = "smooth") => {
    chatContainerRef.current?.scrollTo({
      top: chatContainerRef.current.scrollHeight,
      behavior,
    });
    setHasNewMessage(false);
  };

  useEffect(() => {
    if (!loading && chatId) {
      const timer = setTimeout(() => {
        scrollToBottom("auto");
      }, 0); 
      return () => clearTimeout(timer);
    }
  }, [chatId, loading]);
  
  const handleScroll = () => {
    if (chatContainerRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
        const isAtBottom = scrollHeight - scrollTop <= clientHeight + 5; 
        if (isAtBottom) {
            setHasNewMessage(false);
        }
    }
  };

  // --- LIGHTBOX IMAGES ---
  const imageMessages = messages.filter(msg => msg.type === 'image').map(msg => ({
    src: msg.imageUrl,
  }));
    
  const handleImageClick = useCallback((clickedImageUrl) => {
    const imageIndex = imageMessages.findIndex(img => img.src === clickedImageUrl);
    if (imageIndex > -1) {
        setLightboxImageIndex(imageIndex);
        setLightboxOpen(true);
    }
  }, [imageMessages]);

  // --- HÀM GỬI TIN NHẮN CHỮ ---
  const handleSendText = async (e) => {
    e.preventDefault();
    if (newMessage.trim() === "" || !userProfile) return;

    const messageData = {
        type: 'text',
        text: newMessage,
        senderId: userProfile.uid,
    };
    
    try {
      await sendMessage(chatId, messageData);
      setNewMessage("");
    } catch (error) {
      console.error("Lỗi khi gửi tin nhắn:", error);
    }
  };

  // --- HÀM XỬ LÝ CHỌN VÀ GỬI ẢNH ---
  const handleImageSend = async (files) => {
    if (!files || files.length === 0) return;

    const imageFile = files[0];
    if (!imageFile.type.startsWith('image/')) {
        alert("Vui lòng chỉ gửi tập tin ảnh.");
        return;
    }

    try {
        const imageUrls = await uploadImages([imageFile]);
        if (imageUrls.length === 0) throw new Error("Upload ảnh thất bại.");

        const messageData = {
            type: 'image',
            imageUrl: imageUrls[0],
            senderId: userProfile.uid,
        };

        await sendMessage(chatId, messageData);

    } catch (error) {
        console.error("Lỗi khi gửi ảnh:", error);
        alert("Gửi ảnh thất bại, vui lòng thử lại.");
    }
  };
  
  const handleFileInputChange = (e) => {
      handleImageSend(Array.from(e.target.files));
      e.target.value = null;
  };
  
  // --- DRAG AND DROP ---
  const handleDragOver = (e) => {
      e.preventDefault(); 
      e.stopPropagation();
      setIsDragging(true);
  };

  const handleDragLeave = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.currentTarget.contains(e.relatedTarget)) return;
      setIsDragging(false);
  };
  
  const handleDrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          handleImageSend(Array.from(e.dataTransfer.files));
          e.dataTransfer.clearData();
      }
  };

  // --- LOGIC XÁC NHẬN GIAO DỊCH THÀNH CÔNG ---
  const handleConfirmDealClick = (e) => {
    e.stopPropagation();
    setIsConfirmDealModalOpen(true);
  };

  const handleConfirmDealSubmit = async () => {
    try {
      const otherUserId = otherUser.uid || otherUser.id;
      await confirmDeal(otherUserId, userProfile.uid, chatroomInfo.productId);
      setIsDealConfirmed(true);
      setClientPrompts([]); // Xóa sạch các tin nhắn ảo thăm hỏi khi đã chốt deal
      
      // Tự động gửi tin nhắn hệ thống vào khung chat
      const systemMessage = {
        type: 'system',
        text: `${userProfile.displayName || "Người dùng"} đã xác nhận trao đổi thành công sản phẩm.`,
        senderId: 'system',
      };
      await sendMessage(chatId, systemMessage);

      alert("Đã xác nhận giao dịch thành công! Bây giờ hai người đã có quyền đánh giá lẫn nhau trên trang cá nhân.");
    } catch (error) {
      console.error("Lỗi khi xác nhận giao dịch:", error);
      alert("Xác nhận giao dịch thất bại. Vui lòng thử lại sau.");
    }
  };

  // --- LOGIC BÁO CÁO NGƯỜI DÙNG & TIN ĐĂNG ---
  const handleOpenReportUser = () => {
    if (!userProfile) {
      alert("Vui lòng đăng nhập để báo cáo.");
      navigate('/login');
      return;
    }
    setReportUserReason('');
    setReportUserImageFile(null);
    setReportUserImagePreview('');
    setIsReportUserModalOpen(true);
  };

  const handleOpenReportPost = () => {
    if (!userProfile) {
      alert("Vui lòng đăng nhập để báo cáo.");
      navigate('/login');
      return;
    }
    setReportPostReason('');
    setReportPostImageFile(null);
    setReportPostImagePreview('');
    setIsReportPostModalOpen(true);
  };

  const handleReportUserImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
        setReportUserImageFile(file);
        const reader = new FileReader();
        reader.onloadend = () => setReportUserImagePreview(reader.result);
        reader.readAsDataURL(file);
    }
  };

  const handleReportPostImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
        setReportPostImageFile(file);
        const reader = new FileReader();
        reader.onloadend = () => setReportPostImagePreview(reader.result);
        reader.readAsDataURL(file);
    }
  };

  const handleReportUserSubmit = async (e) => {
    e.preventDefault();
    if (!userProfile) return;
    if (!reportUserReason.trim()) {
        alert("Vui lòng nhập lý do báo cáo.");
        return;
    }

    setSubmittingUserReport(true);
    try {
        const otherUserId = otherUser.uid || otherUser.id;
        // Kiểm tra xem đã báo cáo chưa
        const q = query(
            collection(db, 'user_reports'),
            where('reporterId', '==', userProfile.uid),
            where('reportedUserId', '==', otherUserId)
        );
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            alert("Bạn đã gửi báo cáo người dùng này trước đó rồi.");
            setIsReportUserModalOpen(false);
            return;
        }

        let imageUrl = '';
        if (reportUserImageFile) {
            const urls = await uploadImages([reportUserImageFile]);
            if (urls && urls.length > 0) imageUrl = urls[0];
        }

        const reportDoc = {
            reportedUserId: otherUserId,
            reportedUserName: otherUser.displayName || 'Người dùng',
            reporterId: userProfile.uid,
            reporterName: userProfile.displayName || 'Người dùng ẩn danh',
            reason: reportUserReason,
            evidenceImage: imageUrl,
            createdAt: serverTimestamp(),
            status: 'pending'
        };

        await addDoc(collection(db, 'user_reports'), reportDoc);
        alert("Báo cáo người dùng thành công. Chúng tôi sẽ xem xét vụ việc sớm nhất.");
        setIsReportUserModalOpen(false);
    } catch (error) {
        console.error("Lỗi gửi báo cáo người dùng:", error);
        alert("Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
        setSubmittingUserReport(false);
    }
  };

  const handleReportPostSubmit = async (e) => {
    e.preventDefault();
    if (!userProfile || !chatroomInfo?.productId) return;
    if (!reportPostReason.trim()) {
        alert("Vui lòng nhập lý do báo cáo.");
        return;
    }

    setSubmittingPostReport(true);
    try {
        const q = query(
            collection(db, 'post_reports'),
            where('reporterId', '==', userProfile.uid),
            where('reportedPostId', '==', chatroomInfo.productId)
        );
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            alert("Bạn đã báo cáo tin đăng này trước đó rồi.");
            setIsReportPostModalOpen(false);
            return;
        }

        let imageUrl = '';
        if (reportPostImageFile) {
            const urls = await uploadImages([reportPostImageFile]);
            if (urls && urls.length > 0) imageUrl = urls[0];
        }

        const product = liveProductData || chatroomInfo.productInfo;
        const reportDoc = {
            reportedPostId: chatroomInfo.productId,
            reportedPostName: product.name,
            reportedPostAuthorId: liveProductData?.authorId || '',
            reportedPostAuthorName: liveProductData?.authorDisplayName || 'Người bán',
            reporterId: userProfile.uid,
            reporterName: userProfile.displayName || 'Người dùng ẩn danh',
            reason: reportPostReason,
            evidenceImage: imageUrl,
            createdAt: serverTimestamp(),
            status: 'pending'
        };

        await addDoc(collection(db, 'post_reports'), reportDoc);
        
        const postRef = doc(db, 'products', chatroomInfo.productId);
        await updateDoc(postRef, {
            reportCount: increment(1)
        });

        alert("Báo cáo tin đăng thành công. Chúng tôi sẽ xem xét tin này sớm nhất.");
        setIsReportPostModalOpen(false);
    } catch (error) {
        console.error("Lỗi gửi báo cáo tin đăng:", error);
        alert("Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
        setSubmittingPostReport(false);
    }
  };

  // --- GỘP TIN NHẮN THẬT VÀ TIN NHẮN TỰ ĐỘNG CLIENT-SIDE ---
  const allMessages = useMemo(() => {
    const dbMsgs = messages.map(m => ({ ...m, isClientPrompt: false }));
    const prompts = clientPrompts.map(p => ({ ...p, isClientPrompt: true }));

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
  }, [messages, clientPrompts]);

  const filteredMessages = useMemo(() => {
    if (!messageSearchQuery.trim()) return allMessages;
    return allMessages.filter(msg => 
      !msg.isClientPrompt && 
      msg.text && 
      typeof msg.text === 'string' && 
      msg.text.toLowerCase().includes(messageSearchQuery.toLowerCase())
    );
  }, [allMessages, messageSearchQuery]);

  if (loading) return <div>Đang tải cuộc trò chuyện...</div>;
  
  const displayProduct = liveProductData || chatroomInfo?.productInfo;
  const isSeller = (liveProductData && liveProductData.authorId === userProfile?.uid) || 
                   (chatroomInfo && chatroomInfo.members && chatroomInfo.members[1] === userProfile?.uid); // Phục vụ fallback xác định người bán

  return (
    <>
      {/* --- LIGHTBOX --- */}
      <Lightbox
          open={lightboxOpen}
          close={() => setLightboxOpen(false)}
          slides={imageMessages}
          index={lightboxImageIndex}
          plugins={[Zoom]} 
          zoom={{ maxZoomPixelRatio: 3 }}
      />
    
      <div className={styles.chatWindowOuterWrapper}>
        <div className={styles.chatWindowContainer}>
          <div className={styles.chatWindowHeader}>
            <div className={styles.headerLeftControls}>
              <button
                className={styles.sidebarToggleButton}
                onClick={onToggleSidebar}
              >
                <IoChatboxEllipses  />
              </button>
              {otherUser && (
                <Link to={`/user/${otherUser.uid || otherUser.id}`} className={styles.headerUserInfo}>
                  <img
                    src={otherUser.avatarUrl || defaultAvatar}
                    alt={otherUser.displayName}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                    <h3>{otherUser.displayName}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#22c55e', display: 'inline-block' }}></span>
                      <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '500' }}>Đang hoạt động</span>
                    </div>
                  </div>
                </Link>
              )}
            </div>
            
            <div className={styles.headerRightMenu}>
              {isSeller && (
                <button 
                  className={`${styles.dealBtn} ${isDealConfirmed ? styles.dealConfirmed : ''}`} 
                  onClick={handleConfirmDealClick}
                  disabled={isDealConfirmed}
                >
                  {isDealConfirmed ? "✓ Đã bán thành công" : "Đã bán thành công?"}
                </button>
              )}

              {/* Nút toggle sidebar thông tin dạng mũi tên nền trong suốt */}
              <button 
                className={styles.toggleRightSidebarBtn}
                onClick={() => setShowRightSidebar(!showRightSidebar)}
                title={showRightSidebar ? "Ẩn thông tin cuộc trò chuyện" : "Hiện thông tin cuộc trò chuyện"}
              >
                {showRightSidebar ? <FaChevronRight /> : <FaChevronLeft />}
              </button>
            </div>
          </div>

          {/* Ô tìm kiếm tin nhắn */}
          {isMessageSearching && (
            <div className={styles.messageSearchContainer}>
              <div className={styles.messageSearchInputWrapper}>
                <FaSearch className={styles.searchIcon} />
                <input 
                  type="text" 
                  placeholder="Tìm tin nhắn..." 
                  value={messageSearchQuery} 
                  onChange={(e) => setMessageSearchQuery(e.target.value)}
                  className={styles.messageSearchInput}
                  autoFocus
                />
                {messageSearchQuery && (
                  <button 
                    onClick={() => setMessageSearchQuery("")} 
                    className={styles.clearSearchBtn}
                  >
                    <FaTimes />
                  </button>
                )}
              </div>
            </div>
          )}

          {displayProduct && (
            <Link
              to={`/san-pham/${chatroomInfo.productId}`}
              className={`${styles.productCard} ${liveProductData && liveProductData.status !== 'active' ? styles.productCardInactive : ''}`}
            >
              <img
                src={displayProduct.imageUrls?.[0] || displayProduct.imageUrl} 
                alt={displayProduct.name}
                onError={(e) => { e.target.onerror = null; e.target.src = defaultAvatar; }} 
              />
              <div className={styles.productCardInfo}>
                <p className={styles.productName}>{displayProduct.name}</p>
                
                <div className={styles.priceAndStatus}>
                  <strong className={styles.productPrice}>
                    {displayProduct.price.toLocaleString()} VNĐ
                  </strong>
                  
                  {liveProductData && liveProductData.status !== 'active' && (
                      <span className={styles.productStatusText}>
                          (Tin bị ẩn do hết hạn hoặc đã bán)
                      </span>
                  )}
                </div>
              </div>
            </Link>
          )}

          <div 
              className={styles.messagesContainer} 
              ref={chatContainerRef} 
              onScroll={handleScroll}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
          >
              {isDragging && (
                  <div className={styles.dragDropOverlay}>
                      Kéo thả ảnh vào đây để gửi
                  </div>
              )}
              
            {filteredMessages.map((msg) => {
              if (msg.isClientPrompt) {
                return (
                  <div key={msg.id} className={styles.systemPromptContainer}>
                    <div className={styles.systemPromptBubble}>
                      <FaInfoCircle className={styles.promptInfoIcon} />
                      <div className={styles.promptContent}>
                        <p>{msg.text}</p>
                        <button 
                          type="button" 
                          className={styles.promptConfirmBtn}
                          onClick={() => setIsConfirmDealModalOpen(true)}
                        >
                          Xác nhận giao dịch thành công
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }
              
              // Tin nhắn hệ thống (gửi tự động chốt deal thành công)
              if (msg.type === 'system' || msg.senderId === 'system') {
                return (
                  <div key={msg.id} className={styles.systemMessageContainer}>
                    <div className={styles.systemMessageText}>
                      {msg.text}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`${styles.messageWrapper} ${
                    msg.senderId === userProfile.uid ? styles.sent : styles.received
                  }`}
                >
                  {msg.type === 'image' ? (
                    <img 
                        src={msg.imageUrl} 
                        alt="Ảnh đã gửi" 
                        className={styles.chatImage}
                        onClick={() => handleImageClick(msg.imageUrl)} 
                    />
                  ) : (
                    <div className={styles.messageBubble} data-testid="chat-bubble">{msg.text}</div> 
                  )}
                  
                  <span className={styles.timestamp}>
                    {msg.senderId === userProfile.uid && (
                        <span style={{ color: '#999999', fontWeight: '500', marginRight: '5px' }}>Đã gửi</span>
                    )}
                    
                    {msg.createdAt
                      ?.toDate ? msg.createdAt.toDate().toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      }) : msg.createdAt instanceof Date ? msg.createdAt.toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      }) : 'Vừa xong'}
                  </span>
                </div>
              );
            })}
          </div>

          {hasNewMessage && (
            <button
              onClick={() => scrollToBottom()}
              className={styles.newMessageButton}
            >
              ↓ Có tin nhắn mới
            </button>
          )}

          <form onSubmit={handleSendText} className={styles.inputForm}>
              <button type="button" className={styles.iconButton} onClick={() => fileInputRef.current.click()}>
                  <FaImage />
              </button>
              <input 
                  type="file" 
                  ref={fileInputRef} 
                  style={{ display: 'none' }}
                  accept="image/*"
                  onChange={handleFileInputChange}
              />
              <input 
                  type="text" 
                  value={newMessage} 
                  onChange={(e) => setNewMessage(e.target.value)} 
                  placeholder="Nhập tin nhắn..." 
                  data-testid="chat-input"
              />
              <button type="submit" data-testid="chat-send-btn">Gửi</button>
          </form>
        </div>

        {/* --- SIDEBAR BÊN PHẢI (THÔNG TIN CUỘC TRÒ CHUYỆN) --- */}
        {showRightSidebar && otherUser && (
          <div className={styles.chatRightSidebar}>
            <div className={styles.sidebarSectionUser}>
              <img 
                src={otherUser.avatarUrl || defaultAvatar} 
                alt={otherUser.displayName} 
                className={styles.sidebarLargeAvatar}
              />
              <h4 className={styles.sidebarUserName}>{otherUser.displayName}</h4>
              <p className={styles.sidebarUserStatus}>Đang hoạt động</p>
              
              <div className={styles.sidebarUserActions}>
                <Link to={`/user/${otherUser.uid || otherUser.id}`} className={styles.sidebarActionBtn}>
                  Xem trang cá nhân
                </Link>
                {/* Nút Tìm kiếm tin nhắn đưa vào tab phải, bên dưới Xem trang cá nhân */}
                <button 
                  onClick={() => setIsMessageSearching(!isMessageSearching)} 
                  className={`${styles.sidebarActionBtn} ${isMessageSearching ? styles.activeSidebarBtn : ''}`}
                >
                  Tìm kiếm tin nhắn
                </button>
                <button onClick={handleOpenReportUser} className={`${styles.sidebarActionBtn} ${styles.danger}`}>
                  Báo cáo người dùng
                </button>
              </div>
            </div>

            <div className={styles.sidebarDivider} />

            <div className={styles.sidebarSectionMedia}>
              <h5 className={styles.sidebarSectionTitle}>Hình ảnh đã gửi</h5>
              {messages.filter(m => m.type === 'image').length === 0 ? (
                <p className={styles.noMediaText}>Chưa có hình ảnh nào được gửi</p>
              ) : (
                <div className={styles.mediaGrid}>
                  {messages.filter(m => m.type === 'image').map((msg, index) => (
                    <img 
                      key={msg.id || index}
                      src={msg.imageUrl} 
                      alt="Ảnh đã gửi" 
                      className={styles.mediaGridItem}
                      onClick={() => handleImageClick(msg.imageUrl)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* --- MODAL BÁO CÁO NGƯỜI DÙNG --- */}
      {isReportUserModalOpen && otherUser && (
        <div className={styles.modalOverlay}>
            <div className={styles.modalContent}>
                <div className={styles.modalHeader}>
                    <h3>Báo cáo vi phạm: {otherUser.displayName}</h3>
                    <button className={styles.closeModalBtn} onClick={() => setIsReportUserModalOpen(false)}>
                        <FaTimes />
                    </button>
                </div>
                <form onSubmit={handleReportUserSubmit}>
                    <div className={styles.modalBody}>
                        <label>Lý do báo cáo:</label>
                        <div className={styles.quickReasons}>
                            {["Lừa đảo", "Ngôn từ không chuẩn", "Tài khoản giả mạo", "Spam / Tin ảo", "Thái độ thô lỗ"].map((reason) => (
                                <button
                                    key={reason}
                                    type="button"
                                    className={`${styles.quickReasonBtn} ${reportUserReason === reason ? styles.quickReasonActive : ''}`}
                                    onClick={() => setReportUserReason(reason)}
                                >
                                    {reason}
                                </button>
                            ))}
                        </div>
                        <textarea 
                            className={styles.modalTextarea}
                            placeholder="Mô tả cụ thể hành vi vi phạm..."
                            value={reportUserReason}
                            onChange={(e) => setReportUserReason(e.target.value)}
                            required
                        />

                        <label>Ảnh bằng chứng (nếu có):</label>
                        <div className={styles.fileInputWrapper}>
                            <label className={styles.fileInputLabel}>
                                <FaCamera /> Đính kèm ảnh
                                <input type="file" accept="image/*" onChange={handleReportUserImageChange} className={styles.fileInput} />
                            </label>
                            {reportUserImagePreview && (
                                <div className={styles.imagePreviewWrapper}>
                                    <img src={reportUserImagePreview} alt="Preview" className={styles.imagePreview} />
                                    <button type="button" onClick={() => { setReportUserImageFile(null); setReportUserImagePreview(''); }} className={styles.removeImageBtn}>
                                        <FaTimes />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className={styles.modalFooter}>
                        <div className={styles.infoTooltipContainer}>
                            <FaInfoCircle className={styles.infoIcon} />
                            <span className={styles.tooltipText}>
                                Báo cáo sai sự thật có thể ảnh hưởng đến tài khoản của bạn.
                            </span>
                        </div>
                        <button type="button" className={styles.btnCancel} onClick={() => setIsReportUserModalOpen(false)}>Hủy</button>
                        <button type="submit" className={styles.btnSubmit} disabled={submittingUserReport}>
                            {submittingUserReport ? "Đang gửi..." : "Gửi báo cáo"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* --- MODAL BÁO CÁO TIN ĐĂNG --- */}
      {isReportPostModalOpen && displayProduct && (
        <div className={styles.modalOverlay}>
            <div className={styles.modalContent}>
                <div className={styles.modalHeader}>
                    <h3>Báo cáo tin đăng: {displayProduct.name}</h3>
                    <button className={styles.closeModalBtn} onClick={() => setIsReportPostModalOpen(false)}>
                        <FaTimes />
                    </button>
                </div>
                <form onSubmit={handleReportPostSubmit}>
                    <div className={styles.modalBody}>
                        <label>Lý do báo cáo:</label>
                        <div className={styles.quickReasons}>
                            {["Tin ảo / Đã bán", "Hàng cấm / Hàng giả", "Sai danh mục", "Thông tin sai sự thật", "Hình ảnh phản cảm"].map((reason) => (
                                <button
                                    key={reason}
                                    type="button"
                                    className={`${styles.quickReasonBtn} ${reportPostReason === reason ? styles.quickReasonActive : ''}`}
                                    onClick={() => setReportPostReason(reason)}
                                >
                                    {reason}
                                </button>
                            ))}
                        </div>
                        <textarea 
                            className={styles.modalTextarea}
                            placeholder="Mô tả cụ thể vi phạm của tin đăng..."
                            value={reportPostReason}
                            onChange={(e) => setReportPostReason(e.target.value)}
                            required
                        />

                        <label>Ảnh bằng chứng (nếu có):</label>
                        <div className={styles.fileInputWrapper}>
                            <label className={styles.fileInputLabel}>
                                <FaCamera /> Đính kèm ảnh
                                <input type="file" accept="image/*" onChange={handleReportPostImageChange} className={styles.fileInput} />
                            </label>
                            {reportPostImagePreview && (
                                <div className={styles.imagePreviewWrapper}>
                                    <img src={reportPostImagePreview} alt="Preview" className={styles.imagePreview} />
                                    <button type="button" onClick={() => { setReportPostImageFile(null); setReportPostImagePreview(''); }} className={styles.removeImageBtn}>
                                        <FaTimes />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className={styles.modalFooter}>
                        <div className={styles.infoTooltipContainer}>
                            <FaInfoCircle className={styles.infoIcon} />
                            <span className={styles.tooltipText}>
                                Báo cáo sai sự thật có thể ảnh hưởng đến tài khoản của bạn.
                            </span>
                        </div>
                        <button type="button" className={styles.btnCancel} onClick={() => setIsReportPostModalOpen(false)}>Hủy</button>
                        <button type="submit" className={styles.btnSubmit} disabled={submittingPostReport}>
                            {submittingPostReport ? "Đang gửi..." : "Gửi báo cáo"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}
      {/* --- MODAL XÁC NHẬN GIAO DỊCH THÀNH CÔNG --- */}
      {isConfirmDealModalOpen && otherUser && (
        <div className={styles.modalOverlay}>
            <div className={styles.modalContent}>
                <div className={styles.modalHeader}>
                    <h3>Xác nhận giao dịch thành công</h3>
                    <button className={styles.closeModalBtn} onClick={() => setIsConfirmDealModalOpen(false)}>
                        <FaTimes />
                    </button>
                </div>
                <div className={styles.modalBody}>
                    <p style={{ margin: 0, fontSize: '0.95rem', lineHeight: '1.5', color: '#334155' }}>
                        Hai bên đã hoàn thành việc mua bán và trao đổi sản phẩm <strong>"{displayProduct?.name}"</strong> thành công chưa?
                    </p>
                    <p style={{ marginTop: '10px', fontSize: '0.85rem', color: '#eab308', display: 'flex', alignItems: 'center', gap: '6px', marginBlockEnd: 0 }}>
                        <FaInfoCircle /> Xác nhận này sẽ cho phép hai bên đánh giá mức độ uy tín của nhau trên trang cá nhân.
                    </p>
                </div>
                <div className={styles.modalFooter}>
                    <button type="button" className={styles.btnCancel} onClick={() => setIsConfirmDealModalOpen(false)}>
                        Chưa trao đổi
                    </button>
                    <button 
                        type="button" 
                        className={styles.btnConfirm} 
                        style={{ backgroundColor: '#28a745', color: 'white' }}
                        onClick={() => {
                            handleConfirmDealSubmit();
                            setIsConfirmDealModalOpen(false);
                        }}
                    >
                        Đã trao đổi thành công
                    </button>
                </div>
            </div>
        </div>
      )}
    </>
  );
}

export default ChatWindow;