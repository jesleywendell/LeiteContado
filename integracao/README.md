# Integração: Relógio → iPhone → Leite Contado

O produtor fala no Apple Watch, no pasto ou no curral, sem tirar o celular do bolso. A frase chega na tela do Leite Contado como se tivesse sido falada no navegador e passa pela **mesma tela de confirmação**. Nada é salvo direto do relógio.

```text
 Apple Watch                    iPhone                         Relay (Node)               Leite Contado (PWA)
┌────────────────┐  WatchConn.  ┌──────────────────────┐  HTTPS  ┌──────────────┐   SSE    ┌──────────────────────┐
│ grava o áudio  │─transferFile▶│ SFSpeechRecognizer   │──POST──▶│ guarda 30 min│─────────▶│ parseIntent / parse- │
│ ou dita texto  │─sendMessage─▶│ (no aparelho, pt-BR) │         │ ignora repet.│          │ Delivery → tela de   │
│                │◀──status─────│ fila em disco+retry  │         │ sem disco    │          │ confirmação → Dexie  │
└────────────────┘              └──────────────────────┘         └──────────────┘          └──────────────────────┘
```

É a "Arquitetura 2" (iPhone como intermediário): o relógio só capta. Quem tem fôlego para reconhecer frase longa, com pausa, é o iPhone.

## Por que existe um relay

O Leite Contado **não tem servidor**: tudo fica no IndexedDB do aparelho (veja *O que é real e o que é simulado* no README principal). O iPhone não tem para onde mandar a frase. O relay é o menor servidor possível para isso:

- não guarda nada em disco, não sabe quem é o produtor e não faz contas;
- segura as frases de cada canal por 30 minutos, para o app que estava fechado ou sem sinal receber quando abrir;
- ignora uma frase cujo `id` já viu. Então o iPhone pode reenviar à vontade.

Para o iPhone mandar, o relay recebe **HTTP POST**: é simples, funciona em segundo plano e se repete sem medo. Para o navegador receber, usa **Server-Sent Events** em vez de WebSocket: só precisa de um sentido, o `EventSource` reconecta sozinho e envia o `Last-Event-ID`, e o relay não tem nenhuma dependência.

## Pastas

| Pasta | O que tem |
| --- | --- |
| `protocol/` | Contrato da mensagem (`PhraseMessage`) e validação. **Única fonte da verdade**, espelhada em `apple/Shared/PhraseMessage.swift` |
| `relay/` | Servidor Node 24 sem dependências, testes e Dockerfile |
| `web/` | Cliente do relay para o PWA (`relay-client.ts`) e hook React (`use-watch-phrases.ts`) |
| `apple/Watch/` | App do relógio: gravação (AVAudioRecorder), ditado (TextFieldLink), WatchConnectivity |
| `apple/Phone/` | App do iPhone: recebe do relógio, transcreve, fila persistente, POST no relay |
| `apple/Shared/` | Mensagem e chaves usadas nos dois apps |
| `apple/project.yml` | Projeto do Xcode (XcodeGen) |

## Mensagem (protocolo v1)

```json
{
  "version": 1,
  "id": "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  "text": "comprei 5 sacos de ração por 600 reais",
  "target": "produtor",
  "spokenAt": "2026-12-11T10:00:00Z",
  "recognizer": "speech-on-device"
}
```

| Campo | Regra |
| --- | --- |
| `id` | UUID criado **no relógio**. É o mesmo em toda nova tentativa |
| `text` | A frase como foi ouvida, até 500 caracteres. O app interpreta, o relógio não |
| `target` | `operador`, `produtor`, `vacas` ou `null` (vai para a tela que estiver aberta). Uma frase de outra tela espera até essa tela abrir |
| `spokenAt` | Quando a pessoa falou. O app descarta comando com mais de 15 minutos |
| `recognizer` | `watch-dictation`, `speech-on-device`, `speech-server` ou `typed` |

### Rotas do relay

| Rota | Quem chama | Resposta |
| --- | --- | --- |
| `POST /v1/channels/:canal/phrases` | iPhone | `202` nova · `200` repetida (`duplicate: true`) · `422` inválida · `413` grande demais. Traz `listeners`: quantos apps estão com a tela aberta agora |
| `GET /v1/channels/:canal/events` | PWA (`EventSource`) | `event: phrase`, `id: <sequência>`. Ao conectar, manda o que ficou guardado depois do `Last-Event-ID` |
| `GET /healthz` | monitoramento | `{"ok":true}` |

O **canal** (16 a 64 letras, números, `-` ou `_`) é o segredo do pareamento entre um iPhone e um app web. `newChannelId()` gera 128 bits aleatórios.

## Como rodar

### Relay e testes (precisa só de Node 22.18 ou mais novo, sem `npm install`)

```bash
cd integracao
npm run relay        # http://localhost:8787
npm test             # protocolo, relay e cliente web (node:test)
npx tsc -p .         # tipos (usa o TypeScript da raiz do projeto)
```

Simule o iPhone com o `curl`:

```bash
curl -N http://localhost:8787/v1/channels/canal-demo-1234567890/events &
curl -X POST http://localhost:8787/v1/channels/canal-demo-1234567890/phrases \
  -H 'Content-Type: application/json' \
  -d "{\"version\":1,\"id\":\"$(uuidgen)\",\"text\":\"José entregou 42 litros\",\"target\":\"operador\",\"spokenAt\":\"$(date -u +%FT%TZ)\",\"recognizer\":\"typed\"}"
```

Com Docker: `docker build -f relay/Dockerfile -t leite-contado-relay . && docker run -p 8787:8787 -e ALLOWED_ORIGINS=https://seu-app leite-contado-relay`.

| Variável | Padrão | Para quê |
| --- | --- | --- |
| `PORT` | `8787` | Porta |
| `ALLOWED_ORIGINS` | `*` | Origens do PWA separadas por vírgula. Em produção, ponha só o domínio do app |

O PWA roda em HTTPS. Então o relay em produção **também precisa de HTTPS**, senão o navegador bloqueia por conteúdo misto. Coloque o relay atrás do mesmo proxy (Caddy ou Nginx) e desligue o buffer de resposta para o SSE (`proxy_buffering off` no Nginx; o relay já envia `X-Accel-Buffering: no`).

### Apps do relógio e do iPhone

```bash
brew install xcodegen
cd integracao/apple && xcodegen && open LeiteContadoRelogio.xcodeproj
```

1. Em `project.yml`, troque `bundleIdPrefix`, os `PRODUCT_BUNDLE_IDENTIFIER` e o `DEVELOPMENT_TEAM` pelos seus.
2. Rode o esquema **LeiteContadoPhone** num iPhone com o relógio pareado. O app do relógio vai junto.
3. No iPhone, preencha o endereço do relay e o código de pareamento, toque em **Salvar** e libere o reconhecimento de voz.
4. **Testar sem o relógio** manda uma frase digitada pelo mesmo caminho.

Para testar com o relay no notebook, use `http://<ip-do-notebook>:8787` (o `project.yml` libera rede local). O simulador do relógio não grava áudio de verdade: use o ditado ou um aparelho.

### Ligar no app web

O cliente e o hook ainda **não estão ligados** nas telas, para esta pasta não mexer no app. Para ligar:

1. No `tsconfig.json` da raiz, inclua `"integracao/web"` e `"integracao/protocol"` em `include` e acrescente `"allowImportingTsExtensions": true` (o projeto já usa `noEmit`).
2. Em `src/ui/components/voice-input.tsx`, acrescente uma prop `target` e chame o hook:

   ```tsx
   import { useWatchPhrases } from '../../../integracao/web/use-watch-phrases.ts';
   // dentro do componente, depois de handleTranscript:
   const watch = useWatchPhrases(handleTranscript, target);
   ```

   Passe `target="operador"`, `"produtor"` ou `"vacas"` em cada tela. A frase segue pelo mesmo `onSentence` da voz do navegador.
3. Em *Associação → Ajustes*, crie a tela de pareamento: endereço do relay + `newChannelId()`, salvos com `saveRelayConfig`, e um QR code com os dois para o iPhone ler.

## Como cada parte lida com falhas

| Situação | O que acontece |
| --- | --- |
| iPhone longe do relógio | Ditado vai por `transferUserInfo` e áudio por `transferFile`: o watchOS entrega quando o iPhone voltar, mesmo com o app do relógio fechado |
| App do iPhone fechado | O iOS abre o app em segundo plano para entregar. Ele ativa o `WCSession` logo ao iniciar e pede tempo extra (`beginBackgroundTask`) para transcrever |
| Sem internet no iPhone | A transcrição roda no próprio aparelho quando o iOS tem o modelo pt-BR. A frase espera numa fila em disco e sai quando a rede volta (`NWPathMonitor`), com novas tentativas em 5 s, 10 s, 20 s… até 5 min |
| Relay fora do ar ou 5xx | Mesma fila, mesmo `id`. Erro 4xx (frase inválida) não se repete e aparece como falha |
| App web fechado | O relay segura por 30 min. O relógio mostra "Esperando o app abrir" |
| Navegador recarregou | O cliente lembra os `id`s já entregues (`localStorage`). A frase não aparece duas vezes |
| Comando velho | Mais de 15 min desde a fala: descartado, para não surpreender ninguém |

O relógio mostra o andamento de cada comando: *No iPhone → Entendendo → Na fila, sem internet → Na tela do app / Esperando o app abrir / Não deu certo*.

## Limites conhecidos

- **Testado:** protocolo, relay e cliente web, com 18 testes; o contrato Swift ↔ TypeScript (o JSON do Swift passa na validação do relay); o projeto gerado com `xcodegen` compila e, num iPhone de verdade, o app mandou frases ao relay pela rede local. **Ainda não testado:** o app no Apple Watch (gravação, ditado e WatchConnectivity), a transcrição em segundo plano e a entrega com o app fechado, que só se confirmam no hardware.
- A transcrição **no aparelho** depende de o iOS ter baixado o modelo pt-BR. Sem ele, o `SFSpeechRecognizer` usa o servidor da Apple (`recognizer: speech-server`) e precisa de internet.
- O canal funciona como senha numa URL: quem tiver o código manda frases para o app. Para um MVP basta, porque toda frase passa pela confirmação. Para produção, troque por um token assinado por aparelho e limite as requisições.
- O relay guarda as frases em memória, num processo só. Reiniciar o relay perde o que ainda não foi entregue (o iPhone já recebeu `202` e não reenvia). Para rodar com mais de uma instância, use Redis ou outro armazenamento compartilhado.
- Uma frase para o produtor não diz **qual** produtor. Ela vai para o produtor cuja tela estiver aberta. Para o operador, o nome já vem na frase ("José entregou…").
