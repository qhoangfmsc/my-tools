import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useCore } from '../store'

interface Props { children: ReactNode; /** Where the crash happened, for the log. */ label: string; /** Offers a way out when the screen cannot recover on its own. */ home?: boolean }

/**
 * Keeps a crash inside one screen (a bad reply from Claude, data in an unexpected shape) from blanking the whole app: the rest of
 * the frame stays usable and the user can retry or go back home.
 */
export class ScreenGuard extends Component<Props, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`Screen crashed (${this.props.label})`, error, info.componentStack)
  }

  override render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="m-auto grid max-w-[300px] justify-items-center gap-3 p-6 text-center text-[13px]">
        <p className="text-[15px] font-semibold">Màn hình này gặp lỗi</p>
        <p className="text-neutral-500">Dữ liệu của bạn vẫn còn nguyên. Thử mở lại, nếu vẫn lỗi thì về trang chủ.</p>
        <div className="flex gap-2">
          <button type="button" className="chip" onClick={() => this.setState({ failed: false })}>Thử lại</button>
          {this.props.home && <button type="button" className="chip" onClick={() => useCore.getState().go({ name: 'home' })}>Về trang chủ</button>}
        </div>
      </div>
    )
  }
}
