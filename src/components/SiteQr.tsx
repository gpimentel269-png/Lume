"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, ExternalLink, QrCode } from "lucide-react";

interface SiteQrProps {
  className?: string;
  title?: string;
  subtitle?: string;
}

/**
 * QR Code de acesso ao site, gerado a partir da origem atual da página
 * (funciona em qualquer host: preview, produção ou localhost).
 */
export function SiteQr({ className = "", title = "Acesse o LUME", subtitle }: SiteQrProps) {
  const [siteUrl, setSiteUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Em project-pages (ex.: https://user.github.io/Lume/) o QR precisa incluir
    // o basePath do repositório, não apenas a origem.
    const bp = process.env.NEXT_PUBLIC_BASE_PATH || "";
    setSiteUrl(`${window.location.origin}${bp}/`);
  }, []);

  const copyLink = async () => {
    if (!siteUrl) return;
    try {
      await navigator.clipboard.writeText(siteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className={`glass rounded-3xl p-6 flex flex-col sm:flex-row items-center gap-6 ${className}`}
    >
      <div className="shrink-0">
        {siteUrl ? (
          <div className="bg-white rounded-2xl p-3 shadow-lg shadow-black/30">
            <QRCodeSVG
              value={siteUrl}
              size={148}
              bgColor="#FFFFFF"
              fgColor="#0A0F2E"
              level="M"
            />
          </div>
        ) : (
          <div className="w-[172px] h-[172px] rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center animate-pulse">
            <QrCode className="w-10 h-10 text-white/30" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 text-center sm:text-left">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-[11px] font-bold mb-2">
          <QrCode className="w-3.5 h-3.5" /> QR Code de acesso
        </div>
        <h3 className="font-display font-extrabold text-xl">{title}</h3>
        <p className="text-sm text-white/60 mt-1">
          {subtitle ?? "Aponte a câmera do celular para entrar no site ou copie o endereço abaixo."}
        </p>

        <div className="mt-4 flex items-center gap-2 bg-black/30 border border-white/10 rounded-full pl-4 pr-1.5 py-1.5 max-w-md mx-auto sm:mx-0">
          <span className="text-xs font-mono text-cyan-200 truncate flex-1">
            {siteUrl || "gerando endereço..."}
          </span>
          <button
            onClick={copyLink}
            disabled={!siteUrl}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition disabled:opacity-40 ${
              copied
                ? "bg-emerald-500/25 text-emerald-200"
                : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copiado" : "Copiar"}
          </button>
        </div>

        {siteUrl && (
          <a
            href={siteUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-300 hover:text-violet-200 mt-3 transition"
          >
            Abrir o site em nova aba <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}
