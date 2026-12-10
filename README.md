<img src="public/logo.svg" alt="Leite Contado" height="72">

Gestão de custos para pequenos produtores de leite do Piauí (até 100 L por dia).

O produtor não preenche aplicativo. Por isso o dado nasce no tanque comunitário, onde o leite já é entregue e anotado todo dia. O produtor só fala (os gastos, uma meta, uma dúvida) e recebe o **boletim do leite** a cada pagamento.

> MVP de demonstração. A associação, os produtores, as vacas e os números são **fictícios**.

## Como rodar

Precisa só do Docker. Não precisa de Node.

### No notebook

```bash
make up
```

Abra <http://localhost:8080>. Sem `make`: `docker compose up -d --build`.

### No celular

```bash
make tunnel
```

Abra no celular o endereço `https://….trycloudflare.com` que aparecer. Ele pode levar um ou dois minutos para começar a abrir.

- O microfone e o modo off-line **não funcionam** pelo IP da rede local (`http://192.168…`) nem com certificado autoassinado. Use `localhost` ou o endereço do túnel.
- O endereço do túnel é público: quem tiver o link abre o app. Desligue com `make down`.
- Cada túnel novo tem um endereço novo, que começa com os dados de demonstração.

### Atalhos

| Comando | O que faz |
| --- | --- |
| `make up` | Sobe o app em <http://localhost:8080> |
| `make dev` | Modo de desenvolvimento com atualização automática, em <http://localhost:5173> |
| `make test` | Checa tipos, roda o lint e os testes dentro do contêiner |
| `make tunnel` | Sobe o app e gera o endereço HTTPS público |
| `make down` | Desliga tudo |

## Roteiro de demonstração (3 minutos)

**Antes de começar**

1. Abra o app e toque em **Reiniciar demonstração**. Os dados se ajustam à data de hoje.
2. Toque uma vez no microfone e permita o acesso. Se o ambiente for barulhento, use o campo de texto.

**0:00 – O problema (tela inicial)**

> “O produtor não preenche aplicativo. O leite já é anotado no tanque, então o dado nasce lá.”

**0:20 – Operador do tanque**

1. Toque em **Operador do tanque** e em **Falar a entrega**.
2. Diga: “José entregou 42 litros”.
3. Confira e toque em **Salvar entrega**. A entrega aparece em *Entregas de hoje*.

**0:55 – Produtor**

1. Volte, toque em **Produtor** e em **José Bento**.
2. Toque em **Falar um gasto** e diga: “quero que sobre 400 reais”. Confira e toque em **Salvar meta**.
3. Toque de novo e diga: “comprei 5 sacos de ração por 600 reais”.
4. Mostre a tela de confirmação, que pode ser corrigida, e toque em **Salvar gasto**.
5. O app avisa que o saco saiu a R$ 120,00 e da última vez foi R$ 90,00. Toque em **Ouvir a resposta**.

**1:30 – Boletim do leite**

1. Toque em **Ver meu boletim do leite**. Ele abre na última quinzena fechada.
2. Mostre: 420 L, R$ 1.050,00 a receber, R$ 780,00 de gastos, custo de R$ 1,86 por litro, sinal verde, a meta (faltaram R$ 130,00) e a dica.
3. Toque em **Ouvir o boletim**.
4. No fim do boletim, toque em **Ficha impressa** e mostre que sai em A5 ou A4 para o mural do tanque.
5. O gasto que você acabou de falar entra na quinzena atual. Para mostrar, troque a opção em **Quinzena**.

**2:15 – Quando o sinal é vermelho**

Volte até a lista de produtores, abra **Francisca Lima** e o boletim. Está faltando dinheiro, e a dica diz que a ração está muito acima da média dos vizinhos e sugere compra em grupo.

**2:35 – Associação**

Volte ao início e toque em **Associação**. Mostre os 3.450 L, os 8 produtores, a sobra média, o semáforo sem nomes e **Baixar planilha (CSV)**.

**2:50 – Sem internet**

Ative o modo avião e recarregue. Tudo continua funcionando, menos o microfone.

**Se sobrar tempo**, na tela do José Bento, fale ou escreva:

- “e se o leite cair 20 centavos?”: sobrariam R$ 186,00 em vez de R$ 270,00, sem anotar nada.
- “gastei 600 reais de ração e 80 de combustível”: dois gastos, conferidos um de cada vez.
- “vou pagar o veterinário amanhã, 150 reais”: o app entende que ainda não foi pago e não anota.

Nos últimos dias da quinzena, a mesma tela lembra o que foi anotado na quinzena anterior e ainda não nesta.

**Ainda sobrando tempo:** em *Produtor → José Bento → Dia de controle das vacas*, escolha o dia já anotado. O app aponta que a Mimosa deu 3 L e come a mesma ração das outras. Em *Operador do tanque*, **Fechar quinzena** gera os boletins da quinzena atual.

## O que é real e o que é simulado

### Funciona de verdade

- Anotação de entregas e gastos, guardada no próprio aparelho (IndexedDB).
- Cálculo de receita, custo por litro, sobra, semáforo, dica e média dos vizinhos.
- Leitura das frases por regras, sem inteligência artificial. Ela separa gasto de pergunta, meta, simulação e compra que ainda não foi feita.
- Aviso quando o preço do mesmo item mudou, meta por produtor, simulação e lembrete antes do fechamento.
- Respostas na tela e lidas em voz alta.
- Foto da nota anexada e guardada.
- Boletim lido em voz alta, ficha para impressão e planilha CSV.
- Instalação como aplicativo e funcionamento sem internet.

### Depende do navegador

- **Reconhecimento de voz:** usa o recurso do próprio navegador (Web Speech API, `pt-BR`). Precisa de internet. No Chrome, o áudio é processado pelo serviço de voz do navegador. Há navegadores sem esse recurso, como o Firefox; neles, use o campo de texto.
- **Voz que lê o boletim:** usa as vozes instaladas no aparelho. Sem uma voz em português, a leitura sai com sotaque de outra língua.

### Simulado ou ainda não existe

- Dados fictícios de demonstração.
- A leitura por regras pode errar em frases que ela não prevê. Por isso todo gasto e toda meta passam pela tela de confirmação.
- A comparação de preço não sabe o peso do saco nem o fornecedor.
- A simulação cobre o preço do leite e um gasto a mais ou a menos, não parcelas.
- É uma meta por produtor, sem histórico das metas anteriores.
- Não há servidor nem sincronização: **os três perfis precisam usar o mesmo aparelho e navegador**. O que o operador anota num celular não aparece em outro.
- Não há login nem senha. Quem está com o aparelho vê todos os perfis.
- O boletim aparece só na tela e na ficha: **não é enviado** pelo WhatsApp nem por outro meio.
- Não há leitura automática da foto (OCR).
- Não há cadastro de novos produtores: são os 8 da demonstração.
- Erros ficam registrados só no aparelho (tabela `errorLogs`). Não há serviço de monitoramento externo.

## Regras de cálculo

| Item | Regra |
| --- | --- |
| Receita | litros × preço do litro (padrão R$ 2,50) |
| Custo por litro | gastos da quinzena ÷ litros |
| Sobra por litro | preço − custo por litro |
| Semáforo | verde se a sobra for pelo menos 20% do preço; amarelo de 0% a 20%; vermelho se negativa |
| Sem gastos anotados | não há custo nem semáforo, para não mostrar um verde falso |
| Aviso de preço | mesmo item e mesma unidade, com 10% ou mais de diferença no preço de cada um em relação à compra anterior do produtor |
| Meta | sobra da quinzena (receita − gastos) ou custo por litro; a quinzena aberta é mostrada, mas não julgada |
| Meta falada “por mês” | vira a metade, porque o app conta por quinzena |
| Simulação | refaz a conta da última quinzena fechada, sem gravar nada |
| Lembrete | nos 5 últimos dias da quinzena e depois, até o fechamento: tipos de gasto da quinzena anterior que ainda faltam |
| Média dos vizinhos | ração por litro dos outros produtores; só aparece com pelo menos 3 |
| Custo médio da associação | soma dos gastos ÷ soma dos litros de quem anotou gastos |

Preço e limites do semáforo mudam em *Associação → Ajustes*. Uma quinzena fechada mantém o preço do dia do fechamento.

A dica é sempre uma só, nesta ordem: ração mais de 15% acima dos vizinhos, sobra negativa, verde, amarelo.

A planilha de fechamento leva nome, litros e valor a pagar. Os gastos de cada produtor não vão nela.

## Como publicar

O app é um site estático e precisa de **HTTPS** na raiz de um domínio (não numa subpasta).

**Num servidor com Docker:** rode `docker compose up -d --build` e coloque na frente um proxy com certificado válido (Caddy ou Nginx, por exemplo) apontando para a porta 8080.

**Numa hospedagem de arquivos estáticos:** gere os arquivos e envie a pasta `dist`:

```bash
docker compose up -d --build app
docker compose cp app:/usr/share/nginx/html ./dist
```

Na hospedagem, configure `index.html`, `sw.js`, `registerSW.js` e `manifest.webmanifest` sem cache, como em [nginx.conf](nginx.conf). Senão o app instalado não recebe atualizações.

## Código

```text
src/domain   cálculos e leitura das frases, sem React
src/data     banco local (Dexie) e dados de demonstração
src/ui       telas e componentes
```

Stack: React, Vite, TypeScript estrito, Tailwind CSS, vite-plugin-pwa, Dexie e Vitest.
