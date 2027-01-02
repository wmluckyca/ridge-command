import AVFoundation
import WebKit

// WebKit sends effect names only. Keep the players alive across page redraws
// and reuse them so combat does not reopen a file for every shot.
@MainActor
final class GameAudio: NSObject, WKScriptMessageHandlerWithReply {
    private let effects: Set<String> = [
        "test", "deploy", "click", "ready", "alert", "shot", "boom", "salvo", "torpedo", "sonar", "launch"
    ]
    private var players: [String: [AVAudioPlayer]] = [:]

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping @MainActor (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true,
              let name = message.body as? String else {
            replyHandler(nil, "Invalid audio request")
            return
        }
        if name == "stop" {
            for player in players.values.joined() where player.isPlaying { player.stop() }
            replyHandler(true, nil)
            return
        }
        guard effects.contains(name),
              let url = Bundle.main.url(forResource: name, withExtension: "wav", subdirectory: "web/audio") else {
            replyHandler(nil, "Unknown effect")
            return
        }
        do {
            var pool = players[name] ?? []
            let player: AVAudioPlayer
            if let idle = pool.first(where: { !$0.isPlaying }) {
                player = idle
            } else if pool.count < (["shot", "boom", "torpedo", "salvo"].contains(name) ? 4 : 1) {
                player = try AVAudioPlayer(contentsOf: url)
                pool.append(player)
                players[name] = pool
            } else {
                player = pool.max(by: { $0.currentTime < $1.currentTime })!
            }
            player.currentTime = 0
            replyHandler(player.play(), nil)
        } catch {
            replyHandler(nil, error.localizedDescription)
        }
    }
}
