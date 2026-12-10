import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Enterprise CMDB — Plataforma ITSM & CMDB Multi-Tenant",
  description:
    "Plataforma Enterprise de gerenciamento de configuração (CMDB) e serviços de TI (ITSM) multiempresa.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased bg-[#F5F9FF] text-[#263445]">
        {children}
      </body>
    </html>
  );
}
