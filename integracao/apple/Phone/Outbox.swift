import Foundation
import Network
import Observation

/// Phrases waiting to reach the relay. Kept on disk, so a command spoken in the
/// pasture without signal goes out when the phone finds internet again.
@MainActor
@Observable
final class Outbox {
    struct Item: Codable, Identifiable, Equatable {
        let message: PhraseMessage
        var status: CommandStatus
        var detail: String?
        var attempts = 0
        var id: UUID { message.id }
    }

    static let shared = Outbox()

    private(set) var items: [Item] = []
    /// Called whenever an item changes, so the watch can show it.
    var onChange: ((Item) -> Void)?

    private let fileURL: URL
    private let monitor = NWPathMonitor()
    private var isFlushing = false
    private var retryTask: Task<Void, Never>?

    init(directory: URL = .applicationSupportDirectory) {
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        fileURL = directory.appendingPathComponent("outbox.json")
        if let data = try? Data(contentsOf: fileURL),
           let saved = try? PhraseMessage.decoder.decode([Item].self, from: data) {
            items = saved
        }
        monitor.pathUpdateHandler = { [weak self] path in
            guard path.status == .satisfied else { return }
            Task { @MainActor in self?.flush() }
        }
        monitor.start(queue: .global(qos: .utility))
    }

    func enqueue(_ message: PhraseMessage) {
        // The watch may deliver the same command twice (sendMessage then transferUserInfo).
        guard !items.contains(where: { $0.id == message.id }) else { return }
        let item = Item(message: message, status: .queued)
        items.insert(item, at: 0)
        items = Array(items.prefix(100))
        save()
        onChange?(item)
        flush()
    }

    func flush() {
        guard !isFlushing, let settings = RelaySettings.load() else { return }
        isFlushing = true
        retryTask?.cancel()

        Task {
            defer { isFlushing = false }
            for item in items.reversed() where item.status == .queued {
                let outcome = await RelayClient.post(item.message, settings: settings)
                switch outcome {
                case .delivered(let listeners):
                    update(item.id) { $0.status = listeners > 0 ? .delivered : .waitingForApp; $0.detail = nil }
                case .rejected(let reason):
                    update(item.id) { $0.status = .failed; $0.detail = reason }
                case .retryLater(let reason):
                    update(item.id) { $0.attempts += 1; $0.detail = reason }
                    scheduleRetry(after: item.attempts + 1)
                    return
                }
            }
        }
    }

    /// 5 s, 10 s, 20 s… up to 5 minutes. The network monitor also wakes it up.
    private func scheduleRetry(after attempts: Int) {
        let seconds = min(300, 5 * pow(2, Double(max(0, attempts - 1))))
        retryTask = Task {
            try? await Task.sleep(for: .seconds(seconds))
            guard !Task.isCancelled else { return }
            flush()
        }
    }

    private func update(_ id: UUID, _ change: (inout Item) -> Void) {
        guard let index = items.firstIndex(where: { $0.id == id }) else { return }
        change(&items[index])
        save()
        onChange?(items[index])
    }

    private func save() {
        guard let data = try? PhraseMessage.encoder.encode(items) else { return }
        try? data.write(to: fileURL, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
}
