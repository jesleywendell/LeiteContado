<img src="public/logo.svg" alt="Leite Contado" height="72">

Registro de gastos para pequenos produtores de leite, com comparação com a média da comunidade. **Funciona sem internet.**

O produtor anota cada gasto, falando ou digitando, e vê como está em relação aos outros produtores da sua comunidade. Tudo fica guardado no celular. Quando há internet, o celular envia **só o total de cada tipo de gasto, mês a mês**, e recebe a média dos outros.

> MVP de demonstração. A comunidade, o produtor e os números da demonstração são **fictícios**.

## Como funciona

```text
 Celular (funciona sem internet)                          Servidor
┌──────────────────────────────────┐   totais por mês   ┌───────────────────────┐
│ gastos completos (IndexedDB)     │ ─────────────────▶ │ totais por aparelho   │
│ média dos outros, da última vez  │ ◀───────────────── │ (SQLite, sem nomes)   │
└──────────────────────────────────┘  média dos outros  └───────────────────────┘
```

1. **Anotar** (voz, texto ou frase vinda de um acessório). O app entende a frase, mostra a tela de conferência e só salva depois que o produtor confirma.
2. **Comparar.** Para cada mês, o app mostra quanto o produtor gastou, a média dos outros produtores da comunidade, e a diferença por tipo de gasto (ração, sal mineral, veterinário e remédios, energia e combustível, mão de obra, outros), com setas e palavras, não só cores. A comparação também pode ser ouvida.
3. **Sincronizar.** Sozinho, quando há internet e há motivo (nunca sincronizou, algo mudou, virou o mês ou a média tem mais de um dia), ou no botão **Sincronizar agora**. Sem internet, nada trava: o app compara com a média da última sincronização.

## Como rodar

### Com Docker

Não precisa de Node.

```bash
make up                              # app em http://localhost:8080
make demo                            # igual, com uma comunidade fictícia (código CARNAUBA)
make community name="Serra Verde"    # cria uma comunidade e mostra o código para os produtores
```

Sem `make`: `docker compose up -d --build` (e `DEMO_MODE=true docker compose up -d --build` para a demonstração).

| Comando | O que faz |
| --- | --- |
| `make up` | Sobe o app e o servidor de sincronização |
| `make demo` | Igual, com a comunidade fictícia. **Nunca use com dados reais** |
| `make community name="…"` | Cria uma comunidade e imprime o código |
| `make dev` | Desenvolvimento com atualização automática, em <http://localhost:5173> |
| `make test` | Checa tipos, roda o lint e os testes dentro do contêiner |
| `make tunnel` | Gera um endereço HTTPS público para abrir no celular |
| `make down` | Desliga tudo |

### Sem Docker (Node 24)

```bash
npm ci
DEMO_MODE=true npm run server        # servidor em http://127.0.0.1:8787 (compila e roda)
npm run dev                          # app em http://localhost:5173, já ligado ao servidor
```

`npm run lint`, `npm test` e `npm run build` rodam as checagens e o build do app. `npm run build:server` gera só o servidor, em `dist-server/main.mjs`.

### No celular

`make tunnel` e abra o endereço `https://….trycloudflare.com` que aparecer. Ele pode levar um ou dois minutos para abrir.

- O microfone e o modo sem internet **não funcionam** por `http://192.168…` (rede local) nem com certificado autoassinado. Use `localhost` ou o endereço do túnel.
- O endereço do túnel é público: quem tiver o link abre o app. Desligue com `make down`.
- Pelo túnel, todos os celulares chegam ao servidor com o mesmo endereço, então dividem o limite de pedidos (60 a cada 10 minutos). Para uma demonstração, basta.

## Roteiro de demonstração (3 minutos)

**Antes:** `make demo`, abra o app **uma vez com internet** (para ele se guardar no aparelho) e toque em **Ver com dados de demonstração**. Os valores do mês corrente acompanham o dia do mês, porque a média fictícia também é parcial.

| Tempo | O que mostrar |
| --- | --- |
| 0:00 | Tela inicial: o produtor vê o mês dele contra a média dos outros 7. “Você gastou R$ X; a média foi R$ Y.” A maior diferença está em **ração**. |
| 0:35 | Toque em **Ouvir a comparação**. |
| 0:50 | **Anotar um gasto** → **Falar um gasto**: “comprei 2 sacos de ração por 180 reais”. Mostre a conferência (dá para corrigir) e toque em **Salvar gasto**. O app diz quanto já foi gasto em ração no mês e quanto os outros gastam. |
| 1:30 | Ative o **modo avião** e recarregue. O app abre igual, com “Sem internet”, e a comparação continua. Anote outro gasto: fica salvo no celular. |
| 2:15 | Desative o modo avião. O app percebe a internet e sincroniza sozinho: “Tudo enviado”. |
| 2:40 | **Comunidade e privacidade**: só os totais por tipo de gasto saem do celular. Nunca saem nome, item, dia ou foto. |

**Se sobrar tempo:** diga “vou comprar ração por 180 reais”. O app entende que ainda não foi pago e não anota (e oferece **Já paguei: anotar como gasto**). Diga “comprei ração por 180 reais e sal mineral por 45 reais”: dois gastos, conferidos um de cada vez.

## Voz e acessórios com microfone

- O botão **Falar um gasto** usa o reconhecimento de voz do navegador (Web Speech API, `pt-BR`) e o microfone que o sistema estiver usando: o do celular, o de um fone com fio ou Bluetooth, e assim por diante.
- **Limite importante:** em muitos navegadores o reconhecimento de voz é feito por um serviço na internet. O app não bloqueia o botão sem internet (alguns aparelhos entendem a voz sozinhos), mas, se o navegador precisar de internet, ele avisa e manda escrever ou usar o **microfone do teclado** do celular. O ditado do teclado pode funcionar sem internet, dependendo do aparelho e de o idioma estar baixado.
- **Escrever funciona sempre**, com ou sem internet.
- **Qualquer acessório ou automação** que gere texto pode entregar a frase ao app por um endereço:

  ```text
  https://<endereço do app>/#/anotar?frase=comprei%20ração%20por%20180%20reais
  ```

  O app entende a frase e abre a tela de conferência. **Nada é salvo sem o produtor confirmar.** Isso serve para atalhos do celular (por exemplo, “Ditar texto” seguido de “Abrir URL”), relógios e qualquer coisa que ouça e escreva. A abertura pelo endereço foi testada no navegador; as receitas de atalho de cada marca **não** foram testadas.
- No iPhone, o atalho abre o **Safari**, e o app instalado na tela inicial guarda os dados separados do Safari. Use sempre um dos dois, para os gastos não ficarem divididos.
- O reconhecimento por modelo instalado no aparelho (que funcionaria em qualquer navegador sem internet) **não existe ainda**. É o próximo passo natural.

## O que sai do celular

| Sai | Não sai |
| --- | --- |
| O código da comunidade | Seu nome |
| O total de cada tipo de gasto, em cada um dos últimos 12 meses | O que foi comprado |
| Uma chave aleatória que identifica o aparelho (o servidor guarda só uma versão embaralhada dela) | O dia da compra, a quantidade, fotos |

- A média só aparece com pelo menos **3 outros produtores** no mês, para ninguém ser reconhecido.
- Cada sincronização **substitui** os 12 meses do aparelho: repetir é inofensivo, e apagar um gasto no celular também o tira do total enviado.
- Quem está na comunidade não vê dados de ninguém, só a média.
- Sair da comunidade **não apaga** o que já foi enviado; os totais continuam lá, sem nome. **Apagar tudo deste celular** apaga os gastos e o cadastro do aparelho.

## O que é real e o que é simulado

### Funciona de verdade

- Anotação de gastos por texto, com leitura das frases por regras (sem inteligência artificial), conferência antes de salvar e apagar com confirmação.
- Comparação mês a mês com a média dos outros, por tipo de gasto, na tela e em voz alta.
- Funcionamento sem internet: o app abre, guarda gastos e compara, tudo no aparelho. Testado num navegador real com o aplicativo de produção: recarregar sem rede, anotar sem rede e sincronizar sozinho quando a rede volta.
- Sincronização com servidor próprio, com chave por aparelho, validação do que chega, limite de pedidos e registro de cada pedido sem dados pessoais.
- Instalação como aplicativo (PWA).

### Depende do navegador

- **Reconhecimento de voz:** ver a seção acima. No Firefox não existe; use o campo de texto.
- **Voz que lê a comparação:** usa as vozes instaladas no aparelho. Sem uma voz em português, sai com sotaque de outra língua.

### Simulado ou ainda não existe

- A comunidade, o produtor e todos os números da demonstração são fictícios.
- **A comparação não é por litro nem por vaca.** Compara o gasto total: um produtor com mais vacas gasta mais e aparece “acima”. O próximo passo é perguntar o tamanho do rebanho ou os litros e comparar por litro, entre produtores de porte parecido.
- Não há login nem senha. O aparelho é identificado por uma chave aleatória. **Limpar os dados do navegador perde a chave** (os gastos e o vínculo com a comunidade) e o servidor passa a ver um aparelho novo; os totais antigos ficam lá, sem dono.
- Quem tem o código entra na comunidade, e o app não confere se os números enviados são verdadeiros. Quem quiser pode distorcer a média, e a regra de mínimo de 3 não impede isso.
- A leitura por regras pode errar em frases que ela não prevê. Por isso todo gasto passa pela conferência.
- Não há leitura automática de nota fiscal nem foto.
- Um servidor só, com o banco em um arquivo (SQLite). Faça cópia do volume `api_data`.
- Erros ficam registrados no aparelho (tabela `errorLogs`). No servidor, cada pedido gera uma linha de registro em JSON, sem chave, código nem valores. Não há serviço de monitoramento externo.
- Os bancos de versões antigas do protótipo (`leite-contado`, com entregas, boletins e vacas) ficam no navegador sem uso. O app novo usa outro banco (`leite-contado-comunidade`).

## Regras de cálculo

| Item | Regra |
| --- | --- |
| Mês | O mês do calendário em que o gasto foi feito. Só os últimos 12 meses, até o mês corrente, são aceitos, mostrados e enviados |
| Total por tipo | Soma dos gastos do tipo no mês, feita em centavos |
| Média dos outros | Para cada tipo: soma dos totais dos outros produtores ÷ número de outros produtores com gasto no mês (quem não gastou naquele tipo conta zero) |
| Mínimo para mostrar | 3 outros produtores no mês. Antes disso, não há média |
| Acima, perto, abaixo | Acima: mais de 10% sobre a média. Abaixo: mais de 10% sob a média. Perto: dentro de 10%. A conta usa centavos inteiros, então 10% exatos contam como perto |
| Maior diferença | O tipo mais acima da média, quando há algum acima |
| Valor de um gasto | Maior que zero e até R$ 100.000,00 |
| Quando sincroniza sozinho | Com internet e: nunca sincronizou, algo foi anotado ou apagado, virou o mês, ou a média tem mais de 24 horas |

## API de sincronização

`POST /api/sync` com `Authorization: Bearer <chave do aparelho>`:

```json
{ "communityCode": "CARNAUBA", "months": [{ "month": "2026-11", "totals": { "racao": 840, "energia": 48 } }] }
```

Responde, para cada mês em que há média:

```json
{ "communityName": "…", "syncedAt": 1797053058420, "months": { "2026-11": { "others": 7, "average": { "racao": 569.29, "…": 0 } } } }
```

- A chave tem de 32 a 128 caracteres (base64url). O servidor só guarda o SHA-256 dela. Na primeira vez, o aparelho é registrado na comunidade do código enviado.
- Erros vêm como `{ "error": { "code": "…", "message": "…" } }`, com a mensagem em português: 400 (pedido inválido, ou `wrong_clock` se a data do celular está errada), 401 (sem chave), 404 (`unknown_community`), 413, 415, 429.
- Limites: corpo de até 16 KB, 60 pedidos a cada 10 minutos e 10 códigos desconhecidos por hora, por endereço.
- `GET /api/health` responde `{"ok":true}`.
- O contrato (um só esquema para o app e para o servidor) está em [src/api/contract.ts](src/api/contract.ts).

| Variável | Padrão | Para quê |
| --- | --- | --- |
| `PORT` | `8787` | Porta do servidor |
| `DB_PATH` | `./data/leite-contado.db` | Arquivo do banco |
| `DEMO_MODE` | desligado | Cria a comunidade fictícia `CARNAUBA`. Nunca em produção |
| `TRUST_PROXY` | desligado | Acredita no `X-Forwarded-For`. Só atrás de um proxy seu (o nginx do projeto já define o valor) |

## Como publicar

O app precisa de **HTTPS** na raiz de um domínio (não numa subpasta). O servidor de sincronização fica atrás do mesmo endereço, em `/api/`, como já faz o [nginx.conf](nginx.conf).

**Num servidor com Docker:** `docker compose up -d --build` e um proxy com certificado válido (Caddy ou Nginx, por exemplo) na frente, apontando para a porta 8080. O banco fica no volume `api_data`.

**Hospedagem estática para o app:** envie a pasta `dist` e publique o servidor (`dist-server/main.mjs`, com `node --disable-warning=ExperimentalWarning main.mjs`) em `/api/` do mesmo domínio. Configure `index.html`, `sw.js`, `registerSW.js` e `manifest.webmanifest` sem cache, como no `nginx.conf`, senão o app instalado não recebe atualizações.

## Código

```text
src/domain   regras: gastos, meses, comparação, leitura das frases (sem React)
src/data     banco do celular (Dexie), sincronização e demonstração
src/api      o contrato entre o app e o servidor, e a comunidade fictícia
src/ui       telas e componentes
server       o servidor de sincronização (Node + SQLite)
```

Stack: React, Vite, TypeScript estrito, Tailwind CSS, vite-plugin-pwa, Dexie, Zod, Node 24 (`node:sqlite`) e Vitest.

## Fora do escopo: `integracao/`

A pasta [integracao/](integracao/) é um protótipo anterior (Apple Watch → iPhone → web) que ainda fala dos perfis antigos (operador, produtor, vacas). Não é usado pelo app, nem foi atualizado para o escopo atual. Pode ser removida ou adaptada para entregar frases ao endereço `#/anotar?frase=…`.
