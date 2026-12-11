import Foundation

/// Mirror of integracao/protocol/message.ts. Change both together.
struct PhraseMessage: Codable, Equatable, Identifiable, Sendable {
    static let protocolVersion = 1
    static let maxTextLength = 500

    enum Target: String, Codable, CaseIterable, Sendable {
        case operador, produtor, vacas

        var label: String {
            switch self {
            case .operador: "Tanque"
            case .produtor: "Produtor"
            case .vacas: "Vacas"
            }
        }
    }

    enum Recognizer: String, Codable, Sendable {
        case watchDictation = "watch-dictation"
        case speechOnDevice = "speech-on-device"
        case speechServer = "speech-server"
        case typed
    }

    var version: Int = PhraseMessage.protocolVersion
    /// Made on the watch and kept on every retry, so the relay drops repeats.
    let id: UUID
    let text: String
    let target: Target?
    let spokenAt: Date
    let recognizer: Recognizer

    /// The relay wants a lowercase UUID and a plain ISO 8601 date.
    static let encoder: JSONEncoder = {
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        return encoder
    }()

    static let decoder: JSONDecoder = {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        return decoder
    }()

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(version, forKey: .version)
        try container.encode(id.uuidString.lowercased(), forKey: .id)
        try container.encode(text, forKey: .text)
        // The relay needs the key even when there is no target.
        try container.encode(target, forKey: .target)
        try container.encode(spokenAt, forKey: .spokenAt)
        try container.encode(recognizer, forKey: .recognizer)
    }
}

/// Keys of the dictionaries that travel over WatchConnectivity. Plist types only.
enum WatchPayload {
    static let kind = "kind"
    static let id = "id"
    static let text = "text"
    static let target = "target"
    static let spokenAt = "spokenAt"
    static let status = "status"
    static let detail = "detail"

    enum Kind: String {
        /// The watch already has the text (dictation on the watch).
        case phrase
        /// Metadata of an audio file sent with transferFile.
        case audio
        /// The iPhone tells the watch what happened to a command.
        case status
    }
}

/// What the watch shows next to each command.
enum CommandStatus: String, Codable, Sendable {
    case recording, sentToPhone, transcribing, queued, delivered, waitingForApp, failed

    var label: String {
        switch self {
        case .recording: "Gravando"
        case .sentToPhone: "No iPhone"
        case .transcribing: "Entendendo"
        case .queued: "Na fila, sem internet"
        case .delivered: "Na tela do app"
        case .waitingForApp: "Esperando o app abrir"
        case .failed: "Não deu certo"
        }
    }

    var isFinal: Bool { self == .delivered || self == .waitingForApp || self == .failed }
}

/// WatchConnectivity hands over plist dictionaries, which are safe to move between threads.
struct SendablePayload: @unchecked Sendable {
    let value: [String: Any]
    init(_ value: [String: Any]) { self.value = value }
}
