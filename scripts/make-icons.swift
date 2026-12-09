// Generates every icon size from resources/icons/source.png (transparent or white background). Run from the project root: npm run icons
import AppKit
import SwiftUI

let space = CGColorSpace(name: CGColorSpace.sRGB)!
let rgba = CGImageAlphaInfo.premultipliedLast.rawValue

guard let source = NSImage(contentsOfFile: "resources/icons/source.png")?
  .cgImage(forProposedRect: nil, context: nil, hints: nil) else { fatalError("Cannot read the source image") }
let w = source.width, h = source.height

var pixels = [UInt8](repeating: 0, count: w * h * 4)
pixels.withUnsafeMutableBytes {
  CGContext(data: $0.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: space, bitmapInfo: rgba)!
    .draw(source, in: CGRect(x: 0, y: 0, width: w, height: h))
}
// A white background is removed by flooding from the image edge inward: white and black details inside the shape are kept.
// Brightness by the darkest channel: the background is near 255, the outline much lower.
let light = { (i: Int) in Int(min(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2])) }
if pixels[3] > 250 && light(0) > 235 {
  var background = [Bool](repeating: false, count: w * h)
  var stack: [Int] = []
  func visit(_ i: Int) { if !background[i] && light(i) > 232 { background[i] = true; stack.append(i) } }
  for x in 0..<w { visit(x); visit((h - 1) * w + x) }
  for y in 0..<h { visit(y * w); visit(y * w + w - 1) }
  while let i = stack.popLast() {
    if i % w > 0 { visit(i - 1) }
    if i % w < w - 1 { visit(i + 1) }
    if i >= w { visit(i - w) }
    if i < w * (h - 1) { visit(i + w) }
  }
  // The edge next to the background is stroke colour mixed with white: lower the alpha by brightness so no white halo remains.
  var alpha = [Double](repeating: 1, count: w * h)
  for y in 0..<h {
    for x in 0..<w {
      let i = y * w + x
      if background[i] { alpha[i] = 0; continue }
      var edge = false
      for ny in max(0, y - 2)...min(h - 1, y + 2) {
        for nx in max(0, x - 2)...min(w - 1, x + 2) where background[ny * w + nx] { edge = true }
      }
      if edge { alpha[i] = min(1, Double(255 - light(i)) / 150) }
    }
  }
  for i in 0..<w * h where alpha[i] < 1 {
    let a = alpha[i]
    // Remove the mixed-in white then store premultiplied by alpha.
    for c in 0..<3 { pixels[i * 4 + c] = UInt8(max(0, min(255 * a, Double(pixels[i * 4 + c]) - 255 * (1 - a))).rounded()) }
    pixels[i * 4 + 3] = UInt8((255 * a).rounded())
  }
}
let keyed = pixels.withUnsafeMutableBytes {
  CGContext(data: $0.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: space, bitmapInfo: rgba)!.makeImage()!
}

// Trim the transparent border so the icon has the same proportions at every size.
var minX = w, minY = h, maxX = 0, maxY = 0
for y in 0..<h {
  for x in 0..<w where pixels[(y * w + x) * 4 + 3] > 25 {
    minX = min(minX, x); maxX = max(maxX, x); minY = min(minY, y); maxY = max(maxY, y)
  }
}
let glyph = keyed.cropping(to: CGRect(x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1))!
print("shape:", glyph.width, "x", glyph.height)

/// canvas: side of the square image exported; fill: ratio of the shape's long side to the image side;
/// plate: a rounded green block underneath following the macOS icon grid (824 block inside 1024).
func export(_ path: String, canvas: Int, fill: CGFloat, plate: Bool = false) {
  let context = CGContext(data: nil, width: canvas, height: canvas, bitsPerComponent: 8, bytesPerRow: 0, space: space, bitmapInfo: rgba)!
  context.interpolationQuality = .high
  if plate {
    let side = CGFloat(canvas) * 824 / 1024
    let rect = CGRect(x: (CGFloat(canvas) - side) / 2, y: (CGFloat(canvas) - side) / 2, width: side, height: side)
    context.saveGState()
    context.addPath(RoundedRectangle(cornerRadius: side * 0.2237, style: .continuous).path(in: rect).cgPath)
    context.clip()
    // A green gradient, lighter on top: deeper than the continents' land so the Globe still stands out.
    let top = CGColor(srgbRed: 0x8c / 255, green: 0xd9 / 255, blue: 0x6f / 255, alpha: 1)
    let bottom = CGColor(srgbRed: 0x2f / 255, green: 0x8a / 255, blue: 0x4c / 255, alpha: 1)
    let gradient = CGGradient(colorsSpace: space, colors: [top, bottom] as CFArray, locations: [0, 1])!
    context.drawLinearGradient(gradient, start: CGPoint(x: rect.midX, y: rect.maxY), end: CGPoint(x: rect.midX, y: rect.minY), options: [])
    context.restoreGState()
  }
  let scale = CGFloat(canvas) * fill / CGFloat(max(glyph.width, glyph.height))
  let size = CGSize(width: CGFloat(glyph.width) * scale, height: CGFloat(glyph.height) * scale)
  context.draw(glyph, in: CGRect(x: (CGFloat(canvas) - size.width) / 2, y: (CGFloat(canvas) - size.height) / 2,
                                 width: size.width, height: size.height))
  let png = NSBitmapImageRep(cgImage: context.makeImage()!).representation(using: .png, properties: [:])!
  try! png.write(to: URL(fileURLWithPath: path))
  print(path)
}

// macOS does not allow transparent app icons: it adds a grey plate by itself, so we add a green background. Only the app icon has a background.
export("build/icon.png", canvas: 1024, fill: 0.6, plate: true) // icon app
export("src/core/renderer/assets/app-icon.png", canvas: 256, fill: 1) // in the UI and the screen-edge tab
export("resources/icons/tray.png", canvas: 36, fill: 1)    // menu bar, 18pt @2x
