# Giao diện dùng chung (`core/renderer/`)

## Khung màn hình
```tsx
<AppHeader tabs={[{ id, label, hint, icon }]} current={tab} onSelect={setTab} />  // app một màn: tabs={[]}
<div className="sheet scroll min-h-0">…</div>
```

Nút **Quay lại** có sẵn trên `AppHeader`: gọi `escape()` của mini app trước, rồi về tab hay màn trước (`core/renderer/navigation.ts`;
tab bấm trên thanh được tự nhớ). Mini app có màn con thì làm `escape()` cho đúng, đừng vẽ nút back riêng cho cả app.
Lớp CSS có sẵn (`styles/index.css`): `.sheet`, `.card`, `.panel`, `.btn` `.btn-soft`, `.chip` `.chip-on`,
`.field`, `.scroll`, `.ib` (nút icon), `.pill`, `.pop`. Màu: `brand`, `petal`, `blush`, `leaf`, `leaf-soft`, `ink`, `mist`.

## Danh sách (bài hát, cuộc trò chuyện, bản phân tích…) — `components/ui/List.tsx`
```tsx
<ListPanel title="Sáng tác" total={items.length} shown={shown.length}
  create={{ tip: { title: 'Bài mới' }, onClick: create, busy }}
  search={{ label: 'Tìm', placeholder: 'Tìm theo tên', value: query, onChange: setQuery }}
  filters={…} empty={{ icon: Music, text: 'Chưa có bài nào.' }}>
  {shown.map((x) => (
    <ListItem key={x.id} title={x.title} preview={x.preview} date={x.createdAt} active={x.id === current}
      onOpen={() => open(x.id)} pin={{ pinned: x.pinned, onToggle }} onRename={rename}
      remove={{ label: 'Xóa bài', onConfirm: () => remove(x.id) }} badges={…} />
  ))}
</ListPanel>
```
Mới tạo lên trước, mục ghim luôn ở đầu; tìm bằng `fold` để gõ không dấu vẫn ra. Mẫu: `tools/compose/renderer/components/SongList.tsx`.

## Mảnh nhỏ (`components/ui/`)
| Thành phần | Dùng khi | Ghi chú |
|---|---|---|
| `Delete.tsx` | mọi nút xoá | bấm hai lần mới xoá |
| `IconButton.tsx` | nút chỉ có icon | `tip={{ title, hint, keys }}`, `toggle`, `active` |
| `Tooltip.tsx` | gợi ý khi rê chuột | tự né mép màn hình (`fit.ts`) |
| `ShareRooms.tsx` | chọn phòng để chia sẻ một mục vào chat (xem `lan.md`) | thẻ mỗi phòng có ảnh thiệp, bấm "Chia sẻ vào chat" thì hiện "Đã gửi" tới khi đóng popup; mở lại là gửi lại được (dừng chia sẻ không làm ở mini app) |
| `Action.tsx` | nút cho việc chậm | `busy` thì xoay và khoá |
| `Switch.tsx` | công tắc gạt Bật/Tắt, Có/Không | lớp mặc định `.switch`; `className` để đổi kiểu (mẫu: Vườn cây) |
| `HeaderDropdowns.tsx` | mini app cần nút điều khiển trên mọi màn hình (trình phát) | khai `dropdown: { title, hint }` trong `info.ts`, `dropdown: { Content, Badge }` trong `ToolModule` (mẫu: `tools/music/`) |
| `core/main/tools/sounds.ts` | mini app cho người dùng nhập nhạc | `main/sounds.ts`, xem structure.md mục "Nhạc người dùng nhập"; Nghe nhạc tự hiện, app khoá thì ẩn |
| `Popup.tsx` | cửa sổ nhỏ giữa màn | `onClose` (bỏ trống thì không đóng được); `width` để rộng hơn; khung cha `relative`; Esc xử lý ở `escape()` |
| `UsagePanel.tsx` | hiện số CPU/GPU/RAM đang dùng (chỉ xem, không có nút đo) | xem `effects.md` |
| `ImageViewer.tsx` | xem ảnh lớn phủ cả cửa sổ: cuộn/chụm để zoom, kéo, bấm đúp, Esc đóng | `src`, `alt`, `onClose`; luật zoom thuần ở `zoom.ts`. Mẫu: `tools/assistant/renderer/components/SentPicture.tsx` |
| `AutoIcon.tsx` | icon bật/tắt chế độ tự động | |
| `ClaudeUsage.tsx` | xem gói Claude đã dùng bao nhiêu | `load` gọi `claudeUsage()` ở `core/main/ai/claude-usage.ts` qua IPC; không tốn token |

## Cài đặt (`components/settings.tsx`)
`Section`, `Field`, `ShortcutSection` + `ShortcutField`, `DiagnosticsSection`.

## Toàn màn hình
`element.requestFullscreen()` dùng được (quyền `fullscreen` đã mở ở `configurePermissions`). Esc: thêm
`if (document.fullscreenElement) return (void document.exitFullscreen(), true)` đầu `escape()` của module.
Mẫu: `tools/dream/renderer/Reader.tsx`.

## Khung bên hông (như khung chat của IDE) — `components/SidePanel.tsx`
Mini app khai `panel: { title, hint, key }` trong `info.ts` và `Panel` trong `ToolModule`: thanh trên cùng (`AppHeader`) có nút icon
của app, ⌘/Ctrl + `key` bật tắt ở mọi màn hình (kể cả khi đang gõ). Khung rộng `SIDE_PANEL_WIDTH` (500px), nằm bên phải mọi màn;
cửa sổ thường tự nới ra để trang không bị hẹp (`core.window.sidePanel`, có hiệu ứng; trang giữ nguyên bề rộng trong lúc đó nhờ `useCore().frozen`, khung trượt vào/ra), overlay quá hẹp thì khung che trang. Trạng thái mở nhớ
trong cài đặt chung (`sidePanel`), mở lại app vẫn còn. Mở khung lần đầu chạy phần nền của app (như mở app) mà không rời màn đang đứng
(`useCore().loadTool`); app đang khoá thì khung hiện nút mở khoá. Đang đứng trong chính app đó thì khung (và nút của nó) tự ẩn, rời app thì hiện lại. Lúc mở, khung được dựng sẵn (ẩn) trong khi cửa sổ nới ra rồi mới trượt vào (`panelArriving`). `.app-frame` dùng `overflow: clip` (không phải `hidden`) để focus vào khung đang ẩn không cuộn trang sang ngang. `Panel` tự vẽ thanh trên của nó, có nút đóng gọi
`useCore.getState().togglePanel(id)`; chia store với `Screen` để khung và màn app thấy cùng một dữ liệu. Mẫu: `tools/assistant/renderer/Panel.tsx`.

## Báo lỗi
`reportError(error)` từ `core/renderer/store` (hiện toast chung). Không tự làm toast riêng. Lỗi phải đi kèm cách sửa: xem `errors.md`.

`ListItem` có tuỳ chọn `thumb` để gắn ảnh nhỏ đứng đầu mục (ví dụ ảnh bìa giấc mơ).
