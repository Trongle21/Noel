import type { ThemeConfig } from "antd";
import { theme } from "antd";

/**
 * Theme Ant Design — dark tùy chỉnh theo bảng màu của dự án.
 * Chỉ dùng cho Input.Password, Button, Modal, ConfigProvider.
 */
export const antdTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: "#f5c451",
    colorInfo: "#f5c451",
    colorSuccess: "#7fb069",
    colorBgBase: "#0b1026",
    colorBgContainer: "rgba(255, 255, 255, 0.06)",
    colorTextBase: "#f4f7ff",
    colorBorder: "rgba(245, 196, 81, 0.35)",
    borderRadius: 12,
    fontFamily: "var(--font-body), system-ui, sans-serif",
    controlOutline: "rgba(245, 196, 81, 0.2)",
  },
  components: {
    Button: {
      primaryShadow: "0 0 18px rgba(245, 196, 81, 0.35)",
      fontWeight: 600,
    },
    Input: {
      colorBgContainer: "rgba(11, 16, 38, 0.55)",
      activeShadow: "0 0 0 2px rgba(245, 196, 81, 0.25)",
    },
    Modal: {
      contentBg: "rgba(11, 16, 38, 0.9)",
      headerBg: "transparent",
    },
  },
};
