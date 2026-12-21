"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Brain,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Sparkles,
  Thermometer,
  X,
  Zap,
} from "lucide-react";
import {
  Activity,
  CLASSES_LIST,
  DISCIPLINES,
  daysUntil,
  formatDate,
  getConcentrationMeta,
  getWeekBuckets,
} from "@/lib/data";
import { Badge, Logo } from "@/components/ui";
import { SourceDownload } from "@/components/SourceDownload";
import { SiteQr } from "@/components/SiteQr";

interface LandingAuthProps {
  activities: Activity[];
  onLogin: (role: "student" | "teacher", name?: string, email?: string, course?: string, className?: string) => void;
}

export function LandingAuth({ activities, onLogin }: LandingAuthProps) {
  const [authMode, setAuthMode] = useState<"login" | "signup" | null>(null);
  const [authRole, setAuthRole] = useState<"student" | "teacher">("student");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authCourse, setAuthCourse] = useState("Desenvolvimento de Sistemas");
  const [authClass, setAuthClass] = useState("2º Ano A");

  const classActivities = activities.filter((a) => a.className === "2º Ano A");
  const pending = classActivities.filter((a) => a.status === "pendente");
  const done = classActivities.filter((a) => a.status === "concluida");
  const upcoming48 = pending.filter((a) => {
    const d = daysUntil(a.dueDate);
    return d >= 0 && d <= 2;
  });
  const weekBuckets = getWeekBuckets(classActivities, 4);
  const currentWeek = weekBuckets[0];
  const currentMeta = getConcentrationMeta(currentWeek?.level || "baixa");

  return (
    <div className="min-h-screen bg-[#060A1E] text-white overflow-x-hidden">
      {/* ambient orbs */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-[500px] h-[500px] bg-violet-600/25 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 -right-32 w-[420px] h-[420px] bg-pink-500/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 w-[360px] h-[360px] bg-cyan-500/15 rounded-full blur-[100px]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.02)_1px,transparent_1px)] bg-[size:60px_60px]" />
      </div>

      <header className="relative z-10 max-w-7xl mx-auto px-5 py-6 flex items-center justify-between">
        <Logo />
        <div className="hidden md:flex items-center gap-3">
          <Badge color="cyan">SENAI</Badge>
          <button
            onClick={() => setAuthMode("login")}
            className="px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-white/10 transition"
          >
            Entrar
          </button>
          <button
            onClick={() => setAuthMode("signup")}
            className="px-5 py-2.5 rounded-full text-sm font-bold bg-gradient-to-r from-violet-600 to-pink-500 hover:opacity-90 transition shadow-lg shadow-purple-500/30"
          >
            Criar conta
          </button>
        </div>
        <button
          onClick={() => setAuthMode("login")}
          className="md:hidden px-4 py-2 rounded-full bg-white/10 text-sm font-semibold"
        >
          Entrar
        </button>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-5 pb-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center pt-8 lg:pt-14">
          <div className="animate-fadeUp">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm">
              <Sparkles className="w-4 h-4 text-cyan-300" />
              <span className="text-white/80">
                Organização acadêmica inteligente do <b className="text-white">SENAI</b>
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <h1 className="font-display text-[clamp(2.6rem,6vw,4.5rem)] font-extrabold leading-[1.02] mt-6">
              Sua rotina
              <br />
              <span className="bg-gradient-to-r from-violet-400 via-pink-400 to-cyan-300 bg-clip-text text-transparent">
                acadêmica
              </span>
              <br />
              mais leve.
            </h1>
            <p className="text-lg text-white/60 mt-5 max-w-lg leading-relaxed">
              O <b className="text-white">LUME</b> combate a procrastinação e previne o acúmulo de atividades —
              conectando estudantes e professores em um ambiente de organização compartilhada.
            </p>

            <div className="flex flex-wrap gap-3 mt-8">
              <button
                onClick={() => setAuthMode("login")}
                className="px-7 py-3.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 font-bold flex items-center gap-2 hover:scale-[1.03] transition shadow-xl shadow-purple-500/30 animate-pulseGlow"
              >
                Entrar <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setAuthMode("signup")}
                className="px-7 py-3.5 rounded-full bg-white/10 border border-white/15 font-bold hover:bg-white/15 transition backdrop-blur"
              >
                Criar conta
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-10 max-w-md">
              {[
                { n: "2 perfis", l: "Estudante & Prof." },
                { n: "Real-time", l: "Calendário comum" },
                { n: "Zero caos", l: "Termômetro semanal" },
              ].map((s) => (
                <div key={s.l} className="glass rounded-2xl p-4">
                  <p className="font-display font-extrabold text-lg">{s.n}</p>
                  <p className="text-xs text-white/50 mt-0.5">{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive preview card */}
          <div className="relative animate-fadeUp" style={{ animationDelay: ".12s" }}>
            <div className="absolute -inset-4 bg-gradient-to-r from-violet-600/30 to-pink-500/30 rounded-[2rem] blur-2xl" />
            <div className="relative glass rounded-[1.8rem] p-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center font-bold">
                    A
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Olá, Ana Clara</p>
                    <p className="text-xs text-white/50">2º Ano A • Desenvolvimento de Sistemas</p>
                  </div>
                </div>
                <div className="relative">
                  <Bell className="w-5 h-5 text-white/60" />
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-pink-500 rounded-full text-[9px] flex items-center justify-center font-bold">
                    {upcoming48.length + 1}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-5">
                <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                  <p className="text-[11px] text-white/50">Pendentes</p>
                  <p className="font-display font-extrabold text-2xl mt-1">{pending.length}</p>
                  <p className="text-[11px] text-pink-300 font-semibold">{upcoming48.length} em 48h</p>
                </div>
                <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
                  <p className="text-[11px] text-white/50">Concluídas</p>
                  <p className="font-display font-extrabold text-2xl mt-1">{done.length}</p>
                  <p className="text-[11px] text-emerald-300 font-semibold">No prazo</p>
                </div>
                <div className="bg-gradient-to-br from-violet-600/40 to-pink-500/30 rounded-2xl p-3 border border-violet-400/30">
                  <p className="text-[11px] text-white/70">Semana atual</p>
                  <p className="font-display font-extrabold text-2xl mt-1">{currentWeek?.count ?? 0}</p>
                  <p className="text-[11px] font-semibold" style={{ color: currentMeta.color }}>
                    {currentMeta.short}
                  </p>
                </div>
              </div>

              {/* Weekly accumulation mini preview */}
              <div className="mt-4 bg-white/5 rounded-2xl p-4 border border-white/10">
                <div className="flex justify-between text-xs mb-3">
                  <span className="text-white/70 font-semibold">Termômetro de Acúmulo (4 semanas)</span>
                  <span className="font-bold" style={{ color: currentMeta.color }}>
                    {currentMeta.label}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 items-end h-20">
                  {weekBuckets.map((b) => {
                    const m = getConcentrationMeta(b.level);
                    const h = Math.max(20, Math.min(100, b.count * 17));
                    return (
                      <div key={b.index} className="flex flex-col items-center gap-1.5 h-full justify-end">
                        <span className="text-[10px] font-bold text-white/70">{b.count}</span>
                        <div
                          className="w-full rounded-t-xl transition-all"
                          style={{ height: `${h}%`, background: m.bar }}
                        />
                        <span className="text-[10px] text-white/45 truncate max-w-full">{b.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {pending.slice(0, 3).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-3 bg-white/5 hover:bg-white/10 transition rounded-xl p-3 border border-white/5 cursor-pointer"
                    onClick={() => onLogin("student")}
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        DISCIPLINES[a.discipline]?.dot || "bg-violet-400"
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{a.title}</p>
                      <p className="text-xs text-white/50">
                        {a.discipline} • {formatDate(a.dueDate)}
                      </p>
                    </div>
                    <Badge color={daysUntil(a.dueDate) <= 2 ? "pink" : "cyan"}>
                      {daysUntil(a.dueDate) <= 0 ? "Hoje" : `${daysUntil(a.dueDate)}d`}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            <div className="absolute -bottom-5 -left-3 glass rounded-2xl px-4 py-3 flex items-center gap-3 animate-float shadow-xl">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-emerald-300" />
              </div>
              <div>
                <p className="text-sm font-bold">Calendário compartilhado</p>
                <p className="text-xs text-white/50">Professor cadastra, turma visualiza</p>
              </div>
            </div>
            <div
              className="absolute -top-4 -right-2 glass rounded-2xl px-4 py-3 flex items-center gap-2 animate-float shadow-xl"
              style={{ animationDelay: "1s" }}
            >
              <Zap className="w-4 h-4 text-cyan-300" />
              <span className="text-sm font-bold">Divida em etapas</span>
            </div>
          </div>
        </div>

        {/* Feature highlights */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 mt-24">
          {[
            {
              icon: CalendarDays,
              title: "Calendário Compartilhado",
              desc: "Provas, trabalhos e prazos de todas as disciplinas em uma visão mensal e semanal integrada.",
              color: "from-violet-600 to-purple-500",
            },
            {
              icon: Brain,
              title: "Planejamento Inteligente",
              desc: "Divida trabalhos grandes em etapas, organize prioridades, agende foco e configure lembretes.",
              color: "from-pink-500 to-rose-500",
            },
            {
              icon: Thermometer,
              title: "Termômetro de Acúmulo",
              desc: "Identifica semanas com baixa, média e alta concentração de entregas sem limitar professores.",
              color: "from-cyan-500 to-blue-500",
            },
            {
              icon: Sparkles,
              title: "Assistente LUME IA",
              desc: "Apoio na priorização, divisão de tarefas e estrutura pronta para integração futura com IA.",
              color: "from-amber-500 to-pink-500",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="glass rounded-3xl p-6 hover:bg-white/10 transition group cursor-pointer"
              onClick={() => setAuthMode("login")}
            >
              <div
                className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-4 group-hover:scale-110 transition`}
              >
                <f.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-display font-bold text-lg">{f.title}</h3>
              <p className="text-white/55 text-sm mt-2 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* Demo access */}
        <div className="mt-16 glass rounded-[2rem] p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display font-extrabold text-2xl">Teste os dois perfis agora</h2>
              <p className="text-white/55 text-sm mt-1">
                Entre como Estudante, depois alterne para Professor, cadastre uma atividade e veja ela aparecer automaticamente no painel da turma!
              </p>
            </div>
            <Badge color="cyan">Autenticação demonstrativa</Badge>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <button
              onClick={() => onLogin("student")}
              className="text-left bg-gradient-to-br from-violet-600/30 to-purple-600/10 border border-violet-400/30 rounded-3xl p-6 hover:border-violet-400/60 hover:scale-[1.01] transition group"
            >
              <div className="flex items-start justify-between">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center">
                  <GraduationCap className="w-7 h-7" />
                </div>
                <ArrowRight className="w-5 h-5 text-white/40 group-hover:translate-x-1 transition" />
              </div>
              <h3 className="font-display font-bold text-xl mt-4">Entrar como Estudante</h3>
              <p className="text-white/60 text-sm mt-1">
                Ana Clara Mendes • Turma 2º Ano A
                <br />
                Calendário, tarefas, divisão em etapas, lembretes, Termômetro e Assistente LUME IA.
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                <Badge color="violet">{pending.length} pendentes</Badge>
                <Badge color={currentMeta.badgeColor}>{currentMeta.label}</Badge>
              </div>
            </button>

            <button
              onClick={() => onLogin("teacher")}
              className="text-left bg-gradient-to-br from-cyan-600/25 to-blue-600/10 border border-cyan-400/30 rounded-3xl p-6 hover:border-cyan-400/60 hover:scale-[1.01] transition group"
            >
              <div className="flex items-start justify-between">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
                  <BookOpen className="w-7 h-7" />
                </div>
                <ArrowRight className="w-5 h-5 text-white/40 group-hover:translate-x-1 transition" />
              </div>
              <h3 className="font-display font-bold text-xl mt-4">Entrar como Professor</h3>
              <p className="text-white/60 text-sm mt-1">
                Prof. Ricardo Almeida • Banco de Dados &amp; Redes
                <br />
                Consulte prazos de outras disciplinas, monitore acúmulo semanal e cadastre atividades para a turma.
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                <Badge color="cyan">Calendário compartilhado</Badge>
                <Badge color="pink">Visão entre disciplinas</Badge>
              </div>
            </button>
          </div>
        </div>

        {/* Acesso por QR + exportação do código-fonte */}
        <div className="mt-16 grid lg:grid-cols-2 gap-5 items-stretch">
          <SiteQr
            title="Entre no LUME pelo celular"
            subtitle="Escaneie o QR Code com a câmera do celular para abrir o site, ou copie o endereço e compartilhe com a turma."
          />
          <div className="glass rounded-3xl p-6 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-400/30 text-violet-200 text-[11px] font-bold mb-3">
                Exportar projeto
              </div>
              <h3 className="font-display font-extrabold text-xl">Leve o LUME com você</h3>
              <p className="text-sm text-white/60 mt-1 leading-relaxed">
                Pacote completo do código-fonte (Next.js + TypeScript + Tailwind, site estático
                pronto para o GitHub Pages): componentes, camada de dados no navegador, seeds de
                demonstração e README com o passo a passo de instalação e deploy.
              </p>
              <ul className="mt-3 space-y-1.5 text-xs text-white/55">
                <li>• Inclui <b className="text-white/80">todos</b> os arquivos de src/ e configurações</li>
                <li>• Sem node_modules, sem .next e sem .env (segurança)</li>
                <li>• Download embutido na página — funciona mesmo com o sandbox bloqueando arquivos</li>
              </ul>
            </div>
            <div className="mt-5">
              <SourceDownload variant="primary" label="Baixar lume-source.zip" />
            </div>
          </div>
        </div>

        <p className="text-center text-white/35 text-xs mt-10">
          LUME © 2026 • Plataforma de organização acadêmica para o SENAI • Sua rotina acadêmica mais leve.
        </p>
      </main>

      {/* AUTH MODAL */}
      {authMode && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setAuthMode(null)}
        >
          <div
            className="bg-[#0D1330] border border-white/10 rounded-[1.8rem] w-full max-w-md p-7 animate-fadeUp max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <Logo size="sm" />
              <button
                onClick={() => setAuthMode(null)}
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex bg-white/5 rounded-full p-1 mb-6">
              <button
                onClick={() => setAuthMode("login")}
                className={`flex-1 py-2.5 rounded-full text-sm font-bold transition ${
                  authMode === "login" ? "bg-gradient-to-r from-violet-600 to-pink-500" : "text-white/60"
                }`}
              >
                Entrar
              </button>
              <button
                onClick={() => setAuthMode("signup")}
                className={`flex-1 py-2.5 rounded-full text-sm font-bold transition ${
                  authMode === "signup" ? "bg-gradient-to-r from-violet-600 to-pink-500" : "text-white/60"
                }`}
              >
                Criar conta
              </button>
            </div>

            <p className="text-sm font-bold mb-3">Selecione seu perfil</p>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <button
                onClick={() => setAuthRole("student")}
                className={`rounded-2xl p-4 border text-left transition ${
                  authRole === "student"
                    ? "border-violet-400 bg-violet-500/15"
                    : "border-white/10 bg-white/5 hover:bg-white/10"
                }`}
              >
                <GraduationCap className="w-6 h-6 text-violet-300 mb-2" />
                <p className="font-bold text-sm">Estudante</p>
                <p className="text-xs text-white/50 mt-0.5">Organize suas atividades</p>
              </button>
              <button
                onClick={() => setAuthRole("teacher")}
                className={`rounded-2xl p-4 border text-left transition ${
                  authRole === "teacher"
                    ? "border-cyan-400 bg-cyan-500/15"
                    : "border-white/10 bg-white/5 hover:bg-white/10"
                }`}
              >
                <BookOpen className="w-6 h-6 text-cyan-300 mb-2" />
                <p className="font-bold text-sm">Professor</p>
                <p className="text-xs text-white/50 mt-0.5">Coordene prazos da turma</p>
              </button>
            </div>

            <div className="space-y-3">
              {authMode === "signup" && (
                <>
                  <input
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Nome completo"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-sm outline-none focus:border-violet-400 placeholder:text-white/35"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={authCourse}
                      onChange={(e) => setAuthCourse(e.target.value)}
                      className="w-full bg-[#151B3D] border border-white/10 rounded-2xl px-3.5 py-3.5 text-sm outline-none"
                    >
                      <option>Desenvolvimento de Sistemas</option>
                      <option>Redes de Computadores</option>
                      <option>Banco de Dados</option>
                      <option>Automação Industrial</option>
                    </select>
                    <select
                      value={authClass}
                      onChange={(e) => setAuthClass(e.target.value)}
                      className="w-full bg-[#151B3D] border border-white/10 rounded-2xl px-3.5 py-3.5 text-sm outline-none"
                    >
                      {CLASSES_LIST.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              <input
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="E-mail institucional SENAI"
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-sm outline-none focus:border-violet-400 placeholder:text-white/35"
              />
              <input
                type="password"
                placeholder="Senha"
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-sm outline-none focus:border-violet-400 placeholder:text-white/35"
              />
            </div>

            <button
              onClick={() =>
                onLogin(
                  authRole,
                  authName || undefined,
                  authEmail || undefined,
                  authCourse,
                  authClass
                )
              }
              className="w-full mt-6 py-3.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 font-bold hover:opacity-90 transition shadow-lg shadow-purple-500/30"
            >
              {authMode === "login" ? "Entrar no LUME" : "Criar minha conta"}
            </button>
            <p className="text-center text-xs text-white/40 mt-4">
              Autenticação demonstrativa — pronta para integração futura com login real.
            </p>

            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-xs text-white/40">acesso instantâneo</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => onLogin("student")}
                className="py-3 rounded-2xl bg-white/5 border border-white/10 text-sm font-semibold hover:bg-white/10"
              >
                🎓 Estudante demo
              </button>
              <button
                onClick={() => onLogin("teacher")}
                className="py-3 rounded-2xl bg-white/5 border border-white/10 text-sm font-semibold hover:bg-white/10"
              >
                📚 Professor demo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
