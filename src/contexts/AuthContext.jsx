import { createContext, useState, useEffect, useContext } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
// LƯU Ý: Phải có getDoc để lấy log chi tiết ban
import { doc, onSnapshot, getDoc, collection, addDoc, serverTimestamp, getDocs, query, orderBy, limit, deleteDoc } from 'firebase/firestore'; 
import { auth, db } from '../firebase/config';
import { getDeviceInfo } from '../utils/deviceInfo';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // --- STATE ĐỂ LƯU LÝ DO BỊ CẤM (BAN) ---
  const [banInfo, setBanInfo] = useState(null); 

  const hasPasswordProvider = currentUser?.providerData?.some(
    (provider) => provider.providerId === 'password'
  );

  useEffect(() => {
    let unsubscribeSnapshot = () => {};

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      unsubscribeSnapshot(); 
      setCurrentUser(user);
      
      if (user) {
        // Mỗi khi user đăng nhập, reset lại thông báo cấm cũ
        setBanInfo(null); 


        
        const userDocRef = doc(db, 'users', user.uid);
        
        unsubscribeSnapshot = onSnapshot(userDocRef, async (docSnap) => { 
          if (docSnap.exists()) {
            const profile = { uid: docSnap.id, ...docSnap.data() };
            
            // --- LOGIC KIỂM TRA BAN ĐÃ NÂNG CẤP ---
            if (profile.isBanned) {
                console.log("Phát hiện user bị ban real-time. Chuẩn bị sút...");
                
                // Lấy thông tin chi tiết từ biên bản
                const logRef = doc(db, 'moderation_logs', profile.banLogId);
                const logSnap = await getDoc(logRef);
                if (logSnap.exists()) {
                    setBanInfo({ id: logSnap.id, ...logSnap.data() }); // LƯU LẠI BẰNG CHỨNG
                }
            } else {
                setUserProfile(profile);
                // Nếu nó được unban, phải xóa thông báo ban đi
                if (!profile.isBanned) {
                    setBanInfo(null);
                }
            }
          } else {
            setUserProfile(null);
          }
          setLoading(false);
        });
      } else {
        // User đã đăng xuất (user là null)
        setUserProfile(null);
        setLoading(false);
        // Không reset banInfo ở đây, để thông báo vẫn hiển thị sau khi bị đá
      }
    });

    return () => {
        unsubscribeAuth();
        unsubscribeSnapshot();
    };
  }, []);

  // --- HÀM GHI NHẬN LỊCH SỬ ĐĂNG NHẬP ---
  // Gọi HÀM NÀY sau khi đăng nhập thành công (không gọi trong onAuthStateChanged để tránh ghi khi refresh)
  const recordLoginHistory = async (user, loginMethod = 'email') => {
    if (!user) return;
    try {
      const deviceInfo = getDeviceInfo(loginMethod);
      const historyRef = collection(db, 'users', user.uid, 'loginHistory');

      // Thêm bản ghi mới
      await addDoc(historyRef, {
        ...deviceInfo,
        loginAt: serverTimestamp(),
      });

      // Giữ tối đa 20 bản ghi, xóa bản cũ nhất nếu vượt quá
      const allRecordsQuery = query(historyRef, orderBy('loginAt', 'asc'));
      const snapshot = await getDocs(allRecordsQuery);
      if (snapshot.size > 20) {
        const toDelete = snapshot.docs.slice(0, snapshot.size - 20);
        await Promise.all(toDelete.map(d => deleteDoc(d.ref)));
      }
    } catch (err) {
      // Không nên block luồng đăng nhập nếu ghi lịch sử thất bại
      console.error('Lỗi khi ghi lịch sử đăng nhập:', err);
    }
  };

  // --- TRUYỀN THÊM banInfo VÀ HÀM ĐỂ XÓA NÓ ---
  const value = { 
      currentUser, 
      userProfile, 
      loading, 
      hasPasswordProvider,
      banInfo,
      clearBanInfo: () => setBanInfo(null), // Hàm để người dùng bấm nút "OK" thì tắt thông báo
      recordLoginHistory,
  };
  
  return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>;
};

export const useAuth = () => {
  return useContext(AuthContext);
};