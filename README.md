# LUME — Sua rotina acadêmica mais leve

Plataforma inteligente de organização acadêmica para estudantes e professores do SENAI.
Combate a procrastinação e previne o acúmulo de atividades, conectando estudantes e professores em um ambiente de organização compartilhada.

## Stack

- **Next.js 16** (App Router, React 19, TypeScript)
- **Tailwind CSS 4** (identidade visual azul-marinho, roxo, rosa e ciano)
- **PostgreSQL + Drizzle ORM**
- **lucide-react** (ícones minimalistas)

## Funcionalidades

- **Abertura e autenticação demonstrativa** com seleção de perfil (Estudante / Professor) e troca rápida de perfil dentro do app.
- **Painel do Estudante**: saudação, pendentes, próximas entregas, concluídas, progresso e alertas de prazos.
- **Calendário acadêmico integrado**: visão mensal e semanal, cores por disciplina, detalhes da atividade ao clicar.
- **Minhas Tarefas**: filtros, busca, ordenação, conclusão e progresso individual.
- **Planejamento Inteligente**: dividir trabalhos em etapas, organizar prioridades, agenda semanal com Pomodoro e configuração de lembretes.
- **Termômetro de Acúmulo**: concentração semanal de entregas (baixa/média/alta), alertas de períodos sobrecarregados e sugestões de organização — sem impor limites automáticos aos professores.
- **Painel do Professor**: calendário compartilhado da turma, prazos de outras disciplinas, semanas com concentração de entregas e cadastro/edição/exclusão de atividades.
- **Cadastro de Atividades**: nome, disciplina, descrição, turma, data de publicação e prazo, com consulta prévia aos prazos existentes antes de salvar.
- **Assistente LUME IA**: organiza semana, identifica prioridades e divide tarefas em etapas com motor local de regras; estrutura pronta para integração futura com IA de leitura de avisos acadêmicos autorizados, sempre com confirmação do usuário.
- **Central de Notificações**: entregas próximas, novas atividades, alteração de prazos, lembretes e alertas de concentração, com preferências de WhatsApp (integração futura).

## Como rodar localmente

### 1. Requisitos

- Node.js 20 ou superior
- PostgreSQL 14 ou superior rodando localmente

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar o banco

Crie um arquivo `.env` na raiz do projeto:

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
```

Crie o banco (se ainda não existir) e aplique o esquema:

```bash
createdb app_db
npx drizzle-kit push
```

### 4. Rodar em desenvolvimento

```bash
npm run dev
```

Abra http://localhost:3000

### 5. Build de produção

```bash
npm run build
npm run start
```

## Dados de demonstração

O banco é populado automaticamente na primeira chamada das APIs (`/api/activities`, `/api/plans`, `/api/reminders`, `/api/notifications`) com:

- 14 atividades distribuídas em várias semanas e nas turmas `2º Ano A` e `2º Ano B`
- 6 sessões de estudo planejadas
- 3 lembretes personalizados
- 3 notificações iniciais

Para resetar os dados de demonstração:

```sql
TRUNCATE TABLE activities, activity_steps, reminders, notifications RESTART IDENTITY;
```

## API

| Rota | Métodos | Descrição |
|---|---|---|
| `/api/activities` | GET, POST, PATCH, DELETE | Atividades (cadastro, edição de prazo, conclusão, exclusão) |
| `/api/steps` | GET, POST, PATCH, DELETE | Etapas das atividades (dividir trabalhos grandes) |
| `/api/plans` | GET, POST, PATCH, DELETE | Sessões do planejamento semanal |
| `/api/reminders` | GET, POST, PATCH, DELETE | Lembretes personalizados |
| `/api/notifications` | GET, POST, PATCH | Central de notificações |
| `/api/ai/status` | GET | Informa se há integração externa de IA configurada |
| `/api/health` | GET | Healthcheck |

## Variáveis de ambiente opcionais

- `OPENAI_API_KEY`, `GEMINI_API_KEY` ou `ANTHROPIC_API_KEY`: quando presentes, `/api/ai/status` passa a reportar `configured: true`, deixando o Assistente LUME IA pronto para a integração real.

## Estrutura

```
src/
  app/
    page.tsx                 # aplicação principal (landing, autenticação e painéis)
    layout.tsx, globals.css  # configuração visual e animações
    api/                     # rotas REST
  components/                # LandingAuth, ActivityFormModal, ActivityDetailModal,
                             # SmartPlanningView, ThermometerView, TeacherViews,
                             # LumeAssistantView, NotificationsDrawer, ui
  db/
    index.ts, schema.ts      # conexão e esquema Drizzle
  lib/
    data.ts                  # tipos, disciplinas, seeds e cálculos do Termômetro
    ai-assistant.ts          # arquitetura do Assistente LUME IA
```

---

LUME © 2026 — Sua rotina acadêmica mais leve.
