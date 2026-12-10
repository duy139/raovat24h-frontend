// src/services/chatService.js
import { db } from "../firebase/config";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  serverTimestamp,
  orderBy,
  onSnapshot,
  arrayUnion,
  arrayRemove
} from "firebase/firestore";

import { getPublicUserProfile } from "./userService";
import { getPostById } from "./postService";

/**
 * TÌM HOẶC TẠO MỘT PHÒNG CHAT GIỮA 2 NGƯỜI.
 * @param {string} user1Id - UID của người dùng 1 (người mua).
 * @param {string} user2Id - UID của người dùng 2 (người bán).
 * @returns {Promise<string>} - ID của phòng chat.
 */
export const findOrCreateChatroom = async (user1Id, user2Id, productId) => {
  // --- CÔNG THỨC ID MỚI ---
  const chatroomId = [user1Id, user2Id].sort().join("_") + "_" + productId;
  const chatroomRef = doc(db, "chatrooms", chatroomId);

  const docSnap = await getDoc(chatroomRef);

  if (!docSnap.exists()) {
    // Nếu phòng chưa tồn tại, lấy thông tin sản phẩm để đính kèm
    const productData = await getPostById(productId);
    if (!productData) {
      throw new Error("Sản phẩm không tồn tại!");
    }

    await setDoc(chatroomRef, {
      members: [user1Id, user2Id],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastMessage: null,
      // Đính kèm thông tin sản phẩm
      productId: productId,
      productInfo: {
        name: productData.name,
        price: productData.price,
        imageUrl: productData.imageUrls[0],
      },
    });
    console.log("Đã tạo phòng chat mới:", chatroomId);
  }
  return chatroomId;
};

/**
 * GỬI MỘT TIN NHẮN MỚI (CÓ THỂ LÀ TEXT HOẶC ẢNH).
 * @param {string} chatroomId - ID của phòng chat.
 * @param {object} messageData - Object chứa thông tin tin nhắn.
 */
export const sendMessage = async (chatroomId, messageData) => {
  const messagesRef = collection(db, "chatrooms", chatroomId, "messages");

  // Thêm tin nhắn mới vào sub-collection
  const docRef = await addDoc(messagesRef, {
    ...messageData,
    createdAt: serverTimestamp(),
  });

  let lastMessageText = "";
  if (messageData.type === "image") {
    lastMessageText = "[Hình ảnh]";
  } else {
    lastMessageText = messageData.text;
  }

  // Tìm đối phương để reset ẩn, xóa và đánh dấu chưa đọc
  const members = chatroomId.split("_");
  const otherUserId = members.find((id) => id !== messageData.senderId);

  const chatroomRef = doc(db, "chatrooms", chatroomId);
  const updatePayload = {
    lastMessage: {
      text: lastMessageText,
      sentBy: messageData.senderId,
      sentAt: serverTimestamp(),
    },
    updatedAt: serverTimestamp(),
  };

  if (otherUserId) {
    updatePayload.hiddenBy = arrayRemove(otherUserId);
    updatePayload.deletedBy = arrayRemove(otherUserId);
    updatePayload.unreadBy = arrayUnion(otherUserId);
  }

  await updateDoc(chatroomRef, updatePayload);

  return docRef.id; // Trả về ID của tin nhắn vừa tạo
};

/**
 * "NGHE LÉN" DANH SÁCH CÁC PHÒNG CHAT CỦA USER.
 * @param {string} userId - UID của người dùng hiện tại.
 * @param {function} callback - Hàm sẽ được gọi mỗi khi có thay đổi.
 * @returns {function} - Hàm `unsubscribe` để ngừng nghe lén.
 */
export const getChatroomsListener = (userId, callback) => {
  const q = query(
    collection(db, "chatrooms"),
    where("members", "array-contains", userId),
    orderBy("updatedAt", "desc")
  );
  const unsubscribe = onSnapshot(q, async (querySnapshot) => {
    const chatroomsPromises = querySnapshot.docs.map(async (doc) => {
      const roomData = { id: doc.id, ...doc.data() };

      // Tìm ID của đối phương trong cuộc trò chuyện
      const otherUserId = roomData.members.find((id) => id !== userId);

      if (otherUserId) {
        const otherUserProfile = await getPublicUserProfile(otherUserId);
        roomData.otherUser = otherUserProfile;
      }
      return roomData;
    });

    const chatroomsWithData = await Promise.all(chatroomsPromises);
    callback(chatroomsWithData);
  });
  return unsubscribe;
};

/**
 * "NGHE LÉN" CÁC TIN NHẮN TRONG MỘT PHÒNG CHAT CỤ THỂ.
 * @param {string} chatroomId - ID của phòng chat.
 * @param {function} callback - Hàm sẽ được gọi mỗi khi có thay đổi.
 * @returns {function} - Hàm `unsubscribe` để ngừng nghe lén.
 */
export const getMessagesListener = (chatroomId, callback) => {
  const messagesRef = collection(db, "chatrooms", chatroomId, "messages");
  const q = query(messagesRef, orderBy("createdAt", "asc")); // Sắp xếp từ cũ đến mới

  const unsubscribe = onSnapshot(q, (querySnapshot) => {
    const messages = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    callback(messages);
  });
  return unsubscribe;
};

export const hideChatroom = async (chatroomId, userId) => {
  const chatroomRef = doc(db, "chatrooms", chatroomId);
  await updateDoc(chatroomRef, {
    hiddenBy: arrayUnion(userId),
  });
};

export const unhideChatroom = async (chatroomId, userId) => {
  const chatroomRef = doc(db, "chatrooms", chatroomId);
  await updateDoc(chatroomRef, {
    hiddenBy: arrayRemove(userId),
  });
};

export const deleteChatroom = async (chatroomId, userId) => {
  const chatroomRef = doc(db, "chatrooms", chatroomId);
  await updateDoc(chatroomRef, {
    deletedBy: arrayUnion(userId),
  });
};

export const markAsUnread = async (chatroomId, userId) => {
  const chatroomRef = doc(db, "chatrooms", chatroomId);
  await updateDoc(chatroomRef, {
    unreadBy: arrayUnion(userId),
  });
};

export const markAsRead = async (chatroomId, userId) => {
  const chatroomRef = doc(db, "chatrooms", chatroomId);
  await updateDoc(chatroomRef, {
    unreadBy: arrayRemove(userId),
  });
};

export const confirmDeal = async (buyerId, sellerId, productId) => {
  const dealId = `${buyerId}_${sellerId}_${productId}`;
  const dealRef = doc(db, "successful_deals", dealId);
  await setDoc(dealRef, {
    buyerId,
    sellerId,
    productId,
    createdAt: serverTimestamp(),
  });
};
