import SwiftUI

@main
struct LeiteContadoWatchApp: App {
    init() {
        PhoneBridge.shared.activate()
    }

    var body: some Scene {
        WindowGroup {
            CommandView()
        }
    }
}

struct CommandView: View {
    @State private var bridge = PhoneBridge.shared
    @State private var recorder = AudioRecorder()
    @State private var isRecording = false
    @State private var target: PhraseMessage.Target? = nil
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            List {
                Section {
                    Button(action: toggleRecording) {
                        Label(isRecording ? "Parar" : "Falar", systemImage: isRecording ? "stop.circle.fill" : "mic.circle.fill")
                            .font(.title3.bold())
                            .frame(maxWidth: .infinity, minHeight: 56)
                    }
                    .tint(isRecording ? .red : .orange)
                    .accessibilityHint("Grava e manda para o iPhone entender")

                    // Dictation on the watch itself: quicker, and works when the phrase is short.
                    TextFieldLink(prompt: Text("José entregou 42 litros")) {
                        Label("Ditar no relógio", systemImage: "text.bubble")
                    } onSubmit: { text in
                        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
                        if !trimmed.isEmpty { bridge.send(text: trimmed, target: target) }
                    }

                    Picker("Para", selection: $target) {
                        Text("Tela aberta").tag(PhraseMessage.Target?.none)
                        ForEach(PhraseMessage.Target.allCases, id: \.self) { option in
                            Text(option.label).tag(Optional(option))
                        }
                    }
                } footer: {
                    if let errorMessage {
                        Text(errorMessage).foregroundStyle(.red)
                    } else if !bridge.isPhoneReachable {
                        Text("iPhone longe: o comando vai quando ele voltar.")
                    }
                }

                if !bridge.commands.isEmpty {
                    Section("Últimos") {
                        ForEach(bridge.commands) { command in
                            VStack(alignment: .leading, spacing: 2) {
                                Text(command.text.map { "“\($0)”" } ?? "Áudio")
                                    .font(.footnote)
                                    .lineLimit(3)
                                Text(command.detail ?? command.status.label)
                                    .font(.caption2)
                                    .foregroundStyle(command.status == .failed ? .red : .secondary)
                            }
                        }
                    }
                }
            }
            .navigationTitle("Leite Contado")
        }
    }

    private func toggleRecording() {
        errorMessage = nil
        if isRecording {
            recorder.stop()
            return
        }
        Task {
            do {
                try await recorder.start { url in
                    isRecording = false
                    if let url { bridge.send(audio: url, target: target) } else { errorMessage = "A gravação falhou." }
                }
                isRecording = true
            } catch {
                errorMessage = error.localizedDescription
            }
        }
    }
}
