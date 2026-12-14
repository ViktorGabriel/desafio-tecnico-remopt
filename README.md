# Mercadinho Online — Desafio Técnico (Estágio Desenvolvimento Web)

Mini mercado online com **catálogo de produtos**, **carrinho**, **finalização de compra atômica** e **histórico de compras**.

| Camada         | Tecnologias                                                       |
| -------------- | ----------------------------------------------------------------- |
| Backend        | Node.js 22, TypeScript, Express 5, Sequelize 6, Umzug (migrations) |
| Banco de dados | PostgreSQL 16                                                     |
| Frontend       | Next.js 16 (App Router), React 19, TypeScript, MUI 9              |
| Testes         | Jest + Supertest (integração contra PostgreSQL real)              |
| Infra          | Docker + Docker Compose                                           |

## Endereços de acesso

| Serviço  | URL                                                |
| -------- | -------------------------------------------------- |
| Frontend | [http://localhost:3000](http://localhost:3000)     |
| API      | [http://localhost:3001](http://localhost:3001)     |
| Health   | [http://localhost:3001/health](http://localhost:3001/health) |

> O PostgreSQL roda apenas na rede interna do Compose (a porta 5432 não é exposta no host, para não conflitar com um Postgres local).

---

## Como rodar

Pré-requisito: **Docker** com o plugin **Docker Compose**. Não é necessário `npm install` local nem criar o banco manualmente.

```bash
docker compose up --build
```

O que acontece na subida:

1. O `db` (PostgreSQL) sobe com **healthcheck** (`pg_isready`).
2. O `backend` só inicia quando o banco está saudável (`depends_on: condition: service_healthy`). Ao iniciar ele:
   - aplica as **migrations** pendentes (cria as tabelas `products`, `orders`, `order_items`);
   - executa o **seed idempotente** com 12 produtos (estoques variados e 1 produto com estoque 0);
   - sobe a API na porta **3001**.
3. O `frontend` sobe quando o backend responde ao healthcheck, na porta **3000**.

Para parar: `docker compose down` (mantém os dados) ou `docker compose down -v` (apaga o volume do banco).

### Rodando os testes automatizados (dentro do Docker)

Com os containers no ar:

```bash
docker compose exec backend npm test
```

Os testes usam um banco **separado** (`mercado_test`), criado automaticamente pelo `globalSetup` do Jest. O banco da aplicação nunca é tocado pelos testes: há uma trava que recusa qualquer nome de banco que não termine em `_test`.

### URL da API no frontend / portas encaminhadas (Codespaces)

O navegador chama a API pela variável `NEXT_PUBLIC_API_URL`, embutida no bundle no build. O padrão é `http://localhost:3001`. O frontend escolhe o caminho sozinho:

| Como a página foi aberta                                       | Para onde o navegador envia as chamadas                    |
| -------------------------------------------------------------- | ---------------------------------------------------------- |
| `http://localhost:3000`                                        | direto para `http://localhost:3001`                        |
| Outro endereço (Codespaces, túnel, IP da rede, VM remota)      | proxy interno `/api/*` do próprio frontend (porta 3000)    |

O proxy `/api/*` é um Route Handler do Next.js que repassa as requisições ao backend pela rede do Docker (`INTERNAL_API_URL=http://backend:3001`). Assim, em portas encaminhadas, o navegador só precisa alcançar a porta 3000, sem problemas de `localhost` ou de conteúdo misto HTTP/HTTPS.

Para forçar sempre o proxy, suba com a variável vazia (`NEXT_PUBLIC_API_URL= docker compose up --build`). Para apontar para outra API, defina a URL completa.

### Desenvolvimento sem Docker (opcional)

```bash
# backend (precisa de um PostgreSQL acessível; veja variáveis DB_* em backend/src/config/env.ts)
cd backend && npm install && npm run dev

# frontend
cd frontend && npm install && npm run dev
```

---

## Funcionalidades

- **Catálogo**: nome, preço em BRL (`R$ 27,90`) e quantidade disponível. Produto com estoque 0 aparece como **"Esgotado"**, com o botão de adicionar desabilitado. A busca por nome ignora acentos e maiúsculas.
- **Carrinho** (somente no frontend): adicionar escolhendo a quantidade, alterar quantidade, remover item, subtotal por item e total geral. O incremento é bloqueado no limite do estoque, tanto no catálogo quanto no carrinho.
- **Finalizar compra**: envia apenas `{ items: [{ productId, quantity }] }`.
  - **Sucesso**: esvazia o carrinho, mostra alerta de confirmação e recarrega produtos/estoque e histórico.
  - **Erro**: mostra um alerta com a mensagem retornada pela API (ex.: qual produto está sem estoque) e recarrega o estoque.
- **Histórico de compras** (aba "Minhas compras"): data/hora, valor total e itens (nome, quantidade, preço unitário e subtotal).

---

## Documentação da API

Base URL: `http://localhost:3001`. Todas as respostas são JSON. Os erros seguem o formato:

```json
{ "error": "mensagem legível", "details": { "...": "opcional" } }
```

Valores monetários são retornados em **centavos inteiros** (`priceCents`, `totalCents`...) e, por conveniência, também como string decimal (`price: "27.90"`), gerada sem ponto flutuante.

### `GET /health`

Verificação de saúde (usada pelo healthcheck do Compose).

```json
{ "status": "ok" }
```

### `GET /products`

Lista os produtos em ordem alfabética.

| Query param | Obrigatório | Descrição                                  |
| ----------- | ----------- | ------------------------------------------ |
| `search`    | não         | Filtra pelo nome (contém, case-insensitive) |

**Resposta `200`**

```json
[
  {
    "id": 1,
    "sku": "ARROZ-5KG",
    "name": "Arroz Branco Tipo 1 5kg",
    "priceCents": 2790,
    "price": "27.90",
    "stock": 25,
    "available": true
  },
  {
    "id": 9,
    "sku": "CHOCOLATE-90G",
    "name": "Chocolate ao Leite 90g",
    "priceCents": 699,
    "price": "6.99",
    "stock": 0,
    "available": false
  }
]
```

### `POST /orders`

Finaliza uma compra. **Somente `productId` e `quantity` são considerados.** Qualquer preço enviado pelo cliente é ignorado: o valor é sempre calculado com o preço do banco. Itens repetidos do mesmo produto são somados.

**Payload**

```json
{
  "items": [
    { "productId": 11, "quantity": 1 },
    { "productId": 12, "quantity": 1 }
  ]
}
```

**Resposta `201 Created`**

```json
{
  "id": 1,
  "createdAt": "2026-12-14T14:32:30.404Z",
  "totalCents": 30,
  "total": "0.30",
  "items": [
    {
      "id": 1,
      "productId": 11,
      "productName": "Bala de Hortelã (unidade)",
      "quantity": 1,
      "unitPriceCents": 10,
      "unitPrice": "0.10",
      "subtotalCents": 10,
      "subtotal": "0.10"
    },
    {
      "id": 2,
      "productId": 12,
      "productName": "Chiclete de Menta (unidade)",
      "quantity": 1,
      "unitPriceCents": 20,
      "unitPrice": "0.20",
      "subtotalCents": 20,
      "subtotal": "0.20"
    }
  ]
}
```

**Erros**

| Status | Quando                                                                 | Exemplo de `error`                                                                 |
| ------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `400`  | Corpo sem `items`, `items` não é lista ou JSON malformado              | `O corpo da requisição deve conter o campo "items".`                                |
| `400`  | Carrinho vazio (`items: []`)                                           | `O carrinho está vazio. Adicione ao menos um produto.`                             |
| `400`  | Quantidade `<= 0`                                                      | `Item na posição 0: a quantidade deve ser maior que zero (recebido: 0).`           |
| `400`  | Quantidade não inteira / `productId` inválido                          | `Item na posição 0: "quantity" deve ser um número inteiro.`                        |
| `404`  | `productId` inexistente                                                | `Produto com id 999 não encontrado.` (`details.missingProductIds`)                 |
| `409`  | Estoque insuficiente (nada é gravado)                                  | `Estoque insuficiente para o produto "Feijão Carioca 1kg": solicitado 3, disponível 2.` |

Exemplo de `409`:

```json
{
  "error": "Estoque insuficiente para o produto \"Chocolate ao Leite 90g\": solicitado 1, disponível 0.",
  "details": { "productId": 9, "productName": "Chocolate ao Leite 90g", "requested": 1, "available": 0 }
}
```

### `GET /orders`

Histórico de compras, da mais recente para a mais antiga. Cada pedido tem o mesmo formato da resposta do `POST /orders`.

**Resposta `200`**

```json
[
  {
    "id": 2,
    "createdAt": "2026-12-14T14:34:10.120Z",
    "totalCents": 17550,
    "total": "175.50",
    "items": [
      { "id": 3, "productId": 1, "productName": "Arroz Branco Tipo 1 5kg", "quantity": 2, "unitPriceCents": 2790, "unitPrice": "27.90", "subtotalCents": 5580, "subtotal": "55.80" },
      { "id": 4, "productId": 8, "productName": "Azeite de Oliva Extra Virgem 500ml", "quantity": 3, "unitPriceCents": 3990, "unitPrice": "39.90", "subtotalCents": 11970, "subtotal": "119.70" }
    ]
  }
]
```

---

## Estrutura do projeto

```
.
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── src/
│   │   ├── app.ts                  # criação do app Express (usado pelo server e pelos testes)
│   │   ├── server.ts               # bootstrap: migrations + seed + listen
│   │   ├── config/                 # env e conexão Sequelize
│   │   ├── database/               # migrations (Umzug), migrator, seed idempotente
│   │   ├── models/                 # Product, Order, OrderItem + associações
│   │   ├── services/               # regras de negócio (checkout atômico, listagens)
│   │   ├── routes/                 # /products, /orders
│   │   ├── middlewares/            # tratamento de erros padronizado
│   │   └── utils/                  # erros HTTP, formatação de centavos
│   └── tests/                      # Jest + Supertest (integração)
└── frontend/
    ├── Dockerfile
    └── src/
        ├── app/                    # layout, página principal e proxy /api/[...path]
        ├── components/             # catálogo, linha de produto, carrinho, histórico
        ├── hooks/useCart.ts        # estado do carrinho (limite de estoque, totais em centavos)
        └── lib/                    # cliente da API e formatação BRL
```

### Modelo de dados

```
products (id, sku UNIQUE, name, price_cents INTEGER, stock INTEGER CHECK >= 0, created_at, updated_at)
orders (id, total_cents INTEGER, created_at, updated_at)
order_items (id, order_id → orders, product_id → products, quantity INTEGER CHECK > 0, unit_price_cents INTEGER, ...)
```

---

## Decisões técnicas

### 1. Dinheiro em centavos inteiros

Preços e totais são armazenados como `INTEGER` em centavos (`price_cents`, `total_cents`, `unit_price_cents`) e **todas as contas são feitas com inteiros**, no backend e no carrinho do frontend. Em ponto flutuante, `0.1 + 0.2 === 0.30000000000000004`; em centavos, `10 + 20 === 30`, exato. A conversão para reais acontece apenas na **exibição** (`Intl.NumberFormat('pt-BR', { currency: 'BRL' })` no frontend e uma função que monta `"0.30"` por divisão inteira no backend). Há um teste cobrindo exatamente o caso R$ 0,10 + R$ 0,20 = R$ 0,30.

### 2. Checkout atômico com `SELECT ... FOR UPDATE`

O `POST /orders` roda dentro de uma **transação gerenciada do Sequelize** (`sequelize.transaction(async (t) => ...)`):

1. Busca todos os produtos do carrinho com `lock: t.LOCK.UPDATE` (gera `SELECT ... FOR UPDATE`), **ordenados por id**. A ordem fixa evita deadlock entre duas compras que envolvam os mesmos produtos em ordens diferentes.
2. Valida a existência e o estoque de **todos** os itens antes de gravar qualquer coisa.
3. Calcula o total com o preço **do banco**, cria o pedido e os itens (com o preço unitário do momento da compra) e decrementa o estoque.
4. Qualquer erro lançado dentro do callback faz **rollback automático**: nenhum pedido gravado e nenhum estoque alterado ("tudo ou nada").

O lock pessimista é o que impede o estoque negativo em concorrência. Sem ele, duas requisições simultâneas poderiam ler `stock = 1`, ambas validar com sucesso e ambas decrementar. Com o `FOR UPDATE`, a segunda transação espera a primeira terminar e então lê o estoque já atualizado. Como defesa extra, o banco tem `CHECK (stock >= 0)`.

Esse comportamento é coberto por um teste de concorrência: 6 requisições simultâneas tentam comprar um produto com 2 unidades, e exatamente 2 são aceitas (`201`) e 4 recusadas (`409`). Durante o desenvolvimento, o teste foi rodado também **sem** o lock e falhou, o que confirma que ele detecta o problema.

### 3. Migrations + seed idempotente na inicialização

- As tabelas são criadas por **migrations versionadas** (Umzug + `SequelizeStorage`, tabela `sequelize_meta`) em vez de `sequelize.sync()`. Isso dá controle explícito do schema (constraints `CHECK`, FKs e índices) e permite evoluir o banco com segurança. As migrations são registradas em código (sem glob) para funcionar igual com `ts-jest` e com o JS compilado.
- O seed usa `bulkCreate(..., { ignoreDuplicates: true })`, que vira `INSERT ... ON CONFLICT DO NOTHING` sobre o `sku` único. Reiniciar o container **não duplica** produtos e **não reseta** o estoque já alterado por compras. Há teste para isso.
- O backend tenta conectar ao banco com retentativas, além do `depends_on: service_healthy`.

### 4. Outras decisões

- **Nunca confiar no frontend**: o payload do checkout é validado manualmente (inteiros positivos), e campos extras como preço são ignorados.
- **Status HTTP claros**: `400` para dados inválidos, `404` para produto inexistente, `409 Conflict` para estoque insuficiente, sempre com `{ error }` legível e `details` estruturado quando útil.
- **`createApp()` separado do `server.ts`**: os testes usam o app Express diretamente com Supertest, sem abrir porta.
- **Testes contra PostgreSQL real** (e não SQLite/mocks): locks de linha e constraints só podem ser validados de verdade no mesmo banco de produção.
- **Imagem do backend com devDependencies**, para permitir `docker compose exec backend npm test`. Em produção real, um build multi-stage separaria a imagem de runtime da de testes.
- **Proxy `/api` no Next.js**: usado automaticamente quando a página não é aberta em `localhost` (ex.: Codespaces), em que `localhost:3001` não é acessível pelo navegador.
- **Healthcheck do backend com Node e `127.0.0.1`**: em hosts com IPv6, `localhost` pode resolver para `::1`. O servidor escuta em IPv4 e IPv6, e o healthcheck não depende do `wget` do busybox.

---

## O que ficou faltando / melhorias futuras

- Autenticação de usuários e histórico de compras por cliente (hoje o histórico é global).
- Persistir o carrinho no `localStorage` para sobreviver a um recarregamento da página.
- Paginação e busca no servidor no catálogo (o endpoint já aceita `?search=`, mas o frontend filtra localmente porque o catálogo é pequeno).
- Chave de idempotência no `POST /orders` para evitar compra duplicada em caso de reenvio por falha de rede.
- Testes automatizados do frontend (React Testing Library) e E2E (Playwright) no CI.
- Pipeline de CI (GitHub Actions) rodando lint, typecheck e testes.
- CRUD administrativo de produtos e reposição de estoque.
- Imagem de produção do backend sem devDependencies (multi-stage) e um serviço de testes dedicado.
- Logs estruturados (pino) e documentação OpenAPI/Swagger.

---

## Uso de IA

Este projeto foi desenvolvido com o auxílio de um assistente de IA (Claude, via Claude Code), usado como par de programação. Por transparência:

**Onde a IA ajudou**

- **Estruturação inicial**: organização das pastas, separação em camadas (routes → services → models) e configuração do TypeScript.
- **Boilerplate de infraestrutura**: `Dockerfile`s, `docker-compose.yml` (healthcheck, `depends_on`), configuração do Jest/ts-jest.
- **Boilerplate de UI com MUI**: integração do MUI com o App Router do Next.js, tema e componentes de layout.
- **Casos de teste**: sugestão e escrita dos cenários de integração (sucesso, rollback por falta de estoque, validações, concorrência e idempotência do seed).
- **Redação** deste README.

**Como o funcionamento foi validado**

- **Testes automatizados de integração** (21 testes, Jest + Supertest contra PostgreSQL real) rodando **dentro do container**, com `docker compose exec backend npm test`, todos passando.
- **Teste negativo do lock**: o lock `FOR UPDATE` foi removido temporariamente para confirmar que o teste de concorrência falha sem ele, e depois restaurado.
- **Validação ponta a ponta via Docker**: `docker compose up` com banco zerado, conferência dos logs de migration/seed, chamadas reais com `curl` aos endpoints (incluindo o caso 0,10 + 0,20 = 0,30 e os erros 400/409), reinício do backend para confirmar que o seed não duplica dados, e navegação automatizada no frontend com Playwright (adicionar ao carrinho, limite de estoque, produto esgotado, busca, finalizar compra e histórico), conferida por screenshots.
- **Checagem de tipos e build**: `tsc --noEmit` no backend e no frontend e `next build` sem erros.

Todo o código gerado foi revisado, executado e ajustado manualmente. Um exemplo de ajuste: a migração para a API do MUI 9, que removeu as *system props* do `Stack` e o `TabIndicatorProps`.
