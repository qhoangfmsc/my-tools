---
name: performance
description: Cách làm việc tối ưu hiệu năng trong Our World (CPU, GPU, RAM, thời gian dựng, tốc độ mở). Dùng khi người dùng nói app nặng, chậm, tốn máy, giật, hoặc khi thêm thứ có thể làm nặng (hình động, nhiều thẻ, danh sách dài, vẽ canvas/SVG). Quy trình bắt buộc: hiểu cơ chế, đo gốc, đề xuất, làm, đo lại, chỉ giữ khi giảm.
---

# Tối ưu hiệu năng

Mục tiêu duy nhất: **máy tốn ít hơn mà người dùng thấy y như cũ.** Tối ưu mà số không giảm, hoặc một chỉ số nào tăng, thì không giữ.

## Luật cứng
1. **Giao diện chỉ được hiện số CPU/GPU/RAM đang dùng (`UsagePanel`), không có nút nào để đo.** Không nút "Đo thử", không công tắc đổi chế độ để so sánh, không bảng kết quả so nhiều cách, không chữ như "4 cách", "lớp GPU" cho người dùng đọc. Đo, thử các cấu hình và so sánh do dev hoặc AI tự làm bên ngoài app, người dùng chỉ nhận kết quả bằng lời dễ hiểu. Ngay cả khi bọc sau cờ hay chế độ ẩn cũng không. (`tests/conventions.test.ts` chặn chữ "Đo thử" và các nút tự chạy đo trong mini app.)
2. **Hiểu cơ chế trước khi sửa.** Không đoán, không "chắc là do…". Phải biết vì sao hiện tại tốn (trình duyệt làm gì mỗi nhịp, ai gây ra), dựa trên đọc code, tài liệu (Chromium, Electron, web.dev, MDN; tìm web khi cần) và số đo.
3. **Đo gốc trước khi đổi.** Không có số trước thì không có quyền nói đã tối ưu.
4. **Chỉ giữ thay đổi làm giảm.** CPU, GPU, RAM, thời gian dựng, thời gian mở: không cái nào được tăng. Một cái tăng thì hoàn tác hoặc đổi hướng, và nói thẳng với người dùng.
5. **Hình và hành vi giữ nguyên** (số hình/giây, độ nét, cách chuyển động) trừ khi người dùng đồng ý đổi. Giảm fps hay bỏ hiệu ứng là đánh đổi, phải hỏi, không tự làm.
6. **Không hứa trước khi đo.** Câu như "cách này hiệu quả nhất" chỉ được nói sau khi có số.

## Quy trình
1. **Xem hiện trạng**: đọc code đường dẫn đang chạy (nhịp chung `core/renderer/motion/`, cách dựng, số phần tử). Đếm: bao nhiêu phần tử, hoạt ảnh, lần vẽ lại mỗi giây.
2. **Tra cứu và giải thích cơ chế**: vì sao tốn. Viết ra bằng lời thường cho người dùng (xem "Báo cáo").
3. **Đo gốc**: dựng cảnh đo lặp lại được (cùng màn, cùng dữ liệu, cùng kích thước cửa sổ), đo ít nhất 3 lần để biết độ nhiễu. Cách đo ở dưới.
4. **Đề xuất**: 1–3 hướng, mỗi hướng nói: đổi gì, vì sao nên giảm, rủi ro về hình, công sức. Chọn một hướng và nêu lý do. Việc lớn hay đổi hình thì chờ người dùng đồng ý.
5. **Làm** đúng hướng đã chọn.
6. **Đo lại cùng điều kiện** và so với số gốc, kể cả RAM và thời gian dựng, không chỉ CPU.
7. **Quyết định**: giảm vượt độ nhiễu và không chỉ số nào tăng thì giữ; ngược lại hoàn tác (`git checkout` đúng file) rồi nói kết quả thật, kể cả khi không cải thiện.
8. **Ghi lại điều học được** ở `references` của skill liên quan (ví dụ `mini-app/references/character.md`): số đã đo, cái đã thử và không có lợi, để lần sau không làm lại.

## Cách đo (bên ngoài app)
- Mở **Chrome thật, nhìn thấy được** (báo người dùng trước, họ muốn xem), bỏ ẩn. Cửa sổ bị che hay màn hình tắt thì trình duyệt không vẽ, CPU ra gần 0 là số giả.
- Script mẫu: `node scripts/perf-measure.mjs <url> [bước...]`. Nó mở Chrome, chạy từng bước (một đoạn JS bấm nút hay đổi màn hình), chờ ổn định rồi ghi CPU từng tiến trình (renderer, GPU), RAM (`footprint`), số node DOM, số lần tính lại style/layout mỗi giây. Chạy lặp để biết độ nhiễu (thường ±3 điểm CPU).
- Cần một trang thử riêng thì tạo file tạm trong `src/core/renderer/` (ví dụ `lab.html` + `lab.tsx` dựng đúng component thật, giả `window.core`), **xóa ngay sau khi đo**, không commit.
- Bản đang dev (`npm run dev`) nặng hơn bản cài (React chế độ dev, không nén, HMR): so sánh trước và sau chỉ có nghĩa khi cùng chế độ; con số cuối cùng cho người dùng nên ghi rõ đo ở chế độ nào. Muốn số của bản thật thì đo bản User đã build.
- Trong Electron: `app.getAppMetrics()` cho CPU theo tiến trình, `footprint <pid>` cho RAM như Activity Monitor.
- Chỉ dừng tiến trình do mình mở (theo pid), không đụng app đang chạy của người dùng.

## Báo cáo cho người dùng
Ngắn, bằng lời thường, không thuật ngữ nội bộ. Dạng:
- **Vì sao nặng**: một hai câu.
- **Đã làm gì**: một câu.
- **Kết quả**: bảng nhỏ `trước → sau` cho CPU, GPU, RAM (và thời gian nếu liên quan), đơn vị rõ (%, MB), ghi độ nhiễu và đo ở bản nào.
- **Kết luận thẳng**: giảm bao nhiêu, hay không giảm và đã hoàn tác.
Đừng đặt tên các cấu hình thử bằng cụm người dùng không hiểu.

## Bài học đã có
- Hoạt ảnh vòng lặp trong SVG: chi phí tỉ lệ với số hình/giây; chi tiết trong `mini-app/references/character.md`.
- Trong vòng lặp nhịp chung đừng đọc lại `currentTime` hay `playState` của hoạt ảnh: mỗi lần đọc buộc trình duyệt tính lại style (đã sửa ở `core/renderer/motion/css.ts`).
- Xoay liên tục một phần tử nhỏ bằng CSS (đĩa nhạc 48px) vẫn tốn thêm ~4% một nhân (renderer + GPU: 3,7% → 7,8%, bản build thử); `steps()` không giảm. Đã bỏ, để đĩa đứng yên.
