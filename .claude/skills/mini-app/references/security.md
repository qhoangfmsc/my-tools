# Bảo mật

Áp dụng cho khung và mọi mini app. `tests/security.test.ts`, `tests/conventions.test.ts` (mục "security rules") kiểm tự động.

## File từ ngoài vào
Trước khi đọc, chép, phát hay đưa cho chương trình khác, gọi `core/main/security/file-guard.ts`:
- `inspectBytes(bytes, ['pdf' | 'docx' | 'text' | 'audio' | 'video'])`: đã có nội dung trong bộ nhớ.
- `inspectMedia(path, ['audio', 'video'])`: file media trên đĩa, chỉ đọc vài chục byte đầu.

Chặn chương trình và script (kể cả đổi đuôi), nội dung sai định dạng, PDF có mã tự chạy, DOCX có macro. Đây là kiểm hình dạng file,
không phải phần mềm diệt virus. Chương trình ngoài đọc file người dùng (ffmpeg) phải giới hạn giao thức.

## Nội dung từ ngoài (web, email, JD)
- Đưa cho AI thì dùng `ClaudeProvider` (không có công cụ), không dùng phiên có quyền chạy lệnh.
- Gmail chỉ đăng nhập bằng Google với quyền `gmail.readonly` (`job-search/main/gmail.ts`); không xin thêm quyền, không quay lại mật khẩu ứng dụng.
- Email chỉ tin khi Gmail xác nhận đúng tên miền gửi (`sentBySite`), không tin dòng người gửi.
- Không `innerHTML` nội dung ngoài; bản đóng gói cấm script viết thẳng trong trang.

## Mạng
- CSP cho `media-src` mọi địa chỉ `https:` để phát link nhạc người dùng đã lưu; chỉ cho âm thanh, hình; script và kết nối vẫn khoá.
- Server trong app phải kiểm `Host` và đòi bí mật với thiết bị lạ (xem `lan.md`).

## Trước khi cập nhật
`core/main/update/risk.ts` so mã nguồn với bản đang chạy: thư viện mới (nhất là có script khi cài), lệnh npm, file chạy khi build/cài,
code mới chạy chương trình ngoài, `eval`, mở cổng, địa chỉ mạng mới. Thanh cập nhật liệt kê để người dùng đọc rồi mới cho cập nhật.
Chế độ Dev chạy thẳng mã nguồn, không qua bước này.

## Bản đóng gói
`electronFuses` trong `electron-builder.yml` và `core/main/security/harden.ts`: không chạy app như Node, không cổng gỡ lỗi, chỉ nạp
code trong gói, cookie mã hoá. Không tắt để tiện gỡ lỗi; thử bằng bản có `APP_USER_DATA`.

## Khoá app
`core/main/lock/`: khoá từng mini app, và khoá cả Our World (id `APP_LOCK`, cùng mật khẩu). Đang khoá thì mini app không mở được,
phím tắt im, thông báo gửi qua `notify` bị giấu nội dung; màn hình chỉ được ẩn đi nên việc đang chạy không mất. Cửa sổ mới hay đường
thông báo riêng của mini app phải tự hỏi khoá, đừng để lộ nội dung. Đặt khoá mở bằng `LockPopup`, không chèn khối vào trang.
