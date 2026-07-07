"use client";

import { useState } from "react";
import {
  BookOpen,
  Download,
  FolderOpen,
  PlayCircle,
  Send,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Terminal,
  CheckCircle,
  AlertCircle,
  Zap,
  Star,
} from "lucide-react";

const Chrome = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="4" />
    <line x1="21.17" y1="8" x2="12" y2="8" />
    <line x1="3.95" y1="6.06" x2="8.54" y2="14" />
    <line x1="10.88" y1="21.94" x2="15.46" y2="14" />
  </svg>
);

interface Step {
  icon: React.ReactNode;
  title: string;
  description: React.ReactNode;
}

interface Section {
  id: string;
  emoji: string;
  title: string;
  badge?: string;
  badgeColor?: string;
  steps: Step[];
}

export default function HelpGuide() {
  const [openSection, setOpenSection] = useState<string | null>("extension");

  const toggle = (id: string) =>
    setOpenSection((prev) => (prev === id ? null : id));

  const sections: Section[] = [
    {
      id: "extension",
      emoji: "🧩",
      title: "Cài đặt Chrome Extension (Phương án A — Nhanh nhất)",
      badge: "Khuyên dùng",
      badgeColor: "bg-orange-500/15 text-orange-400 border-orange-500/25",
      steps: [
        {
          icon: <Chrome className="w-4 h-4 text-blue-400" />,
          title: 'Mở trang tiện ích Chrome',
          description: (
            <>
              Gõ vào thanh địa chỉ Chrome:{" "}
              <code className="px-1.5 py-0.5 rounded bg-white/10 text-orange-300 text-[11px] font-mono">
                chrome://extensions
              </code>{" "}
              và nhấn Enter.
            </>
          ),
        },
        {
          icon: <Zap className="w-4 h-4 text-yellow-400" />,
          title: "Bật Chế độ Nhà phát triển",
          description: (
            <>
              Ở góc phải trên cùng, bật toggle{" "}
              <strong className="text-white">
                "Chế độ dành cho nhà phát triển"
              </strong>{" "}
              (Developer mode). Toggle chuyển sang màu xanh là thành công.
            </>
          ),
        },
        {
          icon: <FolderOpen className="w-4 h-4 text-green-400" />,
          title: 'Bấm "Tải tiện ích đã giải nén"',
          description: (
            <>
              Bấm nút{" "}
              <strong className="text-white">"Tải tiện ích đã giải nén"</strong>{" "}
              (Load unpacked) ở góc trái trên. Cửa sổ chọn thư mục sẽ mở ra.
              Điều hướng đến:{" "}
              <code className="px-1.5 py-0.5 rounded bg-white/10 text-green-300 text-[11px] font-mono break-all">
                d:\sontayweb\toolShopee\shopee-scraper-extension
              </code>{" "}
              và bấm{" "}
              <strong className="text-white">"Chọn thư mục"</strong>.
            </>
          ),
        },
        {
          icon: <CheckCircle className="w-4 h-4 text-green-400" />,
          title: 'Extension xuất hiện với icon "P" màu cam',
          description: (
            <>
              Extension{" "}
              <strong className="text-white">ProductPulse Scraper</strong> sẽ
              xuất hiện trong danh sách. Icon{" "}
              <span className="inline-flex items-center justify-center w-5 h-5 bg-orange-500 rounded text-white text-xs font-black">
                P
              </span>{" "}
              màu cam sẽ hiện trên thanh công cụ Chrome (bạn có thể phải ghim
              nó bằng cách bấm icon ghim ▶).
            </>
          ),
        },
      ],
    },
    {
      id: "collect",
      emoji: "📦",
      title: "Thu thập dữ liệu từ Shopee",
      steps: [
        {
          icon: <ExternalLink className="w-4 h-4 text-blue-400" />,
          title: "Mở trang tìm kiếm Shopee",
          description: (
            <>
              Vào Chrome và truy cập:{" "}
              <code className="px-1.5 py-0.5 rounded bg-white/10 text-blue-300 text-[11px] font-mono">
                shopee.vn/search?keyword=may+massage+dau+goi
              </code>
              . Thay từ khóa theo nhu cầu của bạn.
            </>
          ),
        },
        {
          icon: <PlayCircle className="w-4 h-4 text-purple-400" />,
          title: "Cuộn trang để tải sản phẩm",
          description: (
            <>
              Đợi trang tải xong (~2-3 giây). Sau đó{" "}
              <strong className="text-white">cuộn xuống chậm</strong> để
              Shopee lazy-load thêm sản phẩm. Extension sẽ tự động{" "}
              <strong className="text-white">intercept API response</strong>{" "}
              của Shopee và thu thập dữ liệu sản phẩm ngầm trong nền.
            </>
          ),
        },
        {
          icon: <Download className="w-4 h-4 text-orange-400" />,
          title: 'Bấm icon "P" → Tải xuống JSON',
          description: (
            <>
              Bấm icon{" "}
              <span className="inline-flex items-center justify-center w-5 h-5 bg-orange-500 rounded text-white text-xs font-black">
                P
              </span>{" "}
              trên thanh Chrome. Popup hiển thị số sản phẩm đã thu thập. Chọn{" "}
              <strong className="text-white">danh mục phù hợp</strong> rồi bấm{" "}
              <strong className="text-white">"Tải xuống JSON"</strong>. File{" "}
              <code className="text-[11px] font-mono text-green-300">
                shopee_keyword_ngay.json
              </code>{" "}
              sẽ tự tải về thư mục Downloads.
            </>
          ),
        },
        {
          icon: <AlertCircle className="w-4 h-4 text-yellow-400" />,
          title: "Nếu số sản phẩm = 0 (Fallback)",
          description: (
            <>
              Bấm nút{" "}
              <strong className="text-white">"Thu thập từ DOM"</strong> trong
              popup. Đây là phương án dự phòng khi API intercept không hoạt
              động, sẽ đọc trực tiếp từ HTML của trang.
            </>
          ),
        },
      ],
    },
    {
      id: "pipeline",
      emoji: "⚙️",
      title: "Chạy quy trình phân tích",
      steps: [
        {
          icon: <Download className="w-4 h-4 text-blue-400" />,
          title: "Kéo thả file JSON vào vùng Upload",
          description: (
            <>
              Vào tab{" "}
              <strong className="text-white">"Tổng quan điều hành"</strong> và
              kéo thả file{" "}
              <code className="text-[11px] font-mono text-blue-300">
                .json
              </code>{" "}
              vào ô Upload màu xám. Hệ thống sẽ tự động nạp dữ liệu.
            </>
          ),
        },
        {
          icon: <PlayCircle className="w-4 h-4 text-orange-400" />,
          title: 'Chạy "Chuẩn hóa dữ liệu" (Bước 1)',
          description: (
            <>
              Bấm nút{" "}
              <strong className="text-white">Chạy</strong> ở ô{" "}
              <em>Chuẩn hóa dữ liệu</em>. Hệ thống chuyển dữ liệu thô thành
              sản phẩm và lịch sử giá/bán hàng có cấu trúc.
            </>
          ),
        },
        {
          icon: <Star className="w-4 h-4 text-yellow-400" />,
          title: 'Chạy "Chấm điểm cơ hội" (Bước 2)',
          description: (
            <>
              Bấm nút{" "}
              <strong className="text-white">Chạy</strong> ở ô{" "}
              <em>Chấm điểm cơ hội</em>. Thuật toán sẽ tính điểm tăng
              trưởng, bão hòa, và phù hợp giá cho từng sản phẩm.
            </>
          ),
        },
        {
          icon: <Send className="w-4 h-4 text-green-400" />,
          title: "Gửi thông báo Telegram (Bước 3, tùy chọn)",
          description: (
            <>
              Bấm{" "}
              <strong className="text-white">Gửi Alert</strong> để đẩy top 10
              cơ hội về Telegram bot của bạn. Sau đó vào tab{" "}
              <strong className="text-white">"Cơ hội Mới nổi"</strong> để xem
              bảng kết quả trực quan.
            </>
          ),
        },
      ],
    },
    {
      id: "affiliate",
      emoji: "🔑",
      title: "Shopee Affiliate API (Phương án B — Tự động hoàn toàn)",
      badge: "Ổn định nhất",
      badgeColor: "bg-blue-500/15 text-blue-400 border-blue-500/25",
      steps: [
        {
          icon: <ExternalLink className="w-4 h-4 text-blue-400" />,
          title: "Đăng ký tài khoản Shopee Affiliate",
          description: (
            <>
              Truy cập{" "}
              <a
                href="https://affiliate.shopee.vn/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:underline"
              >
                affiliate.shopee.vn
              </a>{" "}
              → Đăng ký tài khoản → Vào mục{" "}
              <strong className="text-white">Developer</strong> → Yêu cầu cấp
              API Key (mất 1-3 ngày xét duyệt).
            </>
          ),
        },
        {
          icon: <Terminal className="w-4 h-4 text-green-400" />,
          title: "Cấu hình API Key vào .env",
          description: (
            <>
              Khi nhận được key, mở file{" "}
              <code className="text-[11px] font-mono text-green-300">
                productpulse-tmp\.env
              </code>{" "}
              và thêm dòng:
              <div className="mt-2 p-2 rounded-lg bg-black/40 border border-white/10 font-mono text-[11px] text-green-400">
                SHOPEE_AFFILIATE_API_KEY=your_key_here
              </div>
            </>
          ),
        },
        {
          icon: <CheckCircle className="w-4 h-4 text-green-400" />,
          title: "Restart server — Tự động hoàn toàn từ đây",
          description: (
            <>
              Dừng server (Ctrl+C) và chạy lại{" "}
              <code className="text-[11px] font-mono text-orange-300">
                npm run start:dev
              </code>
              . Hệ thống sẽ tự động quét Shopee lúc{" "}
              <strong className="text-white">6:00 sáng</strong>, chấm điểm lúc{" "}
              <strong className="text-white">6:30</strong> và gửi Telegram lúc{" "}
              <strong className="text-white">7:00</strong> mỗi ngày mà không
              cần thao tác thủ công.
            </>
          ),
        },
      ],
    },
    {
      id: "faq",
      emoji: "❓",
      title: "Câu hỏi thường gặp",
      steps: [
        {
          icon: <AlertCircle className="w-4 h-4 text-red-400" />,
          title: 'Extension báo "0 sản phẩm" sau khi cuộn trang?',
          description: (
            <>
              Thử bấm nút{" "}
              <strong className="text-white">"Thu thập từ DOM (Fallback)"</strong>{" "}
              trong popup. Nếu vẫn không có, Shopee có thể đã cập nhật cấu trúc
              API — hãy liên hệ để cập nhật extension.
            </>
          ),
        },
        {
          icon: <AlertCircle className="w-4 h-4 text-yellow-400" />,
          title: "Điểm sản phẩm đều 3.81/10, không phân biệt được?",
          description: (
            <>
              Điểm cơ bản 3.81/10 là bình thường khi chỉ có{" "}
              <strong className="text-white">1 ngày dữ liệu</strong>. Hệ thống
              cần ít nhất{" "}
              <strong className="text-white">7 ngày snapshot</strong> để tính
              tốc độ tăng trưởng. Import dữ liệu mỗi ngày và điểm số sẽ dần
              chính xác hơn.
            </>
          ),
        },
        {
          icon: <AlertCircle className="w-4 h-4 text-blue-400" />,
          title: "Giá sản phẩm hiển thị sai (quá lớn hoặc quá nhỏ)?",
          description: (
            <>
              Shopee lưu giá nội bộ nhân với{" "}
              <code className="text-[11px] font-mono text-orange-300">
                100.000
              </code>
              . Extension đã tự động chia lại trước khi xuất JSON. Nếu giá vẫn
              sai, hãy kiểm tra giá trị{" "}
              <code className="text-[11px] font-mono text-orange-300">
                price
              </code>{" "}
              trong file JSON sau khi tải về.
            </>
          ),
        },
      ],
    },
  ];

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/20">
          <BookOpen className="w-5 h-5 text-orange-400" />
        </div>
        <div>
          <h2 className="text-xl font-black text-white">Hướng dẫn Sử dụng</h2>
          <p className="text-xs text-gray-400">
            Quy trình thu thập dữ liệu và phân tích cơ hội với ProductPulse
          </p>
        </div>
      </div>

      {/* Sections */}
      {sections.map((section) => (
        <div
          key={section.id}
          className="rounded-2xl glass-card overflow-hidden"
        >
          {/* Section Header */}
          <button
            onClick={() => toggle(section.id)}
            className="w-full flex items-center justify-between p-5 text-left cursor-pointer hover:bg-white/[0.02] transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="text-xl">{section.emoji}</span>
              <span className="font-bold text-white text-sm">
                {section.title}
              </span>
              {section.badge && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${section.badgeColor}`}
                >
                  {section.badge}
                </span>
              )}
            </div>
            {openSection === section.id ? (
              <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
            )}
          </button>

          {/* Steps */}
          {openSection === section.id && (
            <div className="px-5 pb-5 space-y-4 border-t border-white/5 pt-4">
              {section.steps.map((step, idx) => (
                <div key={idx} className="flex gap-3">
                  {/* Step number + icon */}
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <div className="w-7 h-7 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[11px] font-black text-gray-400">
                      {idx + 1}
                    </div>
                    {idx < section.steps.length - 1 && (
                      <div className="w-px flex-1 bg-white/5 my-1" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 pb-1">
                    <div className="flex items-center gap-2 mb-1.5">
                      {step.icon}
                      <span className="text-sm font-bold text-white">
                        {step.title}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      {/* Quick reference */}
      <div className="p-5 rounded-2xl glass-card space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Terminal className="w-4 h-4 text-orange-400" />
          Lệnh thủ công nhanh (khi không dùng Dashboard)
        </h3>
        <div className="space-y-2 font-mono text-[11px]">
          {[
            {
              label: "Import JSON",
              cmd: 'curl -X POST http://localhost:3000/imports/shopee-json -H "Content-Type: application/json" -d @file.json',
            },
            {
              label: "Normalize",
              cmd: 'curl -X POST http://localhost:3000/jobs/normalize -H "Content-Type: application/json" -d \'{"source":"shopee","date":"2026-07-06"}\'',
            },
            {
              label: "Score",
              cmd: 'curl -X POST http://localhost:3000/jobs/score -H "Content-Type: application/json" -d \'{"source":"shopee","date":"2026-07-06"}\'',
            },
            {
              label: "Alert",
              cmd: 'curl -X POST http://localhost:3000/alerts/telegram/daily -H "Content-Type: application/json" -d \'{"date":"2026-07-06"}\'',
            },
          ].map((item) => (
            <div key={item.label} className="space-y-0.5">
              <div className="text-gray-500 text-[10px] uppercase tracking-wider font-sans">
                {item.label}
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/8 text-green-400 break-all leading-relaxed">
                {item.cmd}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
