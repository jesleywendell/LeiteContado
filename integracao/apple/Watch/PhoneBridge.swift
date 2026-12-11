import Foundation
import Observation
import WatchConnectivity

/// One command spoken on the watch, as the watch sees it.
struct WatchCommand: Identifiable, Equatable {
    let id: UUID
    let target: PhraseMessage.Target?
    let spokenAt: Date
    var text: String?
    var status: CommandStatus
    var detail: String?
}

/// Talks to the companion iPhone app over WatchConnectivity.
///
/// - Text (dictation on the watch) goes with sendMessage when the iPhone is reachable,
///   which is instant, and falls back to transferUserInfo, which the system queues and
///   delivers even if the iPhone app is closed or out of range.
/// - Audio goes with transferFile, which is always queued and survives the watch app closing.
@MainActor
@Observable
final class PhoneBridge: NSObject, WCSessionDelegate {
    static let shared = PhoneBridge()

    private(set) var commands: [WatchCommand] = []
    private(set) var isPhoneReachable = false

    private var session: WCSession? { WCSession.isSupported() ? WCSession.default : nil }

    func activate() {
        guard let session, session.activationState != .activated else { return }
        session.delegate = self
        session.activate()
    }

    func send(text: String, target: PhraseMessage.Target?) {
        let command = WatchCommand(id: UUID(), target: target, spokenAt: .now, text: text, status: .sentToPhone)
        remember(command)
        var payload = basePayload(for: command, kind: .phrase)
        payload[WatchPayload.text] = text

        guard let session else { return update(command.id, status: .failed, detail: "Sem iPhone pareado") }
        if session.isReachable {
            session.sendMessage(payload, replyHandler: nil) { _ in
                // Not reachable after all: let the system deliver it later.
                session.transferUserInfo(payload)
            }
        } else {
            session.transferUserInfo(payload)
        }
    }

    func send(audio url: URL, target: PhraseMessage.Target?) {
        let command = WatchCommand(id: UUID(), target: target, spokenAt: .now, status: .sentToPhone)
        remember(command)
        guard let session else { return update(command.id, status: .failed, detail: "Sem iPhone pareado") }
        session.transferFile(url, metadata: basePayload(for: command, kind: .audio))
    }

    private func basePayload(for command: WatchCommand, kind: WatchPayload.Kind) -> [String: Any] {
        [
            WatchPayload.kind: kind.rawValue,
            WatchPayload.id: command.id.uuidString,
            WatchPayload.target: command.target?.rawValue ?? "",
            WatchPayload.spokenAt: command.spokenAt.timeIntervalSince1970,
        ]
    }

    private func remember(_ command: WatchCommand) {
        commands.insert(command, at: 0)
        if commands.count > 10 { commands.removeLast() }
    }

    private func update(_ id: UUID, status: CommandStatus, text: String? = nil, detail: String? = nil) {
        guard let index = commands.firstIndex(where: { $0.id == id }) else { return }
        commands[index].status = status
        if let text { commands[index].text = text }
        commands[index].detail = detail
    }

    /// The iPhone reports back: transcribed, queued, delivered, failed.
    private func receive(_ payload: [String: Any]) {
        guard payload[WatchPayload.kind] as? String == WatchPayload.Kind.status.rawValue,
              let id = (payload[WatchPayload.id] as? String).flatMap(UUID.init(uuidString:)),
              let status = (payload[WatchPayload.status] as? String).flatMap(CommandStatus.init(rawValue:))
        else { return }
        update(id, status: status, text: payload[WatchPayload.text] as? String, detail: payload[WatchPayload.detail] as? String)
    }

    // MARK: WCSessionDelegate (called off the main thread)

    nonisolated func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
        let reachable = session.isReachable
        Task { @MainActor in self.isPhoneReachable = reachable }
    }

    nonisolated func sessionReachabilityDidChange(_ session: WCSession) {
        let reachable = session.isReachable
        Task { @MainActor in self.isPhoneReachable = reachable }
    }

    nonisolated func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        let payload = SendablePayload(message)
        Task { @MainActor in self.receive(payload.value) }
    }

    nonisolated func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) {
        let payload = SendablePayload(userInfo)
        Task { @MainActor in self.receive(payload.value) }
    }

    nonisolated func session(_ session: WCSession, didFinish fileTransfer: WCSessionFileTransfer, error: Error?) {
        guard let error, let idString = fileTransfer.file.metadata?[WatchPayload.id] as? String,
              let id = UUID(uuidString: idString) else { return }
        let detail = error.localizedDescription
        Task { @MainActor in self.update(id, status: .failed, detail: detail) }
    }
}
