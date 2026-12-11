import Foundation
import Speech

/// Turns the audio recorded on the watch into the sentence the web app understands.
enum Transcriber {
    enum TranscriberError: LocalizedError {
        case notAllowed, unavailable, nothingHeard

        var errorDescription: String? {
            switch self {
            case .notAllowed: "O reconhecimento de voz está bloqueado no iPhone."
            case .unavailable: "O reconhecimento de voz em português não está disponível agora."
            case .nothingHeard: "Não ouvi nada na gravação."
            }
        }
    }

    /// Words the app expects, so "ração" is not heard as "razão".
    static let vocabulary = [
        "litros", "entregou", "ração", "sacos", "saco", "reais", "combustível", "veterinário",
        "vacina", "sal mineral", "silagem", "quinzena", "sobrar", "meta", "Mimosa",
    ]

    static func requestPermission() async -> Bool {
        await withCheckedContinuation { continuation in
            SFSpeechRecognizer.requestAuthorization { continuation.resume(returning: $0 == .authorized) }
        }
    }

    /// Prefers recognition on the iPhone itself: it works offline and the audio never leaves the phone.
    static func transcribe(_ url: URL) async throws -> (text: String, recognizer: PhraseMessage.Recognizer) {
        var allowed = SFSpeechRecognizer.authorizationStatus() == .authorized
        if !allowed { allowed = await requestPermission() }
        guard allowed else { throw TranscriberError.notAllowed }
        guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "pt-BR")), recognizer.isAvailable else {
            throw TranscriberError.unavailable
        }

        let request = SFSpeechURLRecognitionRequest(url: url)
        let onDevice = recognizer.supportsOnDeviceRecognition
        request.requiresOnDeviceRecognition = onDevice
        request.shouldReportPartialResults = false
        request.taskHint = .dictation
        request.addsPunctuation = true
        request.contextualStrings = vocabulary

        let text: String = try await withCheckedThrowingContinuation { continuation in
            var hasResumed = false
            recognizer.recognitionTask(with: request) { result, error in
                guard !hasResumed else { return }
                if let error {
                    hasResumed = true
                    continuation.resume(throwing: error)
                } else if let result, result.isFinal {
                    hasResumed = true
                    continuation.resume(returning: result.bestTranscription.formattedString)
                }
            }
        }

        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { throw TranscriberError.nothingHeard }
        return (String(trimmed.prefix(PhraseMessage.maxTextLength)), onDevice ? .speechOnDevice : .speechServer)
    }
}
