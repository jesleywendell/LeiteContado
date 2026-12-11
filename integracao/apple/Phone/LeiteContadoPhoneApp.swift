import SwiftUI

@main
struct LeiteContadoPhoneApp: App {
    init() {
        // Early: iOS may launch the app in the background just to deliver a command.
        WatchBridge.shared.activate()
    }

    var body: some Scene {
        WindowGroup {
            PairingView()
        }
    }
}

/// The iPhone app is only a bridge: pair it once with the web app, then it works by itself.
struct PairingView: View {
    @State private var outbox = Outbox.shared
    @State private var relayURL = RelaySettings.load()?.relayURL ?? ""
    @State private var channel = RelaySettings.load()?.channel ?? ""
    @State private var speechAllowed: Bool?
    @State private var testText = "José entregou 42 litros"

    @State private var isChecking = false
    @State private var saveResult: (ok: Bool, message: String)?

    private var settings: RelaySettings {
        var address = relayURL.trimmingCharacters(in: .whitespacesAndNewlines)
        // "https://http://…" happens when typing after a prefilled scheme; a bare host gets http://.
        while address.components(separatedBy: "://").count > 2, let first = address.range(of: "://") {
            address = String(address[first.upperBound...])
        }
        if !address.contains("://") { address = "http://" + address }
        return RelaySettings(
            relayURL: address,
            channel: channel.trimmingCharacters(in: .whitespacesAndNewlines)
        )
    }

    private func save() async {
        guard settings.isValid else {
            saveResult = (false, "Não salvei: confira o endereço (http://…) e o código (16 a 64 letras, números, - ou _).")
            return
        }
        settings.save()
        isChecking = true
        saveResult = await RelayClient.check(settings)
        isChecking = false
        outbox.flush()
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("http://192.168.0.10:8787", text: $relayURL)
                        .keyboardType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    TextField("Código de pareamento", text: $channel)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .font(.body.monospaced())
                    Button {
                        Task { await save() }
                    } label: {
                        if isChecking { ProgressView() } else { Text("Salvar e testar") }
                    }
                    .disabled(isChecking)
                    if let saveResult {
                        Label(saveResult.message, systemImage: saveResult.ok ? "checkmark.circle.fill" : "exclamationmark.triangle.fill")
                            .foregroundStyle(saveResult.ok ? .green : .orange)
                    }
                } header: {
                    Text("Pareamento")
                } footer: {
                    Text("Endereço começa com http:// ou https://. O código tem de 16 a 64 letras, números, - ou _. Quem tiver o código manda frases para o app: não divulgue.")
                }

                Section("Voz") {
                    switch speechAllowed {
                    case true?: Label("Reconhecimento de voz liberado", systemImage: "checkmark.circle")
                    case false?: Label("Libere em Ajustes › Privacidade › Reconhecimento de Fala", systemImage: "xmark.circle")
                    case nil: Button("Liberar reconhecimento de voz") { Task { speechAllowed = await Transcriber.requestPermission() } }
                    }
                }

                Section("Testar sem o relógio") {
                    TextField("Frase", text: $testText)
                    Button("Mandar para o app") {
                        outbox.enqueue(PhraseMessage(id: UUID(), text: testText, target: nil, spokenAt: .now, recognizer: .typed))
                    }
                    .disabled(testText.trimmingCharacters(in: .whitespaces).isEmpty || RelaySettings.load() == nil)
                }

                if !outbox.items.isEmpty {
                    Section("Últimos comandos") {
                        ForEach(outbox.items) { item in
                            VStack(alignment: .leading) {
                                Text("“\(item.message.text)”")
                                Text(item.detail.map { "\(item.status.label) · \($0)" } ?? item.status.label)
                                    .font(.caption)
                                    .foregroundStyle(item.status == .failed ? .red : .secondary)
                            }
                        }
                    }
                }
            }
            .navigationTitle("Leite Contado")
        }
    }
}
