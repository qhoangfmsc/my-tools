// Electron không gọi được WidgetKit. Phần này được nạp thẳng vào tiến trình chính của app (qua addon.c),
// vì macOS chỉ nhận lời "vẽ lại" từ đúng app chứa widget; gọi từ một công cụ riêng sẽ bị từ chối.
import WidgetKit

@_cdecl("garden_widget_reload")
public func reload() {
  WidgetCenter.shared.reloadAllTimelines()
}
