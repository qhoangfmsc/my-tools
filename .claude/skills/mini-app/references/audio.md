# Micro, ghi âm, chép lời

Không gọi thẳng `getUserMedia` hay `askForMediaAccess`. Chọn theo việc cần làm:

| Việc | Dùng | Mẫu |
|---|---|---|
| Mở micro (xin quyền, chọn thiết bị, lỗi dễ hiểu) | `openMic`, `closeStream` — `core/renderer/audio/mic.ts` | mọi chỗ dưới |
| Nút ghi âm có giới hạn thời gian, lấy một đoạn | `useRecorder` — `core/renderer/audio/useRecorder.ts` | `tools/aptis/renderer/recorder.ts` |
| Nghe liên tục, nhận PCM 16 kHz theo khối | `createPcmContext`, `tapPcm` — `core/renderer/audio/pcm.ts` | `tools/voice-assistant/renderer/capture.ts` |
| Đổi bản ghi đã xong sang PCM | `decodePcm` — `core/renderer/audio/pcm.ts` | aptis |
| Chỉ cần độ to (nhân vật mấp máy, vạch âm lượng) | `rms` — `core/shared/audio.ts` | `tools/avatar/renderer/useMic.ts` |
| Chép lời trên máy (thỉnh thoảng) | `createTranscriber('en')` — `core/main/speech/transcriber.ts` | `tools/aptis/main/index.ts` |
| Chép lời liên tục | `WhisperServer` — `core/main/speech/whisper.ts` (lọc câu bịa: `transcript.ts`) | voice-assistant |
| Lưu thành file | `encodeWav`, `isWav` — `core/shared/wav.ts` | `tools/compose` |

```ts
const stream = await openMic({ deviceId, fallback: true, audio: { noiseSuppression: true } })
// …
closeStream(stream)   // luôn tắt khi xong hoặc rời màn, để đèn micro tắt
```
- Giọng nói chuyện: bật lọc ồn, chống vọng. Thu hát/nhạc cụ: tắt hết để giữ nguyên tiếng.
- Đang ghi thì phần main nên `tool.setActivity('recording')`.
- Lỗi đưa cho `reportError`; câu có "Privacy & Security → Microphone" tự có nút mở cài đặt.
- Âm thanh hệ thống (`getDisplayMedia`) mới chỉ voice-assistant dùng; app thứ hai cần thì chuyển vào core.
