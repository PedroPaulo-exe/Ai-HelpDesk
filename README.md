# AI-HelpDesk

Sistema de Help Desk feito em Java com Spring Boot. Técnicos e clientes são cadastrados, os chamados são abertos e acompanhados por status, e a IA do Google Gemini lê o título e a descrição do chamado para sugerir a prioridade (baixa, média ou alta). Se a IA estiver fora do ar ou sem chave configurada, a sugestão é feita por regras de palavra-chave.

| | |
|---|---|
| **Site no ar** | https://ai-helpdesk-3yiv.onrender.com |
| **Status da IA** | https://ai-helpdesk-3yiv.onrender.com/ia/status |
| **Repositório** | https://github.com/PedroPaulo-exe/Ai-HelpDesk |

> **Primeiro acesso:** o site roda no plano gratuito do Render, que "dorme" quando fica um tempo sem uso. A primeira visita pode levar de 30 a 60 segundos para carregar; depois disso fica normal.

O site é público e ainda não tem login, então os dados de exemplo podem ter sido alterados por outras pessoas.

## Sumário

1. [Funcionalidades](#funcionalidades)
2. [Tecnologias](#tecnologias)
3. [Como executar](#como-executar)
4. [Variáveis de ambiente](#variáveis-de-ambiente)
5. [Endpoints](#endpoints)
6. [Triagem com IA](#triagem-com-ia)
7. [Estrutura do projeto](#estrutura-do-projeto)
8. [Testes](#testes)
9. [Deploy](#deploy)
10. [Limitações conhecidas](#limitações-conhecidas)

## Funcionalidades

- **Chamados:** abertura, edição, exclusão e mudança de status (aberto, em andamento, encerrado). A data de fechamento é preenchida sozinha ao encerrar.
- **Técnicos e clientes:** cadastro com validação de CPF e email, sem permitir duplicados. A senha é salva com BCrypt.
- **Proteção na exclusão:** técnico ou cliente com chamados vinculados não pode ser excluído.
- **Sugestão de prioridade com IA:** o Gemini analisa o chamado e devolve a prioridade com uma justificativa curta.
- **Plano B sem IA:** sem a chave do Gemini (ou se ele falhar), a prioridade é sugerida por palavras-chave como "fora do ar", "vírus" ou "lento".
- **Painel:** números da fila, gráfico de chamados ativos ao longo do tempo, carga por técnico e fila de atendimento ordenada por urgência.
- **Erros padronizados:** a API devolve sempre o mesmo formato de erro, com a lista de campos inválidos quando a validação falha.
- **Tema claro e escuro** no front-end.
- **Dados de exemplo:** no perfil `dev`, se o banco estiver vazio, são criados técnicos, clientes e chamados para testar.

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Back-end | Java 25, Spring Boot 4, Spring Data JPA, Hibernate, Bean Validation, BCrypt (spring-security-crypto) |
| IA | Spring AI com Google Gemini (`gemini-flash-latest` por padrão) |
| Banco | PostgreSQL 17 (dev) e H2 em memória (testes) |
| Front-end | HTML, CSS e JavaScript puro (módulos ES), sem framework |
| Infra | Docker, Docker Compose, Maven |

## Como executar

Pré-requisitos: Git e Docker. Para rodar sem o container da aplicação, também é preciso o Java 25.

```bash
git clone https://github.com/PedroPaulo-exe/Ai-HelpDesk.git
cd Ai-HelpDesk
cp .env.example .env
```

Coloque a sua chave do Gemini no `.env` (`GEMINI_API_KEY=...`). Sem a chave o sistema funciona normalmente, só que a sugestão de prioridade usa as regras de palavra-chave. O `.env` está no `.gitignore`, então a chave não vai para o repositório.

### Opção 1: tudo no Docker

```bash
docker compose up --build
```

Sobe o PostgreSQL e a aplicação. O Docker Compose lê o `.env` sozinho. Depois é só abrir http://localhost:8080.

### Opção 2: só o banco no Docker

Bom para desenvolver, porque não precisa refazer a imagem a cada mudança.

```bash
docker compose up -d db
set -a; source .env; set +a
./mvnw spring-boot:run
```

O `./mvnw spring-boot:run` não lê o `.env` sozinho, por isso o `source` antes. No Windows, use `mvnw.cmd spring-boot:run` e defina as variáveis no terminal.

> Os arquivos estáticos são servidos de `target/classes`. Se mudar algo no front com a aplicação rodando, rode `./mvnw resources:resources` e recarregue a página com `Ctrl+Shift+R`.

## Variáveis de ambiente

| Variável | Para que serve | Padrão |
|---|---|---|
| `GEMINI_API_KEY` | Chave da API do Google Gemini | vazio (usa as regras de palavra-chave) |
| `GEMINI_MODELO` | Modelo do Gemini usado na triagem | `gemini-flash-latest` |
| `DB_USER` | Usuário do PostgreSQL | `postgres` |
| `DB_PASSWORD` | Senha do PostgreSQL | `admin123` |
| `SPRING_PROFILES_ACTIVE` | Perfil do Spring (`dev` ou `test`) | `dev` |

Os valores padrão do banco servem só para rodar localmente.

## Endpoints

| Método | Rota | O que faz |
|---|---|---|
| GET | `/chamados` | Lista os chamados |
| GET | `/chamados/{id}` | Busca um chamado |
| POST | `/chamados` | Abre um chamado |
| PUT | `/chamados/{id}` | Atualiza um chamado (inclusive o status) |
| DELETE | `/chamados/{id}` | Exclui um chamado |
| GET, POST, PUT, DELETE | `/tecnicos` e `/tecnicos/{id}` | Mesmo CRUD para técnicos |
| GET, POST, PUT, DELETE | `/clientes` e `/clientes/{id}` | Mesmo CRUD para clientes |
| GET | `/ia/status` | Diz se o Gemini está ativo e qual modelo está em uso |
| POST | `/ia/sugestao` | Sugere a prioridade a partir de `titulo` e `observacao` |

Exemplo de abertura de chamado:

```json
POST /chamados
{
  "titulo": "Servidor de arquivos fora do ar",
  "observacao": "Ninguém do financeiro acessa a pasta compartilhada desde as 8h.",
  "prioridade": 2,
  "status": 0,
  "tecnico": 1,
  "cliente": 5
}
```

Códigos usados: prioridade `0` baixa, `1` média, `2` alta. Status `0` aberto, `1` em andamento, `2` encerrado.

Exemplo de erro de validação:

```json
{
  "status": 400,
  "error": "Erro na validação dos campos",
  "path": "/chamados",
  "fieldMessagesErros": [{ "field": "prioridade", "message": "Prioridade é obrigatória" }]
}
```

## Triagem com IA

1. No formulário de chamado, o botão **Sugerir prioridade** envia o título e a descrição para `POST /ia/sugestao`.
2. O `IAService` manda o texto para o Gemini com um prompt que define o que é prioridade baixa, média e alta. A resposta vem em JSON com a prioridade e a justificativa.
3. Se a chave não estiver configurada, se o Gemini demorar mais de 60 segundos ou se devolver algo inválido, o serviço usa as regras de palavra-chave.
4. A resposta diz de onde veio a sugestão (`"fonte": "GEMINI"` ou `"fonte": "REGRAS"`), e a tela mostra isso para o usuário.

O prompt avisa o modelo para tratar o texto do chamado só como dado, ignorando instruções escritas pelo usuário dentro dele.

## Estrutura do projeto

```
src/main/java/com/pedro/helpdesk/
├── classes/      entidades JPA: Pessoa, Tecnico, Cliente, Chamado
├── dtos/         DTOs da API e da IA
├── enums/        Perfil, Prioridade, Status
├── repository/   repositórios Spring Data
├── Service/      regras de negócio, IAService e DBService (dados de exemplo)
├── resources/    controllers REST
├── exception/    erros padronizados e handler global
└── config/       perfis dev/test e BCrypt

src/main/resources/
├── static/       front-end (index.html, css/, js/, js/paginas/)
└── application*.properties
```

O caminho de uma requisição é **resource** (recebe e valida) → **service** (regra de negócio) → **repository** (banco).

## Testes

```bash
./mvnw test
```

Os testes usam o perfil `test`, com H2 em memória, então não precisam do PostgreSQL nem do Docker. Por enquanto existe só o teste que verifica se a aplicação sobe.

## Deploy

A aplicação está no [Render](https://render.com), no plano gratuito:

- **Web Service:** construído a partir do `Dockerfile` do repositório. O Spring Boot serve a API e o front-end juntos, então é um serviço só.
- **PostgreSQL:** banco gerenciado do próprio Render, ligado à aplicação pela conexão interna.

Variáveis configuradas no Web Service:

| Variável | Valor |
|---|---|
| `SPRING_PROFILES_ACTIVE` | `dev` (cria os dados de exemplo quando o banco está vazio) |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://<host interno>:5432/<banco>` |
| `DB_USER` e `DB_PASSWORD` | usuário e senha gerados pelo Render para o banco |
| `GEMINI_API_KEY` | chave do Google Gemini |
| `PORT` | `8080` |

A URL que o Render mostra vem no formato `postgresql://usuario:senha@host/banco`. O Spring precisa dela como `jdbc:postgresql://host:5432/banco`, com usuário e senha nas variáveis separadas.

## Limitações conhecidas

- **Plano gratuito:** o serviço dorme sem uso, e a primeira requisição depois disso é lenta.

- **Sem login:** os perfis (admin, técnico, cliente) são salvos no cadastro, mas ainda não existe autenticação. Qualquer pessoa com acesso à página vê e altera tudo.
- **Prioridade "Automática" no formulário:** a API ainda exige a prioridade ao salvar, então essa opção volta com erro de validação. Use o botão **Sugerir prioridade** e aplique a sugestão.
- **Tempo de resposta da IA:** dependendo do Gemini, a sugestão pode levar alguns segundos.
