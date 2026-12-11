# 🤖 AI-HelpDesk

Sistema de **Help Desk desenvolvido em Java com Spring Boot e Spring AI**, integrado à API do **Google Gemini** para analisar chamados e sugerir níveis de prioridade com inteligência artificial.

## 🚀 Tecnologias utilizadas

- **Java 25** — linguagem de programação.
- **Spring Boot** — estrutura principal da aplicação.
- **Spring AI** — integração com modelos de inteligência artificial.
- **Google Gemini** — análise dos chamados e definição de prioridades.
- **Spring Data JPA** — persistência e gerenciamento de dados.
- **Hibernate** — implementação do ORM para mapeamento objeto-relacional.
- **PostgreSQL 17** — banco de dados relacional para armazenamento dos chamados.
- **H2** — banco em memória para o perfil de testes.
- **Docker e Docker Compose** — build e execução da aplicação e do banco em containers.
- **Maven** — gerenciamento de dependências e build.

## ⚙️ Funcionalidades

- Cadastro e gerenciamento de chamados.
- Persistência de dados com Spring Data JPA.
- Análise de chamados utilizando IA generativa.
- Classificação automática de prioridade com o Google Gemini.

## ▶️ Como executar

### Pré-requisitos

- Docker e Docker Compose
- Uma chave da API do Google Gemini

### Passo a passo

1. Clone o repositório:

```bash
git clone https://github.com/PedroPaulo-exe/Ai-HelpDesk.git
cd Ai-HelpDesk
```

2. Crie o arquivo `src/main/resources/application-dev.properties` com a configuração da sua chave do Google Gemini. Esse arquivo fica fora do Git para não expor a chave.

3. Suba a aplicação e o banco:

```bash
docker compose up --build
```

A API fica disponível em `http://localhost:8080` e o PostgreSQL na porta `5433`.

> Usuário e senha do banco podem ser definidos pelas variáveis `DB_USER` e `DB_PASSWORD`. Sem elas, o padrão é `postgres` / `admin123`.

## 🎯 Objetivo

Desenvolver uma aplicação de help desk que utilize inteligência artificial para auxiliar na triagem de chamados, otimizando a identificação de prioridades e tornando o processo de atendimento mais eficiente.
