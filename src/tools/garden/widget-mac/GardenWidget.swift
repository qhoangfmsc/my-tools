// The macOS Garden widget. Display only: the Our Globe app precomputes everything into snapshot.json in the shared
// folder; pressing water, fertilise, harvest or sow leaves a command file for the app to carry out. Images are exported at packaging time (art.tsx).
import AppIntents
import SwiftUI
import WidgetKit

/// Matches `WidgetSnapshot` in shared/widget.ts.
struct Snapshot: Decodable {
  struct Entry: Decodable {
    let at: Double
    let sky: String
    let night: Bool
    let layers: [String]
    let state: String
    let waterAt: Double?
  }
  let running: Bool
  let fertilizer: Int
  let next: String?
  let entries: [Entry]
}

func sharedFolder() -> URL? {
  guard let group = Bundle.main.object(forInfoDictionaryKey: "GardenAppGroup") as? String else { return nil }
  return FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)?.appendingPathComponent("garden")
}

struct CareIntent: AppIntent {
  static let title: LocalizedStringResource = "Chăm cây"
  static let isDiscoverable = false

  @Parameter(title: "Việc") var kind: String

  init() {}
  init(_ kind: String) { self.kind = kind }

  func perform() async throws -> some IntentResult {
    guard let folder = sharedFolder()?.appendingPathComponent("commands") else { return .result() }
    let file = folder.appendingPathComponent("\(UUID().uuidString).json")
    try JSONSerialization.data(withJSONObject: ["type": kind]).write(to: file, options: .atomic)
    // The app deletes the file once done; wait a moment so the redraw right after has the new numbers.
    for _ in 0..<30 where FileManager.default.fileExists(atPath: file.path) {
      try await Task.sleep(for: .milliseconds(100))
    }
    try? FileManager.default.removeItem(at: file)
    return .result()
  }
}

struct GardenEntry: TimelineEntry {
  let date: Date
  let scene: Snapshot.Entry?
  let running: Bool
  let fertilizer: Int
  var next: String? = nil
}

struct Provider: TimelineProvider {
  private func entries() -> [GardenEntry] {
    guard let url = sharedFolder()?.appendingPathComponent("snapshot.json"),
          let data = try? Data(contentsOf: url),
          let snapshot = try? JSONDecoder().decode(Snapshot.self, from: data),
          !snapshot.entries.isEmpty
    else { return [GardenEntry(date: .now, scene: nil, running: false, fertilizer: 0)] }
    let all = snapshot.entries.map {
      GardenEntry(date: Date(timeIntervalSince1970: $0.at / 1000), scene: $0, running: snapshot.running, fertilizer: snapshot.fertilizer, next: snapshot.next)
    }
    // Keep the latest moment already passed as the current picture.
    let past = all.lastIndex { $0.date <= .now } ?? 0
    return Array(all[past...])
  }

  func placeholder(in context: Context) -> GardenEntry { GardenEntry(date: .now, scene: nil, running: false, fertilizer: 0) }
  func getSnapshot(in context: Context, completion: @escaping (GardenEntry) -> Void) { completion(entries()[0]) }
  func getTimeline(in context: Context, completion: @escaping (Timeline<GardenEntry>) -> Void) {
    completion(Timeline(entries: entries(), policy: .after(.now.addingTimeInterval(30 * 60))))
  }
}

func art(_ name: String) -> Image? {
  guard let url = Bundle.main.url(forResource: name, withExtension: "png"), let image = NSImage(contentsOf: url) else { return nil }
  return Image(nsImage: image)
}

struct Chip<Content: View>: View {
  @ViewBuilder let content: Content
  var body: some View {
    content
      .font(.system(size: 12, weight: .bold, design: .rounded))
      .foregroundStyle(Color(red: 0.27, green: 0.19, blue: 0.16))
      .lineLimit(1)
      .frame(maxWidth: .infinity, minHeight: 28)
      .background(.white.opacity(0.92), in: Capsule())
  }
}

struct GardenView: View {
  let entry: GardenEntry

  var body: some View {
    VStack(spacing: 4) {
      ZStack {
        if let scene = entry.scene {
          ForEach(scene.layers, id: \.self) { layer in
            art(layer)?.resizable().aspectRatio(200 / 230, contentMode: .fit)
          }
        } else {
          Text("🌱").font(.system(size: 44))
        }
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      controls
    }
    .containerBackground(for: .widget) {
      if let scene = entry.scene {
        art("sky-\(scene.sky)")?.resizable().aspectRatio(contentMode: .fill)
      } else {
        Color(red: 0.85, green: 0.93, blue: 0.99)
      }
    }
  }

  /// Tapping anywhere that is not a button makes macOS open Our Globe by itself.
  @ViewBuilder private var controls: some View {
    if let scene = entry.scene, entry.running, scene.state == "growing" {
      HStack(spacing: 6) {
        let waiting = scene.waterAt.map { Date(timeIntervalSince1970: $0 / 1000) }.flatMap { $0 > entry.date ? $0 : nil }
        Button(intent: CareIntent("water")) {
          Chip {
            if let until = waiting {
              HStack(spacing: 2) {
                Text("💧")
                Text(timerInterval: entry.date...until, countsDown: true).monospacedDigit().multilineTextAlignment(.center)
              }
            } else {
              Text("💧 Tưới")
            }
          }
        }
        .disabled(waiting != nil)
        Button(intent: CareIntent("fertilize")) { Chip { Text("🌾 \(entry.fertilizer)") } }
          .disabled(entry.fertilizer == 0)
      }
      .buttonStyle(.plain)
    } else if entry.running, entry.scene?.state == "ripe" {
      action("harvest", "🧺 Thu hoạch")
    } else if entry.running, entry.scene?.state == "empty" {
      action("sow", entry.next.map { "🌱 Gieo \($0)" } ?? "🌱 Gieo hạt")
    } else {
      Chip { Text("Mở Our Globe") }
    }
  }

  private func action(_ kind: String, _ label: String) -> some View {
    Button(intent: CareIntent(kind)) { Chip { Text(label).minimumScaleFactor(0.75).padding(.horizontal, 8) } }
      .buttonStyle(.plain)
  }
}

struct GardenWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "garden", provider: Provider()) { GardenView(entry: $0) }
      .configurationDisplayName("Vườn cây")
      .description("Tưới, bón, thu hoạch và gieo cây ngay trên desktop.")
      .supportedFamilies([.systemSmall])
  }
}

@main
struct GardenWidgets: WidgetBundle {
  var body: some Widget { GardenWidget() }
}
