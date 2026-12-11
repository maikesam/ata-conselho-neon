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
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var s = localStorage.getItem("ata_escola_settings");
                var primary = "#BE123C";
                var primaryDark = "#4C0519";
                if (s) {
                  var c = JSON.parse(s);
                  if (c.corPrimaria && c.corPrimaria.toLowerCase() !== "#0284c7") {
                    primary = c.corPrimaria;
                  }
                  if (c.corPrimariaEscura && c.corPrimariaEscura.toLowerCase() !== "#0c4a6e") {
                    primaryDark = c.corPrimariaEscura;
                  }
                }
                document.documentElement.style.setProperty("--color-primary", primary);
                document.documentElement.style.setProperty("--color-primary-dark", primaryDark);
                document.documentElement.style.setProperty("--primary-color", primary);
                document.documentElement.style.setProperty("--topbar-color", primaryDark);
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
