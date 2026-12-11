import AVFoundation
import Foundation

/// Records one short command to a file. The iPhone does the listening, because
/// SFSpeechRecognizer there handles pauses and long sentences better than the watch.
@MainActor
final class AudioRecorder: NSObject, AVAudioRecorderDelegate {
    enum RecorderError: LocalizedError {
        case microphoneDenied, couldNotStart

        var errorDescription: String? {
            switch self {
            case .microphoneDenied: "O microfone está bloqueado. Libere em Ajustes > Privacidade > Microfone."
            case .couldNotStart: "Não consegui gravar. Tente de novo."
            }
        }
    }

    /// Long enough for "comprei 5 sacos de ração por 600 reais e 80 de combustível".
    static let maxDuration: TimeInterval = 20

    private var recorder: AVAudioRecorder?
    private var onFinish: ((URL?) -> Void)?

    var isRecording: Bool { recorder?.isRecording ?? false }

    func start(onFinish: @escaping (URL?) -> Void) async throws {
        guard await AVAudioApplication.requestRecordPermission() else { throw RecorderError.microphoneDenied }

        let session = AVAudioSession.sharedInstance()
        try session.setCategory(.record, mode: .default)
        try session.setActive(true)

        let url = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString)
            .appendingPathExtension("m4a")
        // 16 kHz mono AAC: what speech recognition needs, and small enough to cross to the iPhone fast.
        let settings: [String: Any] = [
            AVFormatIDKey: kAudioFormatMPEG4AAC,
            AVSampleRateKey: 16_000,
            AVNumberOfChannelsKey: 1,
            AVEncoderAudioQualityKey: AVAudioQuality.medium.rawValue,
        ]
        let recorder = try AVAudioRecorder(url: url, settings: settings)
        recorder.delegate = self
        guard recorder.record(forDuration: Self.maxDuration) else { throw RecorderError.couldNotStart }
        self.recorder = recorder
        self.onFinish = onFinish
    }

    func stop() {
        recorder?.stop()
    }

    nonisolated func audioRecorderDidFinishRecording(_ recorder: AVAudioRecorder, successfully flag: Bool) {
        let url = recorder.url
        Task { @MainActor in self.finish(url: flag ? url : nil) }
    }

    nonisolated func audioRecorderEncodeErrorDidOccur(_ recorder: AVAudioRecorder, error: Error?) {
        Task { @MainActor in self.finish(url: nil) }
    }

    private func finish(url: URL?) {
        recorder = nil
        try? AVAudioSession.sharedInstance().setActive(false)
        onFinish?(url)
        onFinish = nil
    }
}
