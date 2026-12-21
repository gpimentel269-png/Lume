# LUME — Sua rotina acadêmica mais leve

Plataforma inteligente de organização acadêmica para estudantes e professores do SENAI.
Combate a procrastinação e previne o acúmulo de atividades, conectando estudantes e professores em um ambiente de organização compartilhada.

**🚀 Site publicado no GitHub Pages (hospedagem pública):** a cada push na `main`, o GitHub Actions gera o build estático e publica automaticamente em `https://<seu-usuario>.github.io/Lume/`.

## Stack

- **Next.js 16** (App Router, React 19, TypeScript) em modo **site 100% estático** (`output: "export"`)
- **Tailwind CSS 4** (identidade visual azul-marinho, roxo, rosa e ciano)
- **Sem servidor próprio**: os dados vivem no navegador (localStorage) — a hospedagem pública do GitHub Pages atende a tudo
- **lucide-react** (ícones minimalistas) + **qrcode.react** (QR Code de acesso)

## Funcionalidades

- **Abertura e autenticação demonstrativa** com seleção de perfil (Estudante / Professor) e troca rápida de perfil dentro do app.
- **Painel do Estudante**: saudação, pendentes, próximas entregas, concluídas, progresso e alertas de prazos.
- **Calendário acadêmico integrado**: visão mensal e semanal, cores por disciplina, detalhes da atividade ao clicar.
- **Minhas Tarefas**: filtros, busca, ordenação, conclusão e progresso individual.
- **Planejamento Inteligente**: dividir trabalhos em etapas, organizar prioridades, agenda semanal com Pomodoro e configuração de lembretes.
- **Termômetro de Acúmulo**: concentração semanal de entregas (baixa/média/alta), alertas de períodos sobrecarregados e sugestões de organização — sem impor limites automáticos aos professores.
- **Painel do Professor**: calendário compartilhado da turma, prazos de outras disciplinas, semanas com concentração de entregas e cadastro/edição/exclusão de atividades.
- **Cadastro de Atividades**: nome, disciplina, descrição, turma, data de publicação e prazo, com consulta prévia aos prazos existentes antes de salvar.
- **Assistente LUME IA**: organiza semana, identifica prioridades e divide tarefas em etapas com motor local de regras (roda 100% no navegador, sem servidor).
- **Central de Notificações**: entregas próximas, novas atividades, alteração de prazos, lembretes e alertas de concentração, com preferências de WhatsApp (integração futura).
- **Funciona no celular**: layout responsivo com navegação inferior, botão flutuante de criação e **instalação como app (PWA)** — adicione à tela de início pelo menu do navegador.

## Onde os dados ficam?

Como o site é estático (hospedado no Pages, um servidor público de arquivos), **não há banco de dados privado**:

- As atividades, etapas, sessões de estudo, lembretes e notificações são persistidos no **localStorage do próprio dispositivo**;
- Na primeira visita, o app preenche automaticamente os **dados de demonstração** (14 atividades nas turmas `2º Ano A` e `2º Ano B`, 6 sessões de estudo, 3 lembretes e 3 notificações);
- Toda alteração (concluir tarefa, cadastrar atividade, dividir etapas...) é salva automaticamente no aparelho;
- Use o botão **"Restaurar dados de demonstração"** no Perfil para voltar ao estado inicial;
- Para sincronização multi-dispositivo em uma turma real, basta plugar um backend público (ex.: Supabase/Firebase) na camada `src/lib/store.ts` — as mesmas funções assíncronas já seguem o formato das antigas APIs REST.

## Como rodar localmente

### 1. Requisitos

- Node.js 20 ou superior

### 2. Instalar dependências

```bash
npm install
```

### 3. Rodar em desenvolvimento

```bash
npm run dev
```

Abra http://localhost:3000

### 4. Build de produção (estático)

```bash
npm run build          # gera o site em ./out
npm run preview        # serve ./out localmente
```

Para simular a URL do GitHub Pages (com subpasta), gere com:

```bash
NEXT_PUBLIC_BASE_PATH=/Lume npm run build
```

## Deploy no GitHub Pages

O workflow `.github/workflows/deploy-pages.yml` faz tudo automaticamente:

1. No push para `main`, instala dependências e roda `npm run build` com `NEXT_PUBLIC_BASE_PATH=/<nome-do-repo>`;
2. Publica o conteúdo de `out/` via `actions/deploy-pages`.

> **Configuração única (se o Pages ainda estiver no modo antigo "deploy from branch"):**
> `Settings → Pages → Build and deployment → Source: "GitHub Actions"`.
> Essa troca precisa ser feita uma vez pela interface (a API exige permissão de
> administrador). Com a origem em "GitHub Actions", apenas o workflow acima
> publica o site — o build legado por branch deixa de existir.

## Estrutura

```
src/
  app/
    page.tsx                 # aplicação principal (landing, autenticação e painéis)
    layout.tsx, globals.css  # configuração visual, PWA e animações
  components/                # LandingAuth, ActivityFormModal, ActivityDetailModal,
                             # SmartPlanningView, ThermometerView, TeacherViews,
                             # LumeAssistantView, NotificationsDrawer, ui, SiteQr
  lib/
    data.ts                  # tipos, disciplinas, seeds e cálculos do Termômetro
    store.ts                 # camada de dados no navegador (localStorage + seeds)
    ai-assistant.ts          # arquitetura do Assistente LUME IA
public/
  manifest.webmanifest       # PWA (instalação no celular)
  icon-192/512, favicon...   # ícones do app
```

---

LUME © 2026 — Sua rotina acadêmica mais leve.
