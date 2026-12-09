/** Chỗ mini app cắm vào máy chủ phòng để chia sẻ một phần của mình cho thiết bị khác trong mạng. */

/** Thiết bị đang gọi, như bộ xử lý chia sẻ nhìn thấy. */
export interface ShareDevice {
  /** Mã công khai (băm), dùng để hiển thị. */
  id: string
  name: string
  address: string
  /** Dấu hiệu nhận ra đúng máy này (xem `deviceKeys`); thời gian chờ phải tính trên cả nhóm. */
  keys: string[]
}

export interface ShareContext {
  shareId: string
  /** Khoá riêng của mục chia sẻ (ví dụ mã giấc mơ); bỏ trống nếu mini app chỉ chia sẻ một thứ. */
  key: string
  roomId: string
  device: ShareDevice
  now: number
}

/** Ném khi khách làm điều không được phép (đang chờ, hết việc…); `message` hiện nguyên văn cho khách. */
export class ShareDenied extends Error {}

/** Bộ xử lý của một loại chia sẻ (`kind`), do mini app đăng ký lúc khởi động. */
export interface LanShareHandler {
  kind: string
  /** Dữ liệu hiện cho khách (JSON), tính riêng cho thiết bị đang xem. */
  view(context: ShareContext): Promise<unknown>
  /** Việc khách muốn làm. Trả về dữ liệu xem mới; ném `ShareDenied` nếu không được. Dữ liệu `action` chưa được kiểm tra. */
  act(context: ShareContext, action: unknown): Promise<unknown>
  /** Một file đi kèm mục chia sẻ (nhạc…). Trả về null nếu mục này không có file đó: bộ xử lý phải tự kiểm tra, không đọc bừa theo mã. */
  file?(context: ShareContext, fileId: string): Promise<Uint8Array | null>
}

export interface StoredShare {
  id: string
  roomId: string
  kind: string
  /** Phân biệt nhiều mục cùng loại trong một phòng. */
  key: string
  title: string
  createdAt: number
}
