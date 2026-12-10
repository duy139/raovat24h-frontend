// src/pages/ChatPage.jsx

import React, { useState } from "react";
import { Routes, Route, useParams } from "react-router-dom";
import ChatList from "../components/Chat/ChatList";
import ChatWindow from "../components/Chat/ChatWindow";
import styles from '../components/Chat/Chat.module.css';

function ChatPage() {
  const { chatId } = useParams();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

 return (
    <div className={`${styles.chatPageContainer} ${chatId ? styles.chatActive : ''} ${isSidebarOpen ? styles.sidebarOpen : ''}`}>

      {isSidebarOpen && <div className={styles.sidebarOverlay} onClick={toggleSidebar} />}
      
      <ChatList onToggleSidebar={toggleSidebar} />

      <Routes>
        <Route index element={
            <div className={styles.welcomeScreen}>
              <h1>Chọn một cuộc trò chuyện</h1>
            </div>
        } />
        <Route path=":chatId" element={<ChatWindow onToggleSidebar={toggleSidebar} />} />
      </Routes>
    </div>
  );
}

export default ChatPage;