import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let dest = URL(fileURLWithPath: CommandLine.arguments[1])
let rgb = CGColorSpaceCreateDeviceRGB()
for side in [16, 32, 128, 256, 512] {
    for scale in [1, 2] {
        let n = side * scale
        let context = CGContext(data: nil, width: n, height: n, bitsPerComponent: 8, bytesPerRow: 0,
                                space: rgb, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
        let k = CGFloat(n) / 1024
        context.scaleBy(x: k, y: k)
        func color(_ h: Int) -> CGColor {
            CGColor(red: CGFloat(h >> 16) / 255, green: CGFloat((h >> 8) & 255) / 255,
                    blue: CGFloat(h & 255) / 255, alpha: 1)
        }
        func gradient(_ top: Int, _ bottom: Int, _ lo: CGFloat, _ hi: CGFloat) {
            let g = CGGradient(colorsSpace: rgb, colors: [color(bottom), color(top)] as CFArray, locations: [0,1])!
            context.drawLinearGradient(g, start: CGPoint(x: 0,y: lo), end: CGPoint(x: 0,y: hi),
                                       options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
        }
        func rounded(_ pad: CGFloat) -> CGPath {
            let r = 282 - pad
            return CGPath(roundedRect: CGRect(x: pad,y: pad,width: 1024-2*pad,height: 1024-2*pad),
                          cornerWidth: r, cornerHeight: r, transform: nil)
        }
        context.saveGState()
        context.setShadow(offset: CGSize(width: 0, height: -13*k), blur: 20*k)
        context.addPath(rounded(92))
        context.setFillColor(color(0x10151c))
        context.fillPath()
        context.restoreGState()
        context.addPath(rounded(92)); context.clip()
        gradient(0x708590,0x191d21,95,932)
        context.addPath(rounded(105));context.clip()
        gradient(0x354855,0x0a131c,100,920)
        context.setLineWidth(3)
        context.setStrokeColor(color(0x5a6870))
        context.addPath(rounded(137));context.strokePath()
        let logo = CGMutablePath()
        func piece(_ pts: [(Int, Int)]) {
            logo.addLines(between: pts.map { CGPoint(x: $0.0, y: $0.1) })
            logo.closeSubpath()
        }
        piece([(165,315),(397,725),(504,545),(384,315)])
        piece([(430,315),(621,668),(862,315),(665,315),(606,415),(548,315)])
        context.saveGState()
        context.translateBy(x: 0,y: -35)
        context.addPath(logo);context.setFillColor(color(0xb76323)); context.fillPath()
        context.restoreGState()
        context.addPath(logo);context.clip()
        gradient(0xffe981,0xffa633,320,717)
        let filename = "icon_\(side)x\(side)" + (scale == 2 ? "@2x" : "") + ".png"
        let url = dest.appendingPathComponent(filename)
        let out = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
        CGImageDestinationAddImage(out, context.makeImage()!, nil)
        precondition(CGImageDestinationFinalize(out))
    }
}
