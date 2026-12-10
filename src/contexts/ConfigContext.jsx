// src/contexts/ConfigContext.jsx

import React, { createContext, useState, useEffect, useContext } from 'react';
import { getAppConfig } from '../services/configService';

// 1. Tạo ra cái "Không gian" (Context)
const ConfigContext = createContext(null);

// 2. Tạo ra "Nhà cung cấp" (Provider)
export const ConfigProvider = ({ children }) => {
    const [config, setConfig] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const appConfig = await getAppConfig();
                setConfig(appConfig);
            } catch (error) {
                console.error("Không thể tải cấu hình ứng dụng:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchConfig();
    }, []); // [] nghĩa là chỉ chạy 1 lần duy nhất khi app khởi động

    // Chỉ render các component con khi đã tải xong config
    if (loading) {
        return <div>Đang tải cấu hình ứng dụng...</div>; // Hoặc một cái spinner đẹp hơn
    }

    return (
        <ConfigContext.Provider value={config}>
            {children}
        </ConfigContext.Provider>
    );
};

// 3. Tạo ra "Người tiêu dùng" (Custom Hook)
export const useConfig = () => {
    return useContext(ConfigContext);
};