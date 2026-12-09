/** Opens the microphone: asks permission, picks the device, turns errors into readable messages. Mini apps never call getUserMedia themselves. */

/** If an error message contains "Privacy & Security → Microphone", ErrorToast adds a button that opens that permission pane directly. */
const MIC_DENIED = 'Micro bị từ chối quyền. Mở System Settings → Privacy & Security → Microphone.'

export interface MicOptions {
  /** Empty means the machine's default microphone. */
  deviceId?: string
  /** If the chosen microphone cannot be opened, use the default one instead of reporting an error. */
  fallback?: boolean
  /** Audio processing: for conversation turn noise filtering on, for recording singing turn everything off. */
  audio?: MediaTrackConstraints
}

export async function openMic({ deviceId, fallback, audio = {} }: MicOptions = {}): Promise<MediaStream> {
  // Auxiliary windows (e.g. the character frame) have no `core`: let getUserMedia ask for permission itself.
  if ((await window.core?.permissions.askMicrophone()) === false) throw new Error(MIC_DENIED)
  const open = (constraints: MediaTrackConstraints) => navigator.mediaDevices.getUserMedia({ audio: constraints })
  try {
    const chosen = open(deviceId ? { ...audio, deviceId: { exact: deviceId } } : audio)
    return await (deviceId && fallback ? chosen.catch(() => open(audio)) : chosen)
  } catch (error) {
    const { name } = error as DOMException
    if (name === 'NotAllowedError') throw new Error(MIC_DENIED, { cause: error })
    if (name === 'NotFoundError' || name === 'OverconstrainedError') throw new Error('Không tìm thấy micro. Cắm micro hoặc chọn lại trong Cài đặt.', { cause: error })
    throw error
  }
}

/** Shuts down every audio path so the machine's microphone indicator turns off too. */
export const closeStream = (stream: MediaStream) => stream.getTracks().forEach((track) => ((track.onended = null), track.stop()))
