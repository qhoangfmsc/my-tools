import type { Song, SongPatch, Take } from './types'

/** Cụm từ cùng vần với chữ được tô đen: cùng số tiếng, mỗi tiếng cùng vần với tiếng cùng vị trí. Tra từ điển có sẵn trong máy. */
export interface Suggestion {
  /** Vần của từng tiếng trong chữ gốc, ví dụ ["ây", "ù"] cho "mây mù". */
  van: string[]
  /** Ví dụ ["cây dù", "tây lù"…]; đã được kiểm lại từng tiếng. */
  words: string[]
}

export interface ComposeApi {
  songs: {
    list(): Promise<Song[]>
    create(): Promise<Song>
    update(id: string, patch: SongPatch): Promise<Song>
    delete(id: string): Promise<void>
    /** Nhận link YouTube các kiểu (watch, youtu.be, shorts…); sai link thì báo lỗi. */
    setYoutube(id: string, url: string): Promise<Song>
    /** Mở hộp chọn file âm thanh, chép vào thư mục dữ liệu. `null` nếu bấm Hủy. */
    pickFile(id: string): Promise<Song | null>
    clearMedia(id: string): Promise<Song>
    /** Nội dung file nhạc để giải mã trong giao diện. */
    readMedia(id: string): Promise<Uint8Array>
  }
  takes: {
    list(): Promise<Take[]>
    add(songId: string, label: string, seconds: number, wav: Uint8Array): Promise<Take>
    rename(id: string, label: string): Promise<Take>
    /** Chọn (hoặc bỏ chọn) bản hay nhất của câu; chọn bản này thì các bản khác của câu hết là hay nhất. */
    setBest(id: string, best: boolean): Promise<Take[]>
    delete(id: string): Promise<void>
    read(id: string): Promise<Uint8Array>
  }
  rhymes: {
    /** Cụm cùng vần với chữ được tô đen (tối đa vài âm tiết), tra từ điển có sẵn; không gửi gì ra ngoài. */
    find(selection: string): Promise<Suggestion>
  }
  mic: {
    /** Xin quyền micro của macOS. */
    allow(): Promise<boolean>
    /** Báo cho khung app biết đang ghi (Home hiện nhãn, không tự cập nhật giữa chừng). */
    recording(on: boolean): Promise<void>
  }
}
