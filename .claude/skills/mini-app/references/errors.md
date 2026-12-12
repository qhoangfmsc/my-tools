# Lỗi phải tự sửa

Lỗi không chỉ để báo. Thứ tự: **tự sửa và làm lại** → **hiện nút làm đúng việc cần làm** → **ghi rõ bước tiếp theo**.
Một câu "Không tìm thấy X" hay "Chưa đăng nhập" trơ trọi là lỗi chưa xong.

## Claude CLI (làm sẵn ở `core/`, mọi app dùng chung)
| Tình huống | App tự làm | Người dùng phải làm |
|---|---|---|
| Không thấy `claude` | quét lại PATH + các thư mục cài thường gặp, hỏi login shell (`core/main/ai/locate.ts`, cache 20 giây), rồi thử lại | chỉ khi vẫn không thấy: thẻ có nút **Chọn vị trí** (`ClaudeHelp.tsx`, `claude-setup.ts`), chọn xong việc đang dở tự chạy lại |
| Hết đăng nhập / token hết hạn | nhận ra từ lời CLI in ra (`isLoggedOut`) | thẻ có nút **Đăng nhập** chạy `claude auth login`; xong thì tự gọi lại việc đang dở |
| `/usage` không đọc được | thử `sessionPercentNow()` (một lời gọi haiku rất ngắn, server báo % phiên 5 giờ) | không cần |

Dùng thế nào:
- Gọi AI qua `ClaudeProvider.send` là có sẵn (kể cả `cancel()` dừng việc đang chờ). Chạy CLI theo cách khác (spawn riêng) thì bọc
  `withClaudeRecovery(() => việc)` từ `core/main/ai/recovery.ts` và `throw new Error(CLAUDE_MISSING)` khi `claudeBinary()` trả `null`.
  Truyền `signal` để huỷ việc thì việc chờ cũng dừng. Không tự viết chuỗi "Không tìm thấy Claude Code CLI…".
- Tìm binary luôn qua `claudeBinary()` (`core/main/env.ts`), không tự `findBinary` / `which`. Người dùng chọn tay thì `rememberClaudePath` ghi vào `.env`.
- Không có cửa sổ (test) thì việc lỗi ngay với lỗi gốc, không treo. Đóng thẻ thì việc đang chờ lỗi với đúng lỗi gốc. Chờ tối đa 10 phút.

## Viết lỗi mới
1. Lỗi sửa được bằng một nút (cài, đăng nhập, chọn file, cấp quyền): làm giống Claude CLI ở trên. Nút cấp quyền macOS đã có sẵn
   ở `ErrorToast` (`PANES`), thêm vào đó.
2. Lỗi tạm thời (mạng, tiến trình chậm): thử lại một lần trước khi báo (xem `withRetry` trong `dream/main/draw.ts`).
3. Còn lại: câu thông báo phải nói bước tiếp theo ("…, hãy thử lại", "…, hãy chọn file khác", "đợi xong rồi gửi tiếp").
   `tests/conventions.test.ts` (mục "errors fix themselves or say what to do") bắt `new Error('tiếng Việt')` không có bước tiếp theo.
   Danh sách lỗi cũ chưa sửa ở `tests/error-actions-baseline.json`: chỉ được bớt, sửa xong thì xoá dòng đó.
4. Chỗ hiện lỗi thất bại trong giao diện (ví dụ "Chưa đọc được…") luôn kèm nút **Thử lại**.
