import AppKit
import WebKit

// The game runs entirely from the app's Resources folder.
final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate {
    private var window: NSWindow!
    private var game: WKWebView!

    func applicationDidFinishLaunching(_ notification: Notification) {
        let appName = Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String ?? "Ridge Command"
        let available = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1440, height: 900)
        let frame = NSRect(x: 0, y: 0, width: min(1440, available.width * 0.95),
                           height: min(900, available.height - 54))
        window = NSWindow(contentRect: frame, styleMask: [.titled, .closable, .resizable, .miniaturizable],
                          backing: .buffered, defer: false)
        window.title = appName
        window.appearance = NSAppearance(named: .darkAqua)
        window.contentMinSize = NSSize(width: 940, height: 600)
        window.backgroundColor = NSColor(calibratedRed: 0.07, green: 0.09, blue: 0.11, alpha: 1)
        window.collectionBehavior = [.fullScreenPrimary]
        window.center()

        let menu = NSMenu()
        let appMenu = NSMenu(title: appName)
        menu.addItem(withTitle: appName, action: nil, keyEquivalent: "").submenu = appMenu
        appMenu.addItem(withTitle: "About \(appName)", action: #selector(NSApp.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Hide \(appName)", action: #selector(NSApp.hide(_:)), keyEquivalent: "h")
        appMenu.addItem(withTitle: "Quit \(appName)", action: #selector(NSApp.terminate(_:)), keyEquivalent: "q")
        let windowMenu = NSMenu(title: "Window")
        menu.addItem(withTitle: "Window", action: nil, keyEquivalent: "").submenu = windowMenu
        windowMenu.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        let full = windowMenu.addItem(withTitle: "Enter Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
        full.keyEquivalentModifierMask = [.control, .command]
        windowMenu.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        NSApp.mainMenu = menu
        NSApp.windowsMenu = windowMenu

        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.userContentController.addScriptMessageHandler(GameAudio(), contentWorld: .page, name: "gameAudio")
        game = WKWebView(frame: frame, configuration: configuration)
        game.navigationDelegate = self
        game.allowsBackForwardNavigationGestures = false
        window.contentView = game
        guard let url = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "web") else {
            fatalError("Missing game resources")
        }
        game.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(game)
        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.setActivationPolicy(.regular)
app.delegate = delegate
app.run()
