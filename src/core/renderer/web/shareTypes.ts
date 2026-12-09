/** Hợp đồng giữa trang chia sẻ chung và giao diện riêng của từng mini app (`src/tools/<mã>/web/`). */
export interface ShareViewProps {
  /** Tên mục chia sẻ (như host đặt). */
  title: string
  /** Dữ liệu máy chủ trả về cho thiết bị này (do bộ xử lý của mini app tính). */
  view: unknown
  /** Đang chờ máy chủ làm việc vừa gửi. */
  busy: boolean
  /** Gửi một việc lên máy chủ; trả về true nếu làm được (không được thì trang chung đã hiện lý do). */
  /** Lý do việc vừa gửi không làm được (đang chờ…); rỗng nếu không có. Trang chung chỉ tự hiện cho giao diện có khung chung. */
  message: string
  act(action: unknown): Promise<boolean>
  /** Tải một file đi kèm mục chia sẻ (nhạc…); lỗi thì từ chối để chỗ gọi bỏ qua êm. */
  readFile(fileId: string): Promise<Uint8Array>
}
