import { useCallback, useEffect, useState } from 'react'
import { errorText } from '../../../core/renderer/store'
import type { Song } from '../shared/types'
import { api } from './api'
import { TonePlayer } from './tone'

/** Nạp file nhạc của bài và điều khiển phát. Tone nhận vào là số nửa cung muốn nghe ngay lúc này. */
export function usePlayer(song: Song, semitones: number) {
  const [player, setPlayer] = useState<TonePlayer | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  /** Tăng mỗi lần bấm phát, dừng hoặc tua: để các hiệu ứng đi kèm nhạc (giọng thu, lặp câu) tính lại. */
  const [epoch, setEpoch] = useState(0)
  const file = song.mediaKind === 'file' ? song.mediaRef : ''

  useEffect(() => {
    if (!file) return
    let alive = true
    let loaded: TonePlayer | null = null
    setLoading(true)
    setError('')
    api.songs.readMedia(song.id)
      .then((bytes) => TonePlayer.load(bytes, () => setPlaying(false)))
      .then((p) => {
        if (!alive) return p.dispose()
        loaded = p
        setPlayer(p)
      })
      .catch((e) => alive && setError(errorText(e)))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
      loaded?.dispose()
      setPlayer(null)
      setPlaying(false)
      setTime(0)
    }
  }, [song.id, file])

  useEffect(() => {
    if (player) player.semitones = semitones
  }, [player, semitones])

  useEffect(() => {
    if (!player || !playing) return
    const timer = setInterval(() => setTime(player.time), 200)
    return () => clearInterval(timer)
  }, [player, playing])

  const play = useCallback(async () => {
    if (!player) return
    await player.play()
    setPlaying(true)
    setEpoch((n) => n + 1)
  }, [player])
  const pause = useCallback(() => {
    player?.pause()
    setPlaying(false)
    setEpoch((n) => n + 1)
  }, [player])
  const seek = useCallback((seconds: number) => {
    player?.seek(seconds)
    setTime(seconds)
    setEpoch((n) => n + 1)
  }, [player])
  /** Vị trí chính xác lúc này (state `time` chỉ cập nhật 5 lần mỗi giây). */
  const now = useCallback(() => player?.time ?? 0, [player])

  return { ready: !!player, loading, error, playing, time, epoch, duration: player?.duration ?? 0, play, pause, seek, now }
}

export type Audio = ReturnType<typeof usePlayer>
