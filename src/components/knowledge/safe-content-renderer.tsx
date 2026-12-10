"use client";

import React from "react";

/**
 * Renderiza Markdown estruturado com elementos React nativos (sem dangerouslySetInnerHTML),
 * garantindo proteção total contra XSS e execução de scripts no navegador.
 */
export function SafeContentRenderer({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let inCode = false;
  let codeLines: string[] = [];

  lines.forEach((line, idx) => {
    if (line.trim().startsWith("```")) {
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        inCode = false;
        blocks.push(
          <pre
            key={`code-${idx}`}
            className="overflow-x-auto rounded-xl bg-[#1E293B] p-3 font-mono text-xs text-slate-100"
          >
            <code>{codeLines.join("\n")}</code>
          </pre>
        );
      }
      return;
    }

    if (inCode) {
      codeLines.push(line);
      return;
    }

    if (line.startsWith("### ")) {
      blocks.push(
        <h4 key={idx} className="mt-3 text-sm font-bold text-[#263445]">
          {line.slice(4)}
        </h4>
      );
    } else if (line.startsWith("## ")) {
      blocks.push(
        <h3 key={idx} className="mt-4 text-base font-bold text-[#1976D2]">
          {line.slice(3)}
        </h3>
      );
    } else if (line.startsWith("# ")) {
      blocks.push(
        <h2 key={idx} className="mt-4 text-lg font-bold text-[#263445]">
          {line.slice(2)}
        </h2>
      );
    } else if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      blocks.push(
        <div key={idx} className="flex items-start gap-2 pl-2 text-sm text-[#435366]">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2196F3]" />
          <span>{line.trim().slice(2)}</span>
        </div>
      );
    } else if (/^\d+\.\s/.test(line.trim())) {
      blocks.push(
        <div key={idx} className="pl-2 text-sm text-[#435366]">
          {line.trim()}
        </div>
      );
    } else if (line.trim() === "") {
      blocks.push(<div key={idx} className="h-2" />);
    } else {
      blocks.push(
        <p key={idx} className="text-sm leading-relaxed text-[#435366]">
          {line}
        </p>
      );
    }
  });

  return <div className="space-y-1">{blocks}</div>;
}
