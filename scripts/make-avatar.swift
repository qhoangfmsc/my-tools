// Splits the Clove character from the source image (resources/clove.png) into layers for animation: a face base with eyes erased, mouth, brows and each loose part.
// Run from the project root: npm run avatar
import AppKit

let space = CGColorSpace(name: CGColorSpace.sRGB)!
let rgba = CGImageAlphaInfo.premultipliedLast.rawValue
let output = "src/tools/avatar/renderer/assets"

guard let source = NSImage(contentsOfFile: "resources/clove.png")?
  .cgImage(forProposedRect: nil, context: nil, hints: nil) else { fatalError("Cannot read the source image") }
let w = source.width, h = source.height
precondition(w == 1024 && h == 1024, "Face coordinates are computed for a 1024×1024 image")

var pixels = [UInt8](repeating: 0, count: w * h * 4)
pixels.withUnsafeMutableBytes {
  CGContext(data: $0.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: space, bitmapInfo: rgba)!
    .draw(source, in: CGRect(x: 0, y: 0, width: w, height: h))
}

func save(_ data: inout [UInt8], _ width: Int, _ height: Int, _ name: String) {
  let image = data.withUnsafeMutableBytes {
    CGContext(data: $0.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4, space: space, bitmapInfo: rgba)!.makeImage()!
  }
  let png = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])!
  try! png.write(to: URL(fileURLWithPath: "\(output)/\(name).png"))
}

let skin: [UInt8] = [pixels[(500 * w + 512) * 4], pixels[(500 * w + 512) * 4 + 1], pixels[(500 * w + 512) * 4 + 2]]
func differs(_ i: Int) -> Bool { (0..<3).reduce(0) { $0 + abs(Int(pixels[i * 4 + $1]) - Int(skin[$1])) } > 24 }

/// Takes the part lying inside the frame (a patch of non-skin colour that does not touch the frame edge, so hair and cheeks do not come along),
/// saves it as its own layer then paints skin over the old spot.
func cut(_ name: String, x: Int, y: Int, width: Int, height: Int) {
  var seen = [Bool](repeating: false, count: width * height)
  var part = [Bool](repeating: false, count: width * height)
  for start in 0..<width * height where !seen[start] {
    var stack = [start], blob: [Int] = [], touches = false
    seen[start] = true
    if !differs((y + start / width) * w + x + start % width) { continue }
    while let i = stack.popLast() {
      blob.append(i)
      let cx = i % width, cy = i / width
      if cx == 0 || cy == 0 || cx == width - 1 || cy == height - 1 { touches = true }
      for (nx, ny) in [(cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)] where nx >= 0 && ny >= 0 && nx < width && ny < height {
        let n = ny * width + nx
        if !seen[n] && differs((y + ny) * w + x + nx) { seen[n] = true; stack.append(n) }
      }
    }
    // The white speck in the eye sits inside the pupil so it is gathered in the dilation step below.
    if !touches && blob.count > 60 { for i in blob { part[i] = true } }
  }
  // Fill the inner hole (the eye's highlight) then dilate 2px to keep the soft edge whole.
  var outside = [Bool](repeating: false, count: width * height)
  var stack: [Int] = []
  func visit(_ i: Int) { if !outside[i] && !part[i] { outside[i] = true; stack.append(i) } }
  for cx in 0..<width { visit(cx); visit((height - 1) * width + cx) }
  for cy in 0..<height { visit(cy * width); visit(cy * width + width - 1) }
  while let i = stack.popLast() {
    if i % width > 0 { visit(i - 1) }
    if i % width < width - 1 { visit(i + 1) }
    if i >= width { visit(i - width) }
    if i < width * (height - 1) { visit(i + width) }
  }
  let solid = outside.map { !$0 }
  var layer = [UInt8](repeating: 0, count: width * height * 4)
  var found = 0
  for cy in 0..<height {
    for cx in 0..<width {
      var near = false
      for ny in max(0, cy - 2)...min(height - 1, cy + 2) {
        for nx in max(0, cx - 2)...min(width - 1, cx + 2) where solid[ny * width + nx] { near = true }
      }
      if !near { continue }
      found += 1
      let from = ((y + cy) * w + x + cx) * 4
      for c in 0..<4 { layer[(cy * width + cx) * 4 + c] = pixels[from + c] }
      for c in 0..<3 { pixels[from + c] = skin[c] }
    }
  }
  precondition(found > 200, "Part not found: \(name)")
  save(&layer, width, height, name)
  print(name, found)
}

cut("brow-l", x: 350, y: 434, width: 114, height: 53)
cut("brow-r", x: 556, y: 431, width: 114, height: 53)
cut("eye-l", x: 343, y: 483, width: 100, height: 80)
cut("eye-r", x: 573, y: 483, width: 109, height: 80)
cut("mouth", x: 464, y: 536, width: 99, height: 55)

// Remove the white background: flood from the image edge inward, soften the edge so no white halo remains.
let light = { (i: Int) in Int(min(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2])) }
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
  for c in 0..<3 { pixels[i * 4 + c] = UInt8(max(0, min(255 * a, Double(pixels[i * 4 + c]) - 255 * (1 - a))).rounded()) }
  pixels[i * 4 + 3] = UInt8((255 * a).rounded())
}
save(&pixels, w, h, "base")
