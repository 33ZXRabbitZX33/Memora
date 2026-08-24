# Masterplan: Personal People CRM App

> App cá nhân giúp lưu trữ thông tin về mọi người mình gặp trong đời (người thân, bạn bè, đối tác...), có khả năng tra cứu bằng AI như một trợ lý/thư ký riêng.

---

## 1. Mục tiêu

- Lưu trữ thông tin chi tiết về từng người: tên, ngày sinh, nơi sinh, sở thích, ghi chú, ảnh...
- Tra cứu nhanh, kể cả bằng câu hỏi tự nhiên (không chỉ search từ khóa chính xác)
- Không bị giới hạn bởi trí nhớ khi gặp càng ngày càng nhiều người

## 2. Nền tảng

**Web app** — dùng được trên máy tính (nhập liệu kỹ) lẫn điện thoại (note nhanh lúc đang gặp người ta ngoài đời).

---

## 3. Data Model (những gì lưu cho mỗi người)

| Field | Mô tả |
|---|---|
| Tên, biệt danh, ảnh đại diện | Thông tin cơ bản |
| Ngày sinh, nơi sinh | |
| Mối quan hệ | gia đình / bạn / đối tác / khách hàng / networking... |
| Nơi gặp lần đầu, ngày gặp lần đầu | |
| Thông tin liên hệ | SĐT, email, social |
| Sở thích, thói quen | |
| Tags | tự đặt, linh hoạt (vd: "đồng nghiệp cũ", "gặp ở sự kiện X") |
| Mức độ thân thiết / ưu tiên | optional, để filter nhanh |
| **Notes (timeline)** | nhiều note theo thời gian, KHÔNG phải 1 field text tĩnh — mỗi note có ngày + nội dung, cập nhật liên tục theo thời gian |
| **Album ảnh** | nhiều ảnh/người, mỗi ảnh có caption + ngày chụp |

---

## 4. Tính năng chính

1. Thêm/sửa/xoá người, thêm note theo timeline
2. Search full-text (tên, note, tag)
3. Filter theo tag / mối quan hệ / nơi gặp
4. Nhắc sinh nhật sắp tới
5. Import nhanh bằng AI: chụp danh thiếp → OCR → tự điền form
6. Voice note → AI tự tóm tắt thành note (nói xong sau khi gặp ai đó, khỏi gõ)
7. **Album ảnh riêng cho từng người** (xem mục 6)
8. **AI Query Assistant** — hỏi bằng ngôn ngữ tự nhiên (xem mục 5)

---

## 5. AI Query Assistant (RAG)

Mục tiêu: hỏi kiểu *"ngày 15/3 mình gặp ai?"* hoặc *"ai đã tặng mình cái đồng hồ?"* và AI trả lời như một trợ lý/thư ký.

**Kiến trúc 2 tầng xử lý câu hỏi:**

- **Câu hỏi có cấu trúc rõ** (có ngày, có tên cụ thể) → query thẳng DB, nhanh, chính xác, không tốn API
- **Câu hỏi mờ theo ngữ nghĩa** (vd "ai thích cà phê giống mình") → semantic search bằng vector embedding, rồi đưa kết quả cho Claude API tổng hợp trả lời tự nhiên

**Luồng kỹ thuật:**
1. Mỗi khi thêm/sửa note hoặc caption ảnh → gọi Voyage AI (`voyage-4-lite`) tạo embedding → lưu vào Postgres qua extension `pgvector`
2. Khi user hỏi → (tuỳ chọn) dùng Claude để phân loại ý định câu hỏi (structured vs semantic)
3. Semantic: tìm top note/ảnh liên quan nhất bằng vector similarity → gửi cho Claude API kèm câu hỏi → Claude trả lời tự nhiên
4. Structured: query trực tiếp field ngày/tên trong DB

**Độ khó:** Trung bình — không cần train model, chủ yếu là ghép API và thiết kế luồng phân loại câu hỏi cho chuẩn.

**Chi phí:** Rất thấp ở quy mô cá nhân — Voyage AI tặng 200 triệu token miễn phí lúc đầu, giá $0.02/triệu token sau đó; Claude API chỉ tốn khi trả lời câu hỏi, vài phần nghìn đô/lần nếu context gọn.

---

## 6. Album ảnh theo từng người

- Lưu trên Supabase Storage, path dạng `person_id/filename.jpg` để tách folder logic theo người
- DB chỉ lưu path/URL + metadata (caption, ngày chụp), không lưu file binary trong Postgres
- UI: tab "Ảnh" trong trang chi tiết mỗi người, dạng grid
- Bonus: auto-caption ảnh bằng Claude Vision → caption cũng được embed, search ảnh theo nghĩa được luôn (không chỉ text note)

**Độ khó:** Thấp — CRUD file khá chuẩn với Supabase SDK.

---

## 7. Tech Stack đề xuất

| Thành phần | Lựa chọn |
|---|---|
| Frontend | React (hoặc Next.js) |
| Backend | Node.js (Express) hoặc Python (FastAPI) |
| Database | PostgreSQL (Supabase/Neon), extension `pgvector` cho semantic search |
| File storage | Supabase Storage |
| Embedding | Voyage AI (`voyage-4-lite`) |
| AI trả lời / vision | Claude API |
| Hosting | Vercel (frontend) + Supabase (backend/db/storage) |

---

## 8. Data Model chi tiết (sơ bộ, chờ finalize thành SQL schema)

- `people`: id, name, birthday, birthplace, relationship_type, created_at...
- `notes`: id, person_id, content, created_at
- `photos`: id, person_id, url, caption, taken_at
- `tags` + bảng nối `person_tags`
- `embeddings`: id, person_id, source_type (note/photo), source_id, vector

---

## 9. Ước tính chi phí (quy mô cá nhân — vài trăm đến vài nghìn người)

| Hạng mục | Free tier | Khi cần nâng cấp |
|---|---|---|
| Supabase DB + Storage | $0 (500 MB DB, 1 GB file storage) | Pro $25/tháng (8 GB DB, 100 GB storage) nếu ảnh nhiều |
| Voyage AI embedding | $0 (200 triệu token miễn phí) | $0.02/triệu token sau đó — gần như không đáng kể |
| Claude API (trả lời + vision) | Trả theo lượng dùng | Vài đô/tháng ở mức dùng cá nhân bình thường |
| Hosting (Vercel) | $0 (free tier đủ dùng) | — |

→ **Tổng chi phí khởi điểm: gần như $0/tháng**, chỉ tăng khi lưu rất nhiều ảnh hoặc dùng AI assistant rất thường xuyên.

---

## 10. Thứ tự ưu tiên xây dựng

1. CRUD cơ bản: thêm/sửa người, note theo timeline
2. Album ảnh (dễ, giá trị cao)
3. Search full-text + filter tag
4. AI Query Assistant (khó hơn, là điểm nhấn khác biệt)
5. Bonus: OCR danh thiếp, voice note, auto-caption ảnh

---

## 11. Việc tiếp theo

- [ ] Chốt schema SQL chi tiết (`CREATE TABLE`)
- [ ] Dựng UI mockup/prototype
- [ ] Setup Supabase project (DB + Storage + pgvector)
- [ ] Build CRUD cơ bản trước khi thêm AI
