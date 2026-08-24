# Sổ Người Quen — Phần 1: CRUD cơ bản

Đây là phần đầu tiên: thêm/xem người + ghi chú theo timeline. Chưa có album ảnh và AI query (sẽ làm ở các phần sau).

## Setup (làm 1 lần)

1. **Tạo project Supabase** tại https://supabase.com (free tier là đủ dùng lúc đầu)
2. Vào **SQL Editor** trong Supabase dashboard, chạy lần lượt 3 file theo đúng thứ tự:
   - `supabase/schema.sql` — tạo bảng
   - `supabase/rls_policies.sql` — bật bảo mật (RLS) + policy cho phép truy cập
   - `supabase/storage_setup.sql` — tạo bucket lưu ảnh + policy
3. Vào **Project Settings → API Keys**, copy `Project URL` và `Publishable key` (trước đây gọi là "anon key")
4. Đổi tên file `.env.local.example` thành `.env.local`, điền 2 giá trị trên vào

## Chạy local

```bash
npm install
npm run dev
```

Mở http://localhost:3000

## Cấu trúc

```
app/
  page.tsx              → trang chính, danh sách người (dạng index card)
  people/new/page.tsx   → form thêm người mới
  people/[id]/page.tsx  → chi tiết 1 người + timeline note
lib/supabase.ts         → kết nối Supabase + type định nghĩa
supabase/schema.sql     → toàn bộ database schema
```

## Đã làm được ở phần này

- Thêm người mới (tên, ngày sinh, nơi sinh, mối quan hệ, nơi/ngày gặp lần đầu, liên hệ, sở thích)
- Xem danh sách tất cả mọi người dạng thẻ (index card)
- Xem/sửa/xoá chi tiết 1 người
- Thêm/xoá ghi chú theo timeline (nhiều note/người, có ngày)
- Album ảnh: upload nhiều ảnh/người, xem dạng lưới, xoá ảnh
- Tag: thêm/xoá tag cho từng người
- Search + filter: tìm theo tên/alias, lọc theo tag ở trang chủ
- **AI Query Assistant** (`/ask`): hỏi bằng ngôn ngữ tự nhiên, có câu hỏi theo ngày (query thẳng DB) và câu hỏi mờ theo nghĩa (semantic search + Claude trả lời)

## Setup thêm cho AI Query Assistant

1. Chạy thêm file `supabase/rag_functions.sql` trong SQL Editor (sau 3 file trước)
2. Chạy thêm file `supabase/migration_address_and_person_filter.sql` (thêm field Address + cải thiện AI search theo người)
3. Lấy **Voyage AI key**: đăng ký tại https://www.voyageai.com → tạo API key (có 200 triệu token miễn phí)
4. Lấy **Anthropic API key**: đăng ký tại https://console.anthropic.com → Settings → API Keys → Create Key
5. Thêm 2 dòng vào `.env.local`:
   ```
   VOYAGE_API_KEY=...
   ANTHROPIC_API_KEY=...
   ```
6. Restart `npm run dev`

## Cải tiến thêm (đợt 2)

- Note giờ có thể chọn ngày (quá khứ/tương lai), không mặc định luôn là hôm nay
- Timeline note gom nhóm theo tháng, chỉ hiện 2 tháng gần nhất, có nút "xem thêm"
- AI Assistant: nếu câu hỏi nhắc rõ tên 1 người, ưu tiên tìm trong phạm vi người đó trước (chính xác hơn khi 1 người có nhiều note)
- Thêm field Address riêng (tách khỏi note, hiển thị trong hồ sơ)
- Interests đổi sang nhập dạng tag rời, tránh lỗi viết dính chữ

Lưu ý: chỉ những note/profile thêm **sau khi** setup xong 2 key này mới được đánh index để AI tìm thấy.

## Chưa làm (các phần tiếp theo)

- [ ] Nhắc sinh nhật
- [ ] Import danh thiếp bằng OCR
- [ ] Voice note → tự tóm tắt
- [ ] Auto-caption ảnh bằng Claude Vision (để search ảnh theo nghĩa)
