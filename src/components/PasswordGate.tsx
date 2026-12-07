"use client";

import { useCallback, useRef, useState } from "react";
import { Button, Input, type InputRef } from "antd";
import { motion } from "framer-motion";
import { passwordHash, wrongPasswordMessage } from "@/config/site";
import { safeEqual, sha256Hex } from "@/utils/sha256";

interface Props {
  /** Gọi khi mật khẩu đúng */
  onSuccess: () => void;
}

/**
 * Ô nhập mật khẩu dùng antd Input.Password.
 * So sánh bằng SHA-256 hash — không lưu chuỗi gốc.
 */
export default function PasswordGate({ onSuccess }: Props) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const inputRef = useRef<InputRef>(null);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      const input = value.trim();
      if (!input) return;

      const hash = sha256Hex(input);
      if (safeEqual(hash, passwordHash)) {
        setError(null);
        onSuccess();
        return;
      }

      // Sai mật khẩu: rung nhẹ ô nhập + hiện câu dễ thương
      setError(wrongPasswordMessage);
      setShaking(true);
      window.setTimeout(() => setShaking(false), 500);
      inputRef.current?.focus?.();
    },
    [value, onSuccess],
  );

  return (
    <motion.form
      onSubmit={handleSubmit}
      className="glass rounded-3xl px-4 sm:px-6 py-5 sm:py-6 w-full"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
    >
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
        <Input.Password
          ref={inputRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          onPressEnter={handleSubmit}
          placeholder="Đừng có mà mở trước nha"
          prefix={
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-[var(--gold)]/70"
              aria-hidden
            >
              <rect x="4" y="10" width="16" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
          }
          size="large"
          status={error ? "error" : undefined}
          autoComplete="off"
          aria-label="Mật khẩu"
          className={`${shaking ? "shake" : ""} flex-1`}
        />
        <Button
          htmlType="submit"
          type="primary"
          size="large"
          className="!rounded-xl !px-6 sm:!px-7"
          style={{
            background: "linear-gradient(135deg, #f5c451 0%, #e0a53c 100%)",
            color: "#2b1a05",
          }}
        >
          Không đoán nổi đâu
        </Button>
      </div>

      {error && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 text-center text-sm text-rose-300"
          role="alert"
        >
          {error}
        </motion.p>
      )}
    </motion.form>
  );
}
