import AppKit
let a = CommandLine.arguments   // shot, headline, sub, out
let shot = NSImage(contentsOfFile: a[1])!
let W = 2880, H = 1800
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: W, pixelsHigh: H, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
let ctx = NSGraphicsContext(bitmapImageRep: rep)!
NSGraphicsContext.current = ctx
let full = NSRect(x: 0, y: 0, width: W, height: H)
NSGradient(colors: [NSColor(red: 0.62, green: 0.0, blue: 0.0, alpha: 1), NSColor(red: 0.20, green: 0.0, blue: 0.02, alpha: 1), NSColor(red: 0.05, green: 0.02, blue: 0.03, alpha: 1)], atLocations: [0, 0.55, 1], colorSpace: .deviceRGB)!.draw(in: full, angle: -65)
func draw(_ s: String, size: CGFloat, weight: NSFont.Weight, color: NSColor, y: CGFloat) {
    let p = NSMutableParagraphStyle(); p.alignment = .center
    let at: [NSAttributedString.Key: Any] = [.font: NSFont.systemFont(ofSize: size, weight: weight), .foregroundColor: color, .paragraphStyle: p]
    (s as NSString).draw(in: NSRect(x: 100, y: y, width: CGFloat(W) - 200, height: size * 1.4), withAttributes: at)
}
draw(a[2], size: 132, weight: .heavy, color: .white, y: 1560)
draw(a[3], size: 54, weight: .medium, color: NSColor.white.withAlphaComponent(0.78), y: 1460)
let w: CGFloat = CGFloat(Double(ProcessInfo.processInfo.environment["PROMO_W"] ?? "2100")!), h = w * shot.size.height / shot.size.width
let r = NSRect(x: (CGFloat(W) - w) / 2, y: 70, width: w, height: h)
ctx.cgContext.setShadow(offset: CGSize(width: 0, height: -30), blur: 90, color: NSColor.black.withAlphaComponent(0.55).cgColor)
ctx.imageInterpolation = .high
shot.draw(in: r)
NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[4]))
