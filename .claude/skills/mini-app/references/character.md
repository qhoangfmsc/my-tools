# Nhân vật Nhật ký giấc mơ: dáng, vẻ mặt, hình động và cách giữ nhẹ máy

Mỗi nhân vật là khoảng 175 phần tử SVG (`dream/renderer/Character.tsx`). Màn "Dáng & mặt" dựng 14–36 nhân vật cùng lúc, màn đọc truyện dựng cả trang,
nên mọi thứ thêm vào nhân vật đều bị nhân lên nhiều lần.

## Đã đo (Chrome mở thật, 14 thẻ ở tab "Dáng động", 24 hình/giây)
- Cả màn: khoảng 10% CPU + 6–10% GPU, khoảng 330 MB. Để mọi thứ đứng yên: 0% CPU, 0% GPU, RAM giảm khoảng 40%.
- **Chi phí tỉ lệ với số hình/giây**: 10 hình/giây ≈ một nửa 24 hình/giây. Đây là đòn bẩy lớn nhất.
- **Đã thử và không có lợi**: tách mỗi bộ phận thành lớp GPU (`will-change`): 11 → 109 lớp nhưng CPU không giảm, GPU RAM tăng khoảng 28 MB ở tab tĩnh.
  Chỉ dựng thẻ gần màn hình: giảm 16% số phần tử ở tab tĩnh, CPU/RAM không đổi đáng kể. Đừng làm lại hai việc này nếu chưa có số đo mới.
- Đã sửa ở `core/renderer/motion/css.ts`: bộ điều nhịp từng đọc lại `currentTime` mỗi nhịp, khiến trình duyệt tính lại style khoảng 41 lần và layout khoảng 16 lần
  mỗi nhịp (987 và 376 lần/giây); giờ là 24 và 24. Đừng đọc `currentTime`, `playState` của hoạt ảnh trong vòng lặp nhịp.

## Luật
1. **Hình động chỉ đổi `translate`, `rotate`, `scale`, `opacity`.** Không đổi `d`, `fill`, `stroke`, `filter`, kích thước.
2. **Mỗi bộ phận chuyển động là một nhóm `<g>` có class `dm-…`**, không gắn hoạt ảnh lên từng nét nhỏ, không dùng SMIL hay JS đổi thuộc tính từng nhịp.
3. **Không dùng `filter`, `mask`, blur, bóng đổ trong nhân vật** (`tests/dream.test.ts` kiểm).
4. **Giữ số phần tử mỗi nhân vật gần mức cũ** (dưới khoảng 200). Dùng chung phần giống nhau giữa các dáng.
5. Hoạt ảnh một lần (hiện ra, đập vào) để nguyên.

## Làm xong phải đo, đừng đoán
Theo skill `performance`: đo bên ngoài app bằng `scripts/perf-measure.mjs` trên Chrome thật (giao diện chỉ hiện số đang dùng, không có nút đo), so trước và sau trên cùng cấu hình,
lặp lại để biết độ nhiễu (khoảng ±3 điểm CPU). Báo số cho người dùng bằng lời dễ hiểu kèm so sánh. Thêm dáng, vẻ mặt hay hình động xong mà số tăng rõ thì tối ưu trước khi báo xong.

## Tương tác (hai nhân vật)
Kiểu tương tác mới: thêm vào `PAIR_ACTS` (`shared/types.ts`), khai báo tay chân và điểm chạm ở `renderer/pairs.ts` (`PAIRS`),
đồ cầm và hiệu ứng ở `PairProps.tsx`, hình động ở `dream.css`, tên và mặt xem trước ở `Poses.tsx`, câu dặn trong `SYSTEM` (`shared/story.ts`).
Người vẽ chỉ cần cho cả hai cùng `act`; `pairUp` lo khoảng cách, hướng mặt, độ cao bàn tay và thứ tự vẽ.
`buried` (đánh nhau, `Brawl.tsx`): đám khói che hết nên không vẽ phần dưới cổ, hai đầu nằm cùng một độ cao.
Đã đo với 8 cặp đánh nhau: cho sao/chớp nổ hiện rồi mờ (`opacity`) tốn khoảng 220 MB bộ nhớ GPU và 17% GPU; chỉ phóng to thu nhỏ (`scale`) còn 122 MB và 12%.
Vật nhỏ lặp lại nhiều thì ưu tiên `scale` hơn `opacity`.
