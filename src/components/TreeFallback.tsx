"use client";

/**
 * Bản dự phòng khi WebGL không khả dụng: cây thông bằng SVG + tuyết CSS.
 * Giữ cùng bảng màu với bản 3D để không bị "lệch chất".
 */
export default function TreeFallback() {
  return (
    <div className="relative flex h-full w-full items-end justify-center">
      <svg
        viewBox="0 0 300 420"
        className="tree-fallback-glow h-[92%] w-auto"
        aria-label="Cây thông Noel"
        role="img"
      >
        <defs>
          <linearGradient id="leafGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2a7a5b" />
            <stop offset="100%" stopColor="#123a2c" />
          </linearGradient>
          <radialGradient id="starGrad">
            <stop offset="0%" stopColor="#fff6d5" />
            <stop offset="100%" stopColor="#f5c451" />
          </radialGradient>
        </defs>

        {/* Thân cây */}
        <rect x="141" y="360" width="18" height="46" rx="3" fill="#4a3524" />

        {/* Tầng hình nón */}
        <polygon points="150,40 210,140 90,140" fill="url(#leafGrad)" />
        <polygon points="150,95 222,200 78,200" fill="url(#leafGrad)" opacity="0.96" />
        <polygon points="150,150 234,262 66,262" fill="url(#leafGrad)" opacity="0.92" />
        <polygon points="150,205 244,330 56,330" fill="url(#leafGrad)" opacity="0.88" />

        {/* Dây đèn xoắn ốc */}
        <path
          d="M78 140 Q150 160 222 140 T78 262 Q150 285 222 262 T56 330"
          fill="none"
          stroke="#f5c451"
          strokeWidth="1.6"
          strokeDasharray="2 7"
          opacity="0.85"
        />
        {/* Bóng đèn */}
        {[
          [110, 152],
          [165, 168],
          [200, 148],
          [96, 214],
          [150, 232],
          [205, 210],
          [85, 282],
          [140, 300],
          [196, 278],
          [215, 316],
          [90, 320],
        ].map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r="3.4"
            fill={["#ffd76a", "#ff6b5a", "#fff4d6", "#ffb347"][i % 4]}
            opacity="0.95"
          />
        ))}

        {/* Quả châu */}
        {[
          [125, 120],
          [178, 130],
          [110, 190],
          [192, 186],
          [150, 250],
          [92, 300],
          [205, 300],
        ].map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r="4.5"
            fill={["#c0392b", "#f5c451", "#d8dde6"][i % 3]}
          />
        ))}

        {/* Ngôi sao trên đỉnh */}
        <polygon
          points="150,14 156,32 175,32 160,43 165,62 150,51 135,62 140,43 125,32 144,32"
          fill="url(#starGrad)"
        />

        {/* Hộp quà dưới gốc */}
        <g>
          <rect x="92" y="366" width="40" height="30" rx="3" fill="#7b1e2b" />
          <rect x="102" y="366" width="6" height="30" fill="#f5c451" />
          <rect x="168" y="372" width="34" height="24" rx="3" fill="#1f5c45" />
          <rect x="176" y="372" width="5" height="24" fill="#f5c451" />
          <rect x="130" y="378" width="28" height="20" rx="3" fill="#c9a227" />
        </g>
      </svg>
    </div>
  );
}
