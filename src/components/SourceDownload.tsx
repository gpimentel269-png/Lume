"use client";

import { useState } from "react";
import { AlertTriangle, Check, Download, Loader2 } from "lucide-react";

type State = "idle" | "working" | "done" | "error";

interface SourceDownloadProps {
  className?: string;
  variant?: "primary" | "outline";
  label?: string;
  showMeta?: boolean;
}

/**
 * Download do projeto completo embutido no próprio bundle da página.
 * Não depende de requisição ao servidor de arquivos estáticos, portanto
 * funciona mesmo quando o host do preview exige token de tráfego (403).
 */
export function SourceDownload({
  className = "",
  variant = "outline",
  label = "Baixar código-fonte (.zip)",
  showMeta = true,
}: SourceDownloadProps) {
  const [state, setState] = useState<State>("idle");
  const [msg, setMsg] = useState("");

  const triggerDownload = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lume-source.zip";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const handleDownload = async () => {
    if (state === "working") return;
    setState("working");
    setMsg("");
    try {
      // Import dinâmico: o ZIP embutido só é carregado quando o usuário clica,
      // mantendo a carga inicial da página leve.
      const mod = await import("@/lib/sourceArchive");
      const embedded: string = mod.LUME_SOURCE_ZIP_B64 || "";

      if (embedded.length > 1000) {
        const bin = atob(embedded);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        triggerDownload(new Blob([bytes], { type: "application/zip" }));
        setState("done");
        setTimeout(() => setState("idle"), 3500);
        return;
      }

      const bp = process.env.NEXT_PUBLIC_BASE_PATH || "";
      const res = await fetch(`${bp}/downloads/lume-source.zip`);
      if (!res.ok) throw new Error(String(res.status));
      triggerDownload(await res.blob());
      setState("done");
      setTimeout(() => setState("idle"), 3500);
    } catch {
      setState("error");
      setMsg(
        "Não foi possível gerar o arquivo. Gere o pacote na raiz do projeto: zip -r lume-source.zip . -x 'node_modules/*' '.next/*' '.env' 'public/downloads/*'"
      );
    }
  };

  const base =
    variant === "primary"
      ? "bg-gradient-to-r from-violet-600 to-pink-500 hover:opacity-90 text-white"
      : "bg-white/10 border border-white/15 hover:bg-white/20 text-white";

  return (
    <div className={className}>
      <button
        onClick={handleDownload}
        disabled={state === "working"}
        className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-bold transition ${base}`}
      >
        {state === "working" && <Loader2 className="w-4 h-4 animate-spin" />}
        {state === "done" && <Check className="w-4 h-4" />}
        {state === "error" && <AlertTriangle className="w-4 h-4" />}
        {(state === "idle" || state === "working") && <Download className="w-4 h-4" />}
        {state === "done"
          ? "Download iniciado!"
          : state === "error"
          ? "Falha no download"
          : state === "working"
          ? "Preparando arquivo..."
          : label}
      </button>
      {showMeta && (
        <p className="text-[11px] text-white/45 mt-2 text-center leading-relaxed">
          ZIP gerado localmente no navegador • inclui src/, configs e README • sem node_modules, .next nem .env
        </p>
      )}
      {state === "error" && msg && (
        <p className="text-[11px] text-amber-300/90 mt-2 leading-relaxed bg-amber-500/10 border border-amber-400/25 rounded-xl p-3 break-words">
          {msg}
        </p>
      )}
    </div>
  );
}
