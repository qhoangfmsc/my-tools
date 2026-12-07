# Our Globe (my-tools)

App Electron chứa nhiều mini app. Khung chung ở `src/core/`, mỗi mini app ở `src/tools/<mã>/`.

**Trước khi tạo mới hoặc sửa một mini app, dùng skill `mini-app`** (`.claude/skills/mini-app/`): ở đó có
những thứ dùng chung đã làm sẵn (thông báo, micro, danh sách, popup, chuyển cảnh, lưu dữ liệu…) và cách gọi.
Đã có thì dùng lại, không viết bản riêng. Làm ra thứ mini app khác cũng cần thì chuyển vào `src/core/` và
ghi thêm vào skill.

Xong việc: `npm run typecheck && npm test && npm run build`. Chữ trên giao diện và chú thích code viết tiếng Việt.
