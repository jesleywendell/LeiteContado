import Foundation

/// Where the web app is listening. The channel is the shared secret of the pairing.
struct RelaySettings: Codable, Equatable {
    var relayURL: String
    var channel: String

    private static let key = "relaySettings"

    static func load() -> RelaySettings? {
        guard let data = UserDefaults.standard.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(RelaySettings.self, from: data)
    }

    func save() {
        UserDefaults.standard.set(try? JSONEncoder().encode(self), forKey: Self.key)
    }

    var isValid: Bool { phrasesURL != nil }

    var phrasesURL: URL? {
        let base = relayURL.trimmingCharacters(in: .whitespaces).trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard channel.range(of: "^[A-Za-z0-9_-]{16,64}$", options: .regularExpression) != nil,
              let url = URL(string: "\(base)/v1/channels/\(channel)/phrases"),
              url.scheme == "https" || url.scheme == "http" else { return nil }
        return url
    }
}

enum RelayOutcome: Equatable {
    /// listeners > 0: a web app is open on the channel right now.
    case delivered(listeners: Int)
    /// Network or server trouble: try again later with the same id.
    case retryLater(String)
    /// The relay said the phrase itself is wrong: retrying will not help.
    case rejected(String)
}

enum RelayClient {
    /// Says in words whether the phone can reach the relay, for the pairing screen.
    static func check(_ settings: RelaySettings) async -> (ok: Bool, message: String) {
        guard let phrases = settings.phrasesURL,
              let health = URL(string: "/healthz", relativeTo: phrases)?.absoluteURL else {
            return (false, "Endereço ou código num formato que não entendi.")
        }
        do {
            let (_, response) = try await URLSession.shared.data(for: URLRequest(url: health, timeoutInterval: 8))
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            return status == 200 ? (true, "Salvo. O relay respondeu.") : (false, "Salvo, mas o relay respondeu \(status).")
        } catch let error as URLError where error.code == .notConnectedToInternet || error.code == .timedOut
            || error.code == .cannotConnectToHost || error.code == .cannotFindHost {
            return (false, "Salvo, mas não alcancei o relay. Confira o Wi-Fi, o endereço e se a rede local está liberada para o app em Ajustes › Privacidade › Rede Local.")
        } catch {
            return (false, "Salvo, mas não alcancei o relay: \(error.localizedDescription)")
        }
    }

    static func post(_ message: PhraseMessage, settings: RelaySettings) async -> RelayOutcome {
        guard let url = settings.phrasesURL else { return .rejected("Endereço do relay ou código de pareamento inválido") }
        var request = URLRequest(url: url, timeoutInterval: 15)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")

        do {
            request.httpBody = try PhraseMessage.encoder.encode(message)
            let (data, response) = try await URLSession.shared.data(for: request)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            let body = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
            switch status {
            case 200..<300:
                return .delivered(listeners: body?["listeners"] as? Int ?? 0)
            case 408, 429, 500...:
                return .retryLater("Relay respondeu \(status)")
            default:
                return .rejected(body?["error"] as? String ?? "Relay recusou (\(status))")
            }
        } catch {
            return .retryLater(error.localizedDescription)
        }
    }
}
