// src/pages/PaymentPage.jsx

import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/config";
import { QRCodeSVG } from "qrcode.react";
import { getSessionDetails, cancelSession } from "../services/paymentService";
import styles from "../components/PaymentPage.module.css";
import {
  FaQrcode,
  FaSpinner,
  FaTimesCircle,
  FaCheckCircle,
  FaCreditCard,
} from "react-icons/fa";
import appLogo from "../assets/raovat24h_header_logo.png";
import { getPaymentConfirmUrl } from "../api/api"; 

// --- COMPONENT CON: ĐỒNG HỒ ĐẾM NGƯỢC ---
const CountdownTimer = ({ expiryTimestamp, onExpire }) => {
  const [timeLeft, setTimeLeft] = useState(
    Math.max(0, Math.floor((expiryTimestamp - Date.now()) / 1000))
  );

  useEffect(() => {
    if (timeLeft <= 0) {
      onExpire();
      return;
    }
    const intervalId = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearInterval(intervalId);
  }, [timeLeft, onExpire]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  return (
    <span className={timeLeft < 60 ? styles.expiring : ""}>
      {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
    </span>
  );
};

// --- COMPONENT CON: FORM NHẬP THẺ ---
const CardPaymentForm = ({ onFakePay, onCancel }) => {
  return (
    <div className={styles.cardForm}>
      <div className={styles.inputGroup}>
        <label>Số thẻ</label>
        <input type="text" placeholder="**** **** **** ****" />
      </div>
      <div className={styles.cardFormRow}>
        <div className={styles.inputGroup}>
          <label>Ngày hết hạn</label>
          <input type="text" placeholder="MM/YY" />
        </div>
        <div className={styles.inputGroup}>
          <label>CVV</label>
          <input type="text" placeholder="***" />
        </div>
      </div>
      {/* XẾP NÚT CÙNG HÀNG */}
      <div className={styles.actions} style={{ marginTop: "30px" }}>
        <button onClick={onCancel} className={styles.cancelButton} data-testid="btn-cancel-card">
          Hủy giao dịch
        </button>
        <button onClick={onFakePay} className={styles.actionButton} data-testid="btn-fake-pay">
          Thanh Toán
        </button>
      </div>
    </div>
  );
};

function PaymentPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [sessionDetails, setSessionDetails] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("qr");
  const [status, setStatus] = useState("loading");

  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // const confirmUrl = `http://localhost:5001/api/payments/confirm/${sessionId}`;

  // //  const confirmUrl = `https://raovatwebapi.onrender.com/api/payments/confirm/${sessionId}`; //CHỈ KHI UP LÊN HOSTING

    const confirmUrl = getPaymentConfirmUrl(sessionId); 


  useEffect(() => {
    let unsub;
    // TĂNG THỜI GIAN TỰ ĐỘNG CHUYỂN HƯỚNG TỪ 10S LÊN 30S
    const REDIRECT_DELAY = 30000;

    // BIẾN CỤC BỘ ĐỂ KIỂM SOÁT VIỆC XỬ LÝ
    let isProcessing = false;

    const listenToSession = () => {
      const sessionRef = doc(db, "payment_sessions", sessionId);
      unsub = onSnapshot(sessionRef, (doc) => {
        const currentStatus = doc.data()?.status;

        // CHỈ XỬ LÝ KHI TRẠNG THÁI THAY ĐỔI VÀ KHÔNG PHẢI ĐANG TRONG QUÁ TRÌNH XỬ LÝ GIẢ LẬP
        if (
          currentStatus &&
          currentStatus !== statusRef.current &&
          !isProcessing
        ) {
          if (currentStatus === "completed") {
            isProcessing = true; // Bật cờ đang xử lý
            unsub(); // Ngừng lắng nghe để tránh cập nhật nhanh

            // BƯỚC MÔ PHỎNG: CHUYỂN TRẠNG THÁI TỪ PENDING -> PROCESSING
            setStatus("processing");

            // THỜI GIAN CHỜ GIẢ LẬP (3-10 giây)
           const waitTime = Math.random() * 2500 + 2500; // 2500ms đến 5000ms

            setTimeout(() => {
              // BƯỚC THỰC: CHUYỂN TRẠNG THÁI TỪ PROCESSING -> COMPLETED
              setStatus("completed");

              // TỰ ĐỘNG CHUYỂN HƯỚNG SAU KHI HOÀN TẤT
              setTimeout(() => navigate("/quan-ly-tin"), REDIRECT_DELAY);
              isProcessing = false; // Tắt cờ
            }, waitTime);
          } else {
            // Cập nhật trạng thái bình thường (expired, cancelled)
            setStatus(currentStatus);
          }
        }
      });
    };

    const loadSession = async () => {
      try {
        const details = await getSessionDetails(sessionId);
        details.expiresAt = new Date(details.expiresAt._seconds * 1000);
        setSessionDetails(details);

        // Kiểm tra và khởi động mô phỏng nếu cần
        if (details.status === "completed") {
          // Nếu session đã completed từ trước, không cần mô phỏng, chuyển luôn.
          setStatus("completed");
          setTimeout(() => navigate("/quan-ly-tin"), REDIRECT_DELAY);
        } else if (
          details.status !== "expired" &&
          details.status !== "cancelled"
        ) {
          // Các trạng thái khác (pending) thì bắt đầu lắng nghe
          setStatus(details.status);
          listenToSession();
        } else {
          setStatus(details.status);
        }
      } catch (error) {
        setStatus("error");
      }
    };

    if (sessionId) {
      loadSession();
    } else {
      navigate("/");
      return;
    }

    // --- CẢM BIẾN TỰ HỦY ---
    const handleBeforeUnload = (event) => {
      if (statusRef.current === "pending") {
        cancelSession(sessionId);
        event.preventDefault();
        event.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    // Dọn dẹp
    return () => {
      if (unsub) unsub();
      window.removeEventListener("beforeunload", handleBeforeUnload);

      if (statusRef.current === "pending") {
        cancelSession(sessionId);
      }
    };
  }, [sessionId, navigate]);

  const handleCancel = async () => {
    if (window.confirm("Bạn có chắc muốn hủy giao dịch này không?")) {
      await cancelSession(sessionId);
      setStatus("cancelled");
    }
  };

  const handleExpire = () => {
    setStatus("expired");
  };

  const handleFakePayment = async () => {
    setStatus("processing");
    try {
      // THỜI GIAN CHỜ GIẢ LẬP KÉO DÀI (3-10 giây)
      const waitTime = Math.random() * 7000 + 3000; // 3000ms đến 10000ms
      await new Promise((resolve) => setTimeout(resolve, waitTime));

      // SAU KHI CHỜ XONG, GỌI API ĐỂ CẬP NHẬT LÊN FIRESTORE
      await fetch(confirmUrl);
    } catch (error) {
      console.error("Lỗi khi giả lập thanh toán:", error);
      setStatus("error");
    }
  };

  // --- GIAO DIỆN CHUNG: LOADING, PROCESSING, KẾT THÚC ---
  if (status === "loading" || !sessionDetails) {
    return (
      <div className={styles.container}>
        <div className={styles.card}>
          <FaSpinner className={styles.spinner} /> Đang tải phiên giao dịch...
        </div>
      </div>
    );
  }

  if (status === "processing") {
    return (
      <div className={styles.container}>
        <div className={styles.card}>
          <FaSpinner className={styles.spinner} size={60} />
          <h1 style={{ marginTop: "20px" }}>Đang xử lý giao dịch</h1>
          <p>
            Vui lòng không đóng trình duyệt. Hệ thống đang xác nhận với ngân
            hàng...
          </p>
        </div>
      </div>
    );
  }

  if (["completed", "expired", "cancelled", "error"].includes(status)) {
    const finalStatus = {
      completed: {
        icon: <FaCheckCircle color="#28a745" size={60} />,
        title: "Thanh toán thành công!",
        message: "Bạn sẽ được tự động chuyển hướng sau 30 giây...",
      },
      expired: {
        icon: <FaTimesCircle color="#dc3545" size={60} />,
        title: "Phiên đã hết hạn",
        message: "Vui lòng tạo một giao dịch mới.",
      },
      cancelled: {
        icon: <FaTimesCircle color="#6c757d" size={60} />,
        title: "Giao dịch đã bị hủy",
        message: "Bạn có thể tạo lại giao dịch bất cứ lúc nào.",
      },
      error: {
        icon: <FaTimesCircle color="#dc3545" size={60} />,
        title: "Lỗi giao dịch",
        message: "Đã có lỗi xảy ra trong quá trình xử lý.",
      },
    };
    const current = finalStatus[status];

    return (
      <div className={styles.container}>
        <div className={styles.card}>
          {current.icon}
          <h1 style={{ marginTop: "20px" }} data-testid="status-title">{current.title}</h1>
          <p>{current.message}</p>
          {status === "completed" && (
            <div className={styles.receipt}>
              <div className={styles.detailItem}>
                <span>Loại dịch vụ:</span>{" "}
                <strong>
                  {sessionDetails.type === "upgrade_vip"
                    ? "Nâng cấp VIP"
                    : "Đẩy tin"}
                </strong>
              </div>
              <div className={styles.detailItem}>
                <span>Mã giao dịch:</span> <strong>{sessionId}</strong>
              </div>
              <div className={styles.detailItem}>
                <span>Số tiền:</span>{" "}
   <strong className={styles.amount} data-testid="receipt-amount">
                      {sessionDetails.amount.toLocaleString()} VNĐ
                </strong>
              </div>
              <div className={styles.detailItem}>
                <span>Ngày GD:</span>{" "}
                <strong>{new Date().toLocaleString("vi-VN")}</strong>
              </div>
            </div>
          )}

          {/* THÊM NÚT QUAY VỀ TRANG CHỦ */}
          <div className={styles.actions} style={{ justifyContent: "center" }}>
            {status === "completed" && (
              <button
                onClick={() => navigate("/")}
                className={styles.actionButton}
              >
                Quay về Trang Chủ
              </button>
            )}
            {/* ĐỔI MÀU NÚT QUAY LẠI cho các trạng thái lỗi/hủy/hết hạn */}
            {status !== "completed" && (
              <button
                onClick={() => navigate(-1)}
                className={styles.actionButton}
              >
                Quay lại
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- GIAO DIỆN KHI ĐANG CHỜ (pending) ---
  return (
    <div className={styles.container}>
      <div className={styles.paymentLayout}>
        {/* --- CỘT TRÁI: CHI TIẾT VÀ CHỌN PHƯƠNG THỨC --- */}
        <div className={styles.detailsColumn}>
          <div className={styles.header}>
            {paymentMethod === "qr" ? (
              <FaQrcode size={30} color="#e6a800" />
            ) : (
              <FaCreditCard size={30} color="#007bff" />
            )}
            <h1>
              Thanh toán {paymentMethod === "qr" ? "QR" : "Thẻ Ngân Hàng"}
            </h1>
          </div>
          <p className={styles.subtitle}>
            Chọn phương thức thanh toán để hoàn tất giao dịch.
          </p>

 <div className={styles.countdown} data-testid="countdown-timer">
              Giao dịch sẽ hết hạn sau:{" "}
            <CountdownTimer
              expiryTimestamp={sessionDetails.expiresAt.getTime()}
              onExpire={handleExpire}
            />
          </div>

          <div className={styles.methodSelector}>
                        <button onClick={() => setPaymentMethod("qr")} className={paymentMethod === "qr" ? styles.activeMethod : ""} data-testid="tab-qr">

              <FaQrcode /> Thanh toán QR
            </button>
          <button onClick={() => setPaymentMethod("card")} className={paymentMethod === "card" ? styles.activeMethod : ""} data-testid="tab-card">
              <FaCreditCard /> Thẻ ngân hàng
            </button>
          </div>

          {/* Phần nội dung biến hình */}
          {paymentMethod === "qr" ? (
            <div className={styles.qrContentWrapper}>
              <p className={styles.qrNote}>
                Quét mã QR ở cột bên phải để hoàn tất.
              </p>

              {/* NÚT HỦY CHO QR */}
              <div className={styles.actions} style={{ marginTop: "30px" }}>
                                <button onClick={handleCancel} className={styles.cancelButton} style={{ width: "100%" }} data-testid="btn-cancel-qr">

                  Hủy giao dịch
                </button>
                {/* BỎ NÚT GIẢ LẬP KHI CHỌN QR */}
              </div>
            </div>
          ) : (
            // TRUYỀN HÀM handleCancel VÀO CardPaymentForm ĐỂ XẾP NÚT
            <CardPaymentForm
              onFakePay={handleFakePayment}
              onCancel={handleCancel}
            />
          )}
        </div>

        {/* --- CỘT PHẢI: HÓA ĐƠN VÀ QR --- */}
        <div className={styles.invoiceColumn}>
          <h3 className={styles.invoiceTitle}>Tóm tắt đơn hàng</h3>
          <div className={styles.detailsSection}>
            <div className={styles.detailItem}>
              <span>Loại dịch vụ</span>{" "}
              <strong>
                {sessionDetails.type === "upgrade_vip"
                  ? "Nâng cấp VIP"
                  : "Đẩy tin đăng"}
              </strong>
            </div>
            <div className={styles.detailItem}>
              <span>Mã giao dịch</span> <small>{sessionId}</small>
            </div>
            <div className={styles.detailItemAmount}>
              <span>Tổng tiền</span>{" "}
              <strong className={styles.amount} data-testid="total-amount">
                {sessionDetails.amount.toLocaleString()} VNĐ
              </strong>
            </div>
          </div>

          {/* Hiển thị QR Code chỉ khi phương thức là 'qr' */}
          {paymentMethod === "qr" && (
            <>
              {/* LOGO ĐÃ ĐƯA RA KHỎI QR */}
              <img src={appLogo} alt="Logo" className={styles.appLogo} />
              <div className={styles.qrCodeWrapper} data-testid="qr-code-display">
                <QRCodeSVG
                  value={confirmUrl}
                  size={200}
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>
              <p className={styles.qrNote}>
                Mở ứng dụng Ngân hàng/Ví để quét mã.
              </p>
            </>
          )}
          {paymentMethod === "card" && (
            <div className={styles.cardPaymentNotice}>
              <FaCreditCard size={50} color="#007bff" />
              <p>
                Vui lòng nhập thông tin thẻ ở cột bên trái để tiếp tục thanh
                toán.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PaymentPage;
