// Electron cannot call WidgetKit. This part is loaded straight into the app's main process (via addon.c),
// because macOS only accepts a "redraw" request from the app that contains the widget; calling from a separate tool is refused.
import WidgetKit

@_cdecl("garden_widget_reload")
public func reload() {
  WidgetCenter.shared.reloadAllTimelines()
}
