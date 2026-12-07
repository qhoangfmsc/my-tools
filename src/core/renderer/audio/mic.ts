/** Mở micro: xin quyền, chọn thiết bị, đổi lỗi thành câu dễ hiểu. Mini app không tự gọi getUserMedia. */

/** Câu lỗi có "Privacy & Security → Microphone" thì ErrorToast tự thêm nút mở thẳng mục quyền đó. */
export const MIC_DENIED = 'Micro bị từ chối quyền. Mở System Settings → Privacy & Security → Microphone.'

export interface MicOptions {
  /** Bỏ trống là micro mặc định của máy. */
  deviceId?: string
  /** Micro đã chọn không mở được thì dùng micro mặc định thay vì báo lỗi. */
  fallback?: boolean
  /** Xử lý tiếng: nói chuyện thì bật lọc ồn, thu hát thì tắt hết. */
  audio?: MediaTrackConstraints
}

export async function openMic({ deviceId, fallback, audio = {} }: MicOptions = {}): Promise<MediaStream> {
  // Cửa sổ phụ (ví dụ khung nhân vật) không có `core`: để getUserMedia tự hỏi quyền.
  if ((await window.core?.permissions.askMicrophone()) === false) throw new Error(MIC_DENIED)
  const open = (constraints: MediaTrackConstraints) => navigator.mediaDevices.getUserMedia({ audio: constraints })
  try {
    const chosen = open(deviceId ? { ...audio, deviceId: { exact: deviceId } } : audio)
    return await (deviceId && fallback ? chosen.catch(() => open(audio)) : chosen)
  } catch (error) {
    const { name } = error as DOMException
    if (name === 'NotAllowedError') throw new Error(MIC_DENIED)
    if (name === 'NotFoundError' || name === 'OverconstrainedError') throw new Error('Không tìm thấy micro. Cắm micro hoặc chọn lại trong Cài đặt.')
    throw error
  }
}

/** Tắt hẳn mọi đường tiếng, để đèn báo micro của máy tắt theo. */
export const closeStream = (stream: MediaStream) => stream.getTracks().forEach((track) => ((track.onended = null), track.stop()))
