"use client";

import { ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
import { antdTheme } from "@/config/theme";

/**
 * Provider toàn cục: bọc ConfigProvider của Ant Design với theme dark tùy chỉnh.
 * Locale tiếng Việt cho date picker / empty state của antd.
 */
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider theme={antdTheme} locale={viVN}>
      {children}
    </ConfigProvider>
  );
}
