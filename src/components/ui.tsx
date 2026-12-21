"use client";

import React from "react";
import { Flame } from "lucide-react";
import { ConcentrationLevel, getConcentrationMeta } from "@/lib/data";

export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const s =
    size === "lg"
      ? "w-14 h-14 rounded-2xl"
      : size === "sm"
      ? "w-9 h-9 rounded-xl"
      : "w-11 h-11 rounded-2xl";
  const t = size === "lg" ? "text-3xl" : size === "sm" ? "text-lg" : "text-xl";
  return (
    <div className="flex items-center gap-3">
      <div
        className={`${s} bg-gradient-to-br from-violet-600 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/30 shrink-0`}
      >
        <Flame className={`${t} text-white`} />
      </div>
      <div>
        <p
          className={`font-display font-extrabold tracking-[0.18em] leading-none ${
            size === "lg" ? "text-3xl" : "text-xl"
          }`}
        >
          LUME
        </p>
        <p className="text-[10px] tracking-[0.22em] text-cyan-300 font-semibold mt-0.5">
          SENAI • ACADÊMICO
        </p>
      </div>
    </div>
  );
}

export function Badge({
  children,
  color = "violet",
  className = "",
}: {
  children: React.ReactNode;
  color?: "violet" | "pink" | "cyan" | "amber" | "emerald" | "red" | "slate" | string;
  className?: string;
}) {
  const map: Record<string, string> = {
    violet: "bg-violet-500/15 text-violet-300 border-violet-500/30",
    pink: "bg-pink-500/15 text-pink-300 border-pink-500/30",
    cyan: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    amber: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    emerald: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    red: "bg-red-500/15 text-red-300 border-red-500/30",
    slate: "bg-white/10 text-white/70 border-white/15",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
        map[color] || map.violet
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function PriorityBadge({ p }: { p: string }) {
  if (p === "alta") return <Badge color="red">Alta</Badge>;
  if (p === "media") return <Badge color="amber">Média</Badge>;
  return <Badge color="emerald">Baixa</Badge>;
}

export function ConcentrationBadge({ level }: { level: ConcentrationLevel }) {
  const meta = getConcentrationMeta(level);
  return <Badge color={meta.badgeColor}>{meta.label}</Badge>;
}

export function TypeIcon({ type }: { type: string }) {
  const map: Record<string, string> = {
    prova: "📝",
    trabalho: "📄",
    exercicio: "✏️",
    projeto: "🚀",
    leitura: "📚",
  };
  return <span>{map[type] || "📄"}</span>;
}
