import Foundation

let source = URL(fileURLWithPath: CommandLine.arguments[1])
let target = URL(fileURLWithPath: CommandLine.arguments[2])
let manager = FileManager.default
if manager.fileExists(atPath: target.path) {
    _ = try manager.replaceItemAt(target, withItemAt: source, options: [.usingNewMetadataOnly])
} else {
    try manager.moveItem(at: source, to: target)
}
