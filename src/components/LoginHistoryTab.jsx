// src/components/LoginHistoryTab.jsx

import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  FaDesktop,
  FaMobileAlt,
  FaTabletAlt,
  FaGoogle,
  FaEnvelope,
  FaHistory,
} from 'react-icons/fa';

// --- Helpers ---

const DeviceIcon = ({ deviceType }) => {
  const style = { fontSize: '1.4rem', flexShrink: 0 };
  if (deviceType === 'Mobile') return <FaMobileAlt style={{ ...style, color: '#6366f1' }} />;
  if (deviceType === 'Tablet') return <FaTabletAlt style={{ ...style, color: '#8b5cf6' }} />;
  return <FaDesktop style={{ ...style, color: '#3b82f6' }} />;
};

const MethodBadge = ({ loginMethod }) => {
  const isGoogle = loginMethod === 'google';
  const badgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '3px 10px',
    borderRadius: '20px',
    fontSize: '0.72rem',
    fontWeight: 600,
    letterSpacing: '0.02em',
    backgroundColor: isGoogle ? '#fef3c7' : '#eff6ff',
    color: isGoogle ? '#b45309' : '#1d4ed8',
    border: `1px solid ${isGoogle ? '#fde68a' : '#bfdbfe'}`,
    flexShrink: 0,
  };
  return (
    <span style={badgeStyle}>
      {isGoogle ? <FaGoogle size={10} /> : <FaEnvelope size={10} />}
      {isGoogle ? 'Google' : 'Email'}
    </span>
  );
};

const formatLoginTime = (timestamp) => {
  if (!timestamp) return 'Không rõ';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const relative = formatDistanceToNow(date, { addSuffix: true, locale: vi });
  const absolute = date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return { relative, absolute };
};

// --- Main Component ---

const LoginHistoryTab = () => {
  const { currentUser } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;

    const historyRef = collection(db, 'users', currentUser.uid, 'loginHistory');
    const q = query(historyRef, orderBy('loginAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setHistory(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const containerStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  };

  const cardStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '14px 18px',
    borderRadius: '12px',
    background: '#ffffff',
    border: '1px solid #e5e7eb',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    transition: 'box-shadow 0.2s',
  };

  const infoStyle = {
    flex: 1,
    minWidth: 0,
  };

  const primaryTextStyle = {
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#111827',
    marginBottom: '3px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  };

  const secondaryTextStyle = {
    fontSize: '0.8rem',
    color: '#6b7280',
  };

  const timeStyle = {
    textAlign: 'right',
    flexShrink: 0,
  };

  const emptyStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '50px 20px',
    color: '#9ca3af',
    gap: '12px',
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
        Đang tải lịch sử...
      </div>
    );
  }

  return (
    <>
      <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#111827', marginBottom: '6px', marginTop: 0 }}>
        Lịch sử đăng nhập
      </h2>
      <p style={{ fontSize: '0.83rem', color: '#6b7280', marginBottom: '20px', marginTop: 0 }}>
        Hệ thống ghi lại tối đa 20 phiên đăng nhập gần nhất của bạn.
      </p>

      {history.length === 0 ? (
        <div style={emptyStyle}>
          <FaHistory size={36} />
          <span style={{ fontSize: '0.9rem' }}>Chưa có lịch sử đăng nhập nào được ghi lại.</span>
        </div>
      ) : (
        <div style={containerStyle}>
          {history.map((item, idx) => {
            const timeInfo = formatLoginTime(item.loginAt);
            return (
              <div
                key={item.id}
                style={{
                  ...cardStyle,
                  // Highlight bản ghi gần nhất
                  background: idx === 0 ? '#f0f9ff' : '#ffffff',
                  border: idx === 0 ? '1px solid #bae6fd' : '1px solid #e5e7eb',
                }}
              >
                {/* Icon thiết bị */}
                <DeviceIcon deviceType={item.deviceType} />

                {/* Thông tin */}
                <div style={infoStyle}>
                  <p style={primaryTextStyle}>
                    {item.browser || 'Trình duyệt không xác định'}
                  </p>
                  <p style={secondaryTextStyle}>
                    {item.os || 'HĐH không xác định'} · {item.deviceType || 'Desktop'}
                    {idx === 0 && (
                      <span style={{
                        marginLeft: '8px',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        color: '#0ea5e9',
                        background: '#e0f2fe',
                        borderRadius: '10px',
                        padding: '1px 7px',
                      }}>
                        Gần nhất
                      </span>
                    )}
                  </p>
                </div>

                {/* Badge phương thức */}
                <MethodBadge loginMethod={item.loginMethod} />

                {/* Thời gian */}
                <div style={timeStyle}>
                  <p style={{ fontSize: '0.78rem', fontWeight: 600, color: '#374151', marginBottom: '2px' }}>
                    {typeof timeInfo === 'object' ? timeInfo.relative : timeInfo}
                  </p>
                  {typeof timeInfo === 'object' && (
                    <p style={{ fontSize: '0.72rem', color: '#9ca3af' }}>
                      {timeInfo.absolute}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};

export default LoginHistoryTab;
