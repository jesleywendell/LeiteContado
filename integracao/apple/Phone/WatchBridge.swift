import Foundation
import UIKit
import WatchConnectivity

/// Receives commands from the watch, transcribes audio, hands phrases to the Outbox
/// and tells the watch what happened.
///
/// iOS wakes this app in the background when the watch sends something, so the
/// session must be activated as soon as the app starts (see LeiteContadoPhoneApp).
@MainActor
final class WatchBridge: NSObject, WCSessionDelegate {
    static let shared = WatchBridge()

    private var session: WCSession? { WCSession.isSupported() ? WCSession.default : nil }
    private let inbox = URL.applicationSupportDirectory.appendingPathComponent("inbox", isDirectory: true)

    func activate() {
        try? FileManager.default.createDirectory(at: inbox, withIntermediateDirectories: true)
        Outbox.shared.onChange = { [weak self] item in
            self?.report(item.id, status: item.status, text: item.message.text, detail: item.detail)
        }
        guard let session, session.activationState != .activated else { return }
        session.delegate = self
        session.activate()
    }

    // MARK: Handling

    private func receivePhrase(_ payload: [String: Any]) {
        guard let (id, target, spokenAt) = header(payload),
              let text = (payload[WatchPayload.text] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines),
              !text.isEmpty else { return }
        Outbox.shared.enqueue(PhraseMessage(
            id: id, text: String(text.prefix(PhraseMessage.maxTextLength)), target: target,
            spokenAt: spokenAt, recognizer: .watchDictation
        ))
    }

    private func receiveAudio(at url: URL, payload: [String: Any]) {
        guard let (id, target, spokenAt) = header(payload) else { return }
        report(id, status: .transcribing)

        // Transcribing can take a few seconds; ask iOS not to suspend the app meanwhile.
        let backgroundTask = UIApplication.shared.beginBackgroundTask(withName: "transcrever-comando")
        Task {
            defer {
                try? FileManager.default.removeItem(at: url)
                UIApplication.shared.endBackgroundTask(backgroundTask)
            }
            do {
                let (text, recognizer) = try await Transcriber.transcribe(url)
                Outbox.shared.enqueue(PhraseMessage(id: id, text: text, target: target, spokenAt: spokenAt, recognizer: recognizer))
            } catch {
                report(id, status: .failed, detail: error.localizedDescription)
            }
        }
    }

    private func header(_ payload: [String: Any]) -> (UUID, PhraseMessage.Target?, Date)? {
        guard let id = (payload[WatchPayload.id] as? String).flatMap(UUID.init(uuidString:)),
              let seconds = payload[WatchPayload.spokenAt] as? TimeInterval else { return nil }
        let target = (payload[WatchPayload.target] as? String).flatMap(PhraseMessage.Target.init(rawValue:))
        return (id, target, Date(timeIntervalSince1970: seconds))
    }

    private func report(_ id: UUID, status: CommandStatus, text: String? = nil, detail: String? = nil) {
        guard let session, session.activationState == .activated else { return }
        var payload: [String: Any] = [
            WatchPayload.kind: WatchPayload.Kind.status.rawValue,
            WatchPayload.id: id.uuidString,
            WatchPayload.status: status.rawValue,
        ]
        if let text { payload[WatchPayload.text] = text }
        if let detail { payload[WatchPayload.detail] = detail }
        // Intermediate states only matter while the watch is looking; final ones must arrive.
        if session.isReachable {
            session.sendMessage(payload, replyHandler: nil) { _ in
                if status.isFinal { session.transferUserInfo(payload) }
            }
        } else if status.isFinal {
            session.transferUserInfo(payload)
        }
    }

    // MARK: WCSessionDelegate (called off the main thread)

    nonisolated func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {}
    nonisolated func sessionDidBecomeInactive(_ session: WCSession) {}
    nonisolated func sessionDidDeactivate(_ session: WCSession) {
        // The person switched to another watch: listen to the new one.
        session.activate()
    }

    nonisolated func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        dispatch(SendablePayload(message))
    }

    nonisolated func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) {
        dispatch(SendablePayload(userInfo))
    }

    nonisolated private func dispatch(_ payload: SendablePayload) {
        guard payload.value[WatchPayload.kind] as? String == WatchPayload.Kind.phrase.rawValue else { return }
        Task { @MainActor in self.receivePhrase(payload.value) }
    }

    nonisolated func session(_ session: WCSession, didReceive file: WCSessionFile) {
        // The system deletes the file when this method returns: move it first, synchronously.
        let metadata = SendablePayload(file.metadata ?? [:])
        let destination = URL.applicationSupportDirectory
            .appendingPathComponent("inbox", isDirectory: true)
            .appendingPathComponent(UUID().uuidString)
            .appendingPathExtension(file.fileURL.pathExtension)
        do {
            try FileManager.default.moveItem(at: file.fileURL, to: destination)
        } catch {
            return
        }
        Task { @MainActor in self.receiveAudio(at: destination, payload: metadata.value) }
    }
}
