// src/components/Header/Header.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { auth } from '../../firebase/config';
import defaultAvatar from '../../assets/raovat24h_logo.png';
import appLogo from '../../assets/raovat24h_header_logo.png';
import styles from './Header.module.css';
import { 
    FaBars, FaHeart, FaCommentDots, FaBell, FaUser, FaDollarSign ,
    FaClipboardList, FaSignOutAlt, FaStar, FaQuestionCircle,
    FaUserShield // Icon mới cho Admin
} from 'react-icons/fa';
import { 
    IoLocationSharp, IoSearch, IoCopyOutline, IoInformationCircleOutline, 
    IoBookmarkOutline, IoSearchOutline, IoTimeOutline,
    IoHeartOutline,
    IoChatboxOutline, 
    IoNotificationsOutline,
    IoHomeOutline // Icon cho Trang chủ
} from 'react-icons/io5';
import { MdKeyboardArrowDown, MdKeyboardArrowRight } from 'react-icons/md';

import CategoryDropdown from './CategoryDropdown';
import LocationSelectorPopup from './LocationSelectorPopup'; 
import debounce from 'lodash.debounce';
import apiClient from '../../api/api';
import { useNotifications } from '../../hooks/useNotifications';

function Header() {
  const { userProfile } = useAuth();
  const firebaseUser = auth.currentUser;
  const navigate = useNavigate();
  const location = useLocation();
  const isSearchPage = location.pathname === '/tim-kiem';
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const [isLocationPopupOpen, setIsLocationPopupOpen] = useState(false);
  const [currentLocation, setCurrentLocation] = useState({
    name: "Toàn quốc",
    provinceCode: null,
    districtCode: null,
  });
  const [searchTerm, setSearchTerm] = useState("");

  const { unreadCount, newProducts, markAsRead } = useNotifications(60000); // Polling mỗi 60s
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

    // --- STATE MỚI CHO GỢI Ý ---
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [searchHistory, setSearchHistory] = useState([]);
    const [topQueries, setTopQueries] = useState([]);
    const [showHistoryDropdown, setShowHistoryDropdown] = useState(false);
    const searchRef = useRef(null); // Ref để click outside đóng dropdown

    const loadLocalHistory = () => {
      try {
        const history = localStorage.getItem('search_history_local');
        if (history) {
          setSearchHistory(JSON.parse(history));
        }
      } catch (e) {
        console.error("Lỗi đọc lịch sử từ localStorage:", e);
      }
    };

    const saveToLocalHistory = (query) => {
      if (!query || !query.trim()) return;
      const trimmed = query.trim();
      try {
        const history = localStorage.getItem('search_history_local');
        let historyArr = history ? JSON.parse(history) : [];
        historyArr = historyArr.filter(item => item.toLowerCase() !== trimmed.toLowerCase());
        historyArr.unshift(trimmed);
        if (historyArr.length > 5) {
          historyArr = historyArr.slice(0, 5);
        }
        localStorage.setItem('search_history_local', JSON.stringify(historyArr));
        setSearchHistory(historyArr);
      } catch (e) {
        console.error("Lỗi lưu lịch sử vào localStorage:", e);
      }
    };

    const deleteFromLocalHistory = (e, query) => {
      e.stopPropagation();
      try {
        const history = localStorage.getItem('search_history_local');
        if (history) {
          let historyArr = JSON.parse(history);
          historyArr = historyArr.filter(item => item !== query);
          localStorage.setItem('search_history_local', JSON.stringify(historyArr));
          setSearchHistory(historyArr);
        }
      } catch (err) {
        console.error("Lỗi xóa lịch sử:", err);
      }
    };

    useEffect(() => {
      loadLocalHistory();
      const fetchTopQueries = async () => {
        try {
          const response = await apiClient.get('/search/top-queries');
          setTopQueries(response.data || []);
        } catch (err) {
          console.error("Lỗi fetch top queries:", err);
        }
      };
      fetchTopQueries();
    }, []);

     // --- HÀM GỌI API LẤY GỢI Ý (ĐƯỢC DEBOUNCE) ---
    const fetchSuggestions = useCallback(
        debounce(async (query) => {
            if (!query.trim()) {
                setSuggestions([]);
                return;
            }
            try {
                const response = await apiClient.get('/search', { 
                    params: { q: query, hitsPerPage: 5, type: 'suggestion' } 
                });
                setSuggestions(response.data.results || []);
            } catch (error) {
                console.error("Lỗi gợi ý tìm kiếm:", error);
            }
        }, 300),
        []
    );

    // Xử lý khi người dùng gõ
    const handleInputChange = (e) => {
        const value = e.target.value;
        setSearchTerm(value);
        
        if (value.trim().length > 0) {
            setShowHistoryDropdown(false);
            if (value.trim().length > 1) {
                setShowSuggestions(true);
                fetchSuggestions(value);
            } else {
                setShowSuggestions(false);
                setSuggestions([]);
            }
        } else {
            setShowSuggestions(false);
            setSuggestions([]);
            setShowHistoryDropdown(true);
        }
    };

    // Xử lý khi click vào một gợi ý sản phẩm
    const handleSuggestionClick = (productName) => {
        setSearchTerm(productName);
        setShowSuggestions(false);
        saveToLocalHistory(productName);
        navigate(`/tim-kiem?q=${encodeURIComponent(productName)}`);
    };

    // Xử lý khi click vào một từ khóa lịch sử/phổ biến
    const handleHistoryItemClick = (query) => {
        setSearchTerm(query);
        setShowHistoryDropdown(false);
        saveToLocalHistory(query);
        navigate(`/tim-kiem?q=${encodeURIComponent(query)}`);
    };

    // Xử lý click outside để đóng các dropdown
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setShowSuggestions(false);
                setShowHistoryDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmedSearchTerm = searchTerm.trim();

    if (!trimmedSearchTerm && !currentLocation.provinceCode) {
      return;
    }

    if (trimmedSearchTerm) {
      saveToLocalHistory(trimmedSearchTerm);
    }

    setShowSuggestions(false);
    setShowHistoryDropdown(false);

    const params = new URLSearchParams();
    if (trimmedSearchTerm) {
      params.append("q", trimmedSearchTerm);
    }
    if (currentLocation.districtCode) {
      params.append("districtCode", currentLocation.districtCode);
    } else if (currentLocation.provinceCode) {
      params.append("provinceCode", currentLocation.provinceCode);
    }

    navigate(`/tim-kiem?${params.toString()}`);
  };

  // Trạng thái để kiểm soát nút Admin/Trang chủ, giả sử ban đầu là ở Trang chủ (false)
  const [isAdminMode, setIsAdminMode] = useState(false);
  const dropdownRef = useRef(null);

  // KIỂM TRA ROLE ADMIN
  const isAdmin = userProfile?.role === "admin";

  const handleLogout = async () => {
    try {
      await auth.signOut();
      setIsDropdownOpen(false);
      navigate("/");
      // Reset Admin Mode khi đăng xuất
      setIsAdminMode(false);
    } catch (error) {
      console.error("Lỗi đăng xuất:", error);
      alert("Đăng xuất thất bại!");
    }
  };

  const handleCopyUID = async (uid) => {
    try {
      await navigator.clipboard.writeText(uid);
      alert("Đã sao chép ID độc nhất!");
    } catch (err) {
      console.error("Không thể sao chép: ", err);
      alert("Sao chép thất bại!");
    }
  };

  const handleUpgradeToVIP = () => {
    setIsDropdownOpen(false);
    navigate("/upgrade-vip"); // Thay đổi đến route nâng cấp VIP của bạn
  };

  // XỬ LÝ CHUYỂN ĐỔI ADMIN/TRANG CHỦ
  const handleToggleAdminMode = () => {
    if (isAdminMode) {
      // Đang ở Admin -> Chuyển về Trang chủ
      setIsAdminMode(false);
      navigate("/");
    } else {
      // Đang ở Trang chủ -> Chuyển sang Admin
      setIsAdminMode(true);
      navigate("/admin"); // Route đến trang Admin
    }
    setIsDropdownOpen(false);
  };

  // Effect click outside cho User Dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleNotificationClick = () => {
    setIsNotificationOpen(!isNotificationOpen);
    if (!isNotificationOpen && unreadCount > 0) {
        markAsRead();
    }
  };

  const notificationRef = useRef(null);
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setIsNotificationOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectLocation = useCallback((locationData) => {
    let name = locationData.provinceName;
    if (locationData.districtName) {
      name = `${locationData.districtName}, ${locationData.provinceName}`;
    }

    setCurrentLocation({
      name: name,
      provinceCode: locationData.provinceCode,
      districtCode: locationData.districtCode,
    });
    console.log("Khu vực đã chọn:", locationData);
    // THỰC HIỆN LỌC SẢN PHẨM Ở ĐÂY HOẶC TRUYỀN QUA CONTEXT/REDUX
  }, []);

  const currentDisplayName =
    userProfile?.displayName || firebaseUser?.displayName || "Người dùng";
  const currentAvatarUrl =
    userProfile?.avatarUrl || firebaseUser?.photoURL || defaultAvatar;
  const currentRating = userProfile?.rating || 0;
  const currentFollowers = userProfile?.followers || 0;
  const currentFollowing = userProfile?.following || 0;
  const currentIdValue = firebaseUser?.uid || "Chưa đăng nhập";

  return (
    <>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.headerLeft}>
            {/* Nút mở Category Menu */}
            <button
              className={`${styles.iconButton} ${styles.categoryMenuButton}`}
              onClick={() => setIsCategoryMenuOpen(!isCategoryMenuOpen)}
            >
              <FaBars size={20} />
            </button>

            <Link to="/">
              <img
                src={appLogo}
                alt="Rao Vặt 24H Logo"
                className={styles.logoImage}
              />
            </Link>

            {!isSearchPage && (
              <div
                className={styles.locationSelector}
                onClick={() => setIsLocationPopupOpen(true)}
              >
                <IoLocationSharp color="#ffba00" />
                <span>{currentLocation.name}</span>
                <MdKeyboardArrowDown />
              </div>
            )}
          </div>

          <div className={styles.headerCenter}>
                {/* --- BỌC FORM VÀO REF ĐỂ XỬ LÝ CLICK OUTSIDE --- */}
                <div className={styles.searchWrapper} ref={searchRef}>
                    <form className={styles.searchBar} onSubmit={handleSearch}>
                        <IoSearch style={{ marginLeft: '15px', color: '#888' }} size={22} />
                        <input 
                            type="text" 
                            placeholder="Tìm xe máy, điện thoại..." 
                            className={styles.searchInput}
                            value={searchTerm}
                            onChange={handleInputChange}
                            onFocus={() => {
                                if (searchTerm.trim() === "") {
                                    setShowHistoryDropdown(true);
                                } else if (searchTerm.trim().length > 1) {
                                    setShowSuggestions(true);
                                }
                            }}
                        />
                        <button type="submit" className={styles.searchButton}>
                            <IoSearch size={22} />
                        </button>
                    </form>

                    {/* --- DROPDOWN LỊCH SỬ & ĐỀ XUẤT CHIA ĐÔI --- */}
                    {showHistoryDropdown && (
                        <div className={styles.historyDropdown}>
                            {/* Nửa trên: Lịch sử tìm kiếm */}
                            <div className={styles.dropdownSection}>
                                <div className={styles.sectionHeader}>
                                    <IoTimeOutline size={16} />
                                    <span className={styles.sectionTitle}>Lịch sử tìm kiếm</span>
                                </div>
                                {searchHistory.length > 0 ? (
                                    <div className={styles.historyList}>
                                        {searchHistory.map((item, idx) => (
                                            <div 
                                                key={idx} 
                                                className={styles.historyItem}
                                                onClick={() => handleHistoryItemClick(item)}
                                            >
                                                <span className={styles.historyText}>{item}</span>
                                                <button 
                                                    className={styles.deleteHistoryBtn}
                                                    onClick={(e) => deleteFromLocalHistory(e, item)}
                                                    title="Xóa"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className={styles.emptyText}>Chưa có lịch sử tìm kiếm</div>
                                )}
                            </div>

                            <div className={styles.dropdownSeparatorLine} />

                            {/* Nửa dưới: Từ khóa đề xuất sản phẩm */}
                            <div className={styles.dropdownSection}>
                                <div className={styles.sectionHeader}>
                                    <IoSearchOutline size={16} />
                                    <span className={styles.sectionTitle}>Tìm kiếm phổ biến</span>
                                </div>
                                {topQueries.length > 0 ? (
                                    <div className={styles.proposalList}>
                                        {topQueries.map((item, idx) => (
                                            <div 
                                                key={idx} 
                                                className={styles.proposalItem}
                                                onClick={() => handleHistoryItemClick(item.query)}
                                            >
                                                <IoSearchOutline size={14} className={styles.proposalIcon} />
                                                <span className={styles.proposalText}>{item.query}</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className={styles.emptyText}>Không có đề xuất nào</div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* --- DROPDOWN GỢI Ý --- */}
                    {showSuggestions && suggestions.length > 0 && (
                        <div className={styles.suggestionsDropdown}>
                            {suggestions.map((product) => (
                                <div 
                                    key={product.objectID} 
                                    className={styles.suggestionItem}
                                    onClick={() => handleSuggestionClick(product.name)}
                                >
                                    {/* Hiển thị ảnh nhỏ cho đẹp */}
                                    {product.imageUrls && product.imageUrls[0] && (
                                        <img src={product.imageUrls[0]} alt="" className={styles.suggestionImage} />
                                    )}
                                    <div className={styles.suggestionContent}>
                                        <span className={styles.suggestionName}>{product.name}</span>
                                        <span className={styles.suggestionPrice}>{Number(product.price).toLocaleString()} đ</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

          <div className={styles.headerRight}>
            {/* KIỂM TRA ĐĂNG NHẬP DỰA TRÊN firebaseUser */}
            {firebaseUser ? (
              <>
                {/* CÁC NÚT ICON */}
                <Link
                  to="/tin-da-thich"
                  className={styles.iconButton}
                  style={{ position: "relative" }}
                >
                  <IoHeartOutline size={20} style={{ color: '#333' }} /> 

                                {userProfile && userProfile.likedPosts && userProfile.likedPosts.length > 0 && (
                                    <span className={styles.notificationBadge}>
                                        {userProfile.likedPosts.length}
                                    </span>
                                )}
                </Link>
               <Link 
                                to="/tin-nhan" 
                                className={styles.iconButton}
                                style={{ position: 'relative' }} // Thêm relative để badge định vị đúng nếu có sau này
                            >
                                <IoChatboxOutline size={20} style={{ color: '#333' }} />
                            </Link>
                <div style={{ position: 'relative' }} ref={notificationRef}>
                  <button 
                      className={`${styles.iconButton} ${styles.notificationButton}`} 
                      onClick={handleNotificationClick}
                  >
                      <IoNotificationsOutline size={20} style={{ color: '#333' }} />
                      {unreadCount > 0 && <span className={styles.notificationBadge}>{unreadCount}</span>}
                  </button>
                  {isNotificationOpen && (
                    <div className={styles.notificationDropdown}>
                      <div className={styles.notificationHeader}>Thông báo tin mới</div>
                      <div className={styles.notificationList}>
                        {newProducts && newProducts.length > 0 ? (
                          newProducts.map(p => (
                            <div key={p.id} className={styles.notificationItem} onClick={() => { setIsNotificationOpen(false); navigate(`/product/${p.id}`); }}>
                              {p.imageUrls && p.imageUrls[0] && (
                                <img src={p.imageUrls[0]} alt="" className={styles.notificationImg} />
                              )}
                              <div className={styles.notificationText}>
                                <p className={styles.notiTitle}>Có tin mới: <strong>{p.name}</strong></p>
                                <p className={styles.notiPrice}>{Number(p.price).toLocaleString()} đ</p>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className={styles.emptyText} style={{padding: '10px'}}>Không có thông báo mới</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* NÚT QUẢN LÝ TIN & ĐĂNG TIN */}
                <Link to="/quan-ly-tin" className={styles.manageButton}>
                  Quản lý tin
                </Link>
                <Link
                  to="/dang-tin"
                  className={`${styles.postButton} ${styles.yellowButton}`}
                >
                  Đăng tin
                </Link>

                {/* MENU USER PROFILE */}
                <div className={styles.userMenuWrapper} ref={dropdownRef}>
                  <div
                    className={styles.userMenu}
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  >
                    <img
                      src={currentAvatarUrl}
                      alt="avatar"
                      className={styles.avatar}
                    />
                    <MdKeyboardArrowDown
                      className={`${styles.dropdownIcon} ${
                        isDropdownOpen ? styles.open : ""
                      }`}
                    />
                  </div>

                  {isDropdownOpen && (
                    <div className={styles.dropdownMenu}>
                      {/* THÔNG TIN CÁ NHÂN */}
                      <div className={styles.dropdownProfileInfo}>
                        <div className={styles.dropdownAvatarWrapper}>
                          <img
                            src={currentAvatarUrl}
                            alt="avatar"
                            className={styles.dropdownAvatar}
                          />
                        </div>

                        <div className={styles.userInfoRow}>
                          <div className={styles.userName}>
                            {currentDisplayName}
                          </div>

                          {/* Điểm đánh giá */}
                          <div className={styles.ratingInfo}>
                            {currentRating.toFixed(1)}
                            <FaStar size={16} color="#ffba00" />
                          </div>
                        </div>

                        {/* Người theo dõi / Đang theo dõi */}
                        <div className={styles.statsRow}>
                          <div className={styles.statsItem}>
                            <span className={styles.statsValue}>
                              {currentFollowers}
                            </span>
                            <span className={styles.statsLabel}>
                              Người theo dõi
                            </span>
                          </div>
                          <div className={styles.statsItem}>
                            <span className={styles.statsValue}>
                              {currentFollowing}
                            </span>
                            <span className={styles.statsLabel}>
                              Đang theo dõi
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* CARD 1: TK ĐỊNH DANH + NÚT VIP */}
                      <div className={styles.cardContainer}>
                        <div className={styles.uidRow}>
                          <span>
                            TK Định danh{" "}
                            <IoInformationCircleOutline
                              size={14}
                              style={{ verticalAlign: "middle" }}
                            />
                          </span>
                          <span
                            className={styles.uidValue}
                            title={currentIdValue}
                          >
                            {currentIdValue}
                            <IoCopyOutline
                              size={14}
                              className={styles.copyIcon}
                              onClick={() => handleCopyUID(currentIdValue)}
                            />
                          </span>
                        </div>

                        {/* NÚT NÂNG CẤP VIP */}
                        <button
                          onClick={handleUpgradeToVIP}
                          className={`${styles.upgradeVipButton} ${styles.yellowButton}`}
                        >
                          Nâng cấp lên VIP
                        </button>
                      </div>

                      {/* CARD 2: TIỆN ÍCH */}
                      <div className={styles.cardContainer}>
                        <div className={styles.sectionTitle}>Tiện ích</div>

                        <Link
                          to="/tin-da-thich"
                          className={styles.dropdownItem}
                          onClick={() => setIsDropdownOpen(false)}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                            }}
                          >
                            <FaHeart size={16} color="#888" />
                            Tin đăng đã thích
                          </div>
                          <MdKeyboardArrowRight
                            size={20}
                            className={styles.itemArrow}
                          />
                        </Link>

                        <Link
                          to="/quan-ly-tin"
                          className={styles.dropdownItem}
                          onClick={() => setIsDropdownOpen(false)}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                            }}
                          >
                            <FaClipboardList size={16} color="#888" />
                            Quản lý tin đăng
                          </div>
                          <MdKeyboardArrowRight
                            size={20}
                            className={styles.itemArrow}
                          />
                        </Link>

                        <Link
                          to="/lich-su-giao-dich"
                          className={styles.dropdownItem}
                          onClick={() => setIsDropdownOpen(false)}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                            }}
                          >
                            <FaDollarSign size={16} color="#888" />
                            Lịch sử giao dịch
                          </div>
                          <MdKeyboardArrowRight
                            size={20}
                            className={styles.itemArrow}
                          />
                        </Link>
                      </div>

                      {/* CARD 3: KHÁC */}
                      <div className={styles.cardContainer}>
                        <div className={styles.sectionTitle}>Khác</div>

                        {/* NÚT CHUYỂN ĐỔI ADMIN/TRANG CHỦ */}
                        {isAdmin && (
                          <button
                            onClick={handleToggleAdminMode}
                            className={styles.dropdownItem}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "10px",
                              }}
                            >
                              {isAdminMode ? (
                                <>
                                  <IoHomeOutline size={16} color="#007bff" />
                                  Trở về Trang chủ
                                </>
                              ) : (
                                <>
                                  <FaUserShield size={16} color="#007bff" />
                                  Chuyển sang Admin
                                </>
                              )}
                            </div>
                            <MdKeyboardArrowRight
                              size={20}
                              className={styles.itemArrow}
                            />
                          </button>
                        )}

                        <Link
                          to="/trang-ca-nhan"
                          className={styles.dropdownItem}
                          onClick={() => setIsDropdownOpen(false)}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                            }}
                          >
                            <FaUser size={16} color="#888" />
                            Hồ sơ của tôi
                          </div>
                          <MdKeyboardArrowRight
                            size={20}
                            className={styles.itemArrow}
                          />
                        </Link>

                        <Link
                          to="/ho-tro"
                          className={styles.dropdownItem}
                          onClick={() => setIsDropdownOpen(false)}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                            }}
                          >
                            <FaQuestionCircle size={16} color="#888" />
                            Hỗ trợ
                          </div>
                          <MdKeyboardArrowRight
                            size={20}
                            className={styles.itemArrow}
                          />
                        </Link>

                        <div className={styles.dropdownSeparator} />

                        {/* Đăng xuất */}
                        <button
                          onClick={handleLogout}
                          className={`${styles.dropdownItem} ${styles.logoutItem}`}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                            }}
                          >
                            <FaSignOutAlt size={16} color="#dc3545" />
                            Đăng xuất
                          </div>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* CHƯA ĐĂNG NHẬP */
              <>
                <Link to="/login" className={styles.manageButton}>
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className={`${styles.postButton} ${styles.yellowButton}`}
                >
                  Đăng ký
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* THIẾU COMPONENT HIỂN THỊ MENU DANH MỤC */}
      {isCategoryMenuOpen && (
        <CategoryDropdown
          isOpen={isCategoryMenuOpen}
          onClose={() => setIsCategoryMenuOpen(false)}
        />
      )}

      {/* POPUP CHỌN KHU VỰC */}
      <LocationSelectorPopup
        isOpen={isLocationPopupOpen}
        onClose={() => setIsLocationPopupOpen(false)}
        onSelectLocation={handleSelectLocation}
      />
    </>
  );
}

export default Header;