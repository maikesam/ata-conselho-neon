import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sistema de Ata do Conselho de Classe Escolar",
  description: "Plataforma integrada para lançamento, consolidação e geração oficial da Ata do Conselho de Classe",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var s = localStorage.getItem("ata_escola_settings");
                if (s) {
                  var c = JSON.parse(s);
                  if (c.corPrimaria) document.documentElement.style.setProperty("--color-primary", c.corPrimaria);
                  if (c.corPrimariaEscura) document.documentElement.style.setProperty("--color-primary-dark", c.corPrimariaEscura);
                }
              } catch(e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-slate-50 flex flex-col">
        {children}
      </body>
    </html>
  );
}
