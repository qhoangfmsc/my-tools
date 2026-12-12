# Chuyển cảnh, hiệu ứng, tài nguyên

## Có sẵn, app mới không phải làm gì
- **Chuyển cảnh** khi mở app (`components/Flight.tsx`): tự chạy, dùng `info.name`, icon và bối cảnh người dùng chọn
  (`flights.tsx`). Thêm mùa lễ mới: thêm một mục trong `flights.tsx` và `effects.tsx`.
- `.sheet` tự trượt nhẹ lên khi hiện; `.pop` cho cửa sổ nảy ra.

## Làm hiệu ứng riêng
Máy tốn theo **số khung hình mỗi giây**, không theo số vật đang động. Màn Mac chạy tới 120 khung/giây, nên cả app
đi chung một nhịp ở `core/renderer/motion/`:

| File | Dùng để |
|---|---|
| `clock.ts` | nhịp chung `onFrame(tick)`: đang bấm 24 khung/giây, chỉ ngắm 15, sang app khác 8, ẩn cửa sổ thì dừng |
| `clock.ts` | `setFrameRate(fps)` khi mini app cho người dùng chọn độ mượt (rời màn thì `null`) |
| `css.ts` | tự cầm lái mọi `animation: … infinite` (đã bật sẵn, cứ viết CSS như thường) |
| `canvas.ts` | `animate(canvas, painters, view?, slow?)` và đồ vẽ: `sprite`, `stamp`, `glowSprite`, `dotSprite`, `starSprite`, `cycle`, `track`, `rand` |
| `MotionCanvas.tsx` | `<MotionCanvas painters={…} />` cho React |

Chọn cách vẽ:
1. **Nhiều hạt** (mưa, tuyết, sao, đốm sáng, lửa, mây): một `<MotionCanvas>`, mỗi nét là hàm của thời gian.
   Hình phức tạp vẽ một lần bằng `sprite()` rồi `stamp()`. Cảnh trôi chậm thì thêm `slow`.
   Mẫu: `tools/garden/renderer/art/Backdrop.tsx`, `potEffects.ts`; `Falling`, `Stars` trong `components/effects.tsx`.
2. **Một vài vật** lắc, trôi, nhún: CSS trên **phần tử HTML**, chỉ đổi `transform`/`translate`/`scale`/`rotate`/`opacity`.
3. **Nét bên trong SVG** (đuôi vẫy, ngực thở): được, nhưng đắt vì phải vẽ lại cả hình nên app chỉ đẩy 10 lần/giây.
4. **Phản hồi một lần khi bấm** (nảy, "vươn vai", lấp lánh): `element.animate()` hoặc một canvas rồi gỡ đi.
   Đừng đổi `key` để chạy lại hoạt hoạ: React dựng lại cả cây con, hiệu ứng khác bị giật.

Bị popup che thì đặt `data-still` lên vùng phía sau: canvas và hoạt hoạ lặp trong đó đứng yên.
Vật chuyển động trên nền nhiều chi tiết nên có `will-change: transform` (chỉ vài cái, mỗi lớp tốn bộ nhớ).

Không tự gọi `requestAnimationFrame`/`setInterval` để vẽ (test quy ước chặn rAF), không animate `left`, `top`,
`width`, và không cho thứ có `blur()` chuyển động. Luôn có `@media (prefers-reduced-motion: reduce)`.

Cửa sổ chính đặt `backgroundThrottling: false` (để ghi âm khi ẩn): **timer riêng của bạn vẫn chạy khi cửa sổ ẩn**,
còn mọi thứ đi qua nhịp chung thì tự dừng. Cửa sổ phụ (tab mép) không có nhịp chung: dùng `steps()`.

## Đo trước, đoán sau
Tối ưu hiệu năng theo skill `performance` (`.claude/skills/performance/SKILL.md`): hiểu cơ chế, đo gốc, đề xuất, làm, đo lại, chỉ giữ khi giảm.
Đo bằng Chrome thật và `scripts/perf-measure.mjs`, bên ngoài app. `<UsagePanel />` hiện CPU, GPU cả máy, RAM với bốn mức màu (ngưỡng ở `core/shared/usage.ts`, phần đo ở `core/main/usage.ts`, gọi qua `core.system.usage()`):
chỉ để người dùng xem số, **không kèm nút đo thử, nút đổi chế độ hay bảng so sánh**.
Đo thì để cửa sổ **nhìn thấy được**: bị che hoặc màn hình tắt thì macOS không vẽ, CPU ra gần 0.
