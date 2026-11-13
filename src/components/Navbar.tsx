"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { getStoredUser, clearStoredUser } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import { Usuario } from "@/types";
import { 
  GraduationCap, 
  LogOut, 
  BookOpen, 
  Users, 
  Calendar, 
  CheckSquare, 
  ShieldAlert, 
  UserCheck, 
  FileText,
  Settings
} from "lucide-react";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<Usuario | null>(null);
  const config = useSettings();

  useEffect(() => {
    const u = getStoredUser();
    if (!u) {
      router.replace("/login");
    } else {
      setUser(u);
    }
  }, [router]);

  const handleLogout = () => {
    clearStoredUser();
    router.replace("/login");
  };

  if (!user) return null;

  const isAdmin = user.perfil === "ADMIN";

  return (
    <header 
      className="app-header text-white shadow-md no-print sticky top-0 z-40 transition-colors duration-300"
      style={{ backgroundColor: config.corPrimariaEscura }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo e Título */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-700/80 flex items-center justify-center border border-sky-500/40 shadow-sm">
              <GraduationCap className="w-6 h-6 text-sky-200" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight block">Ata do Conselho</span>
              <span className="text-[11px] text-sky-300 font-light block -mt-0.5">
                {isAdmin ? "Painel de Coordenação" : "Área do Professor"}
              </span>
            </div>
          </div>

          {/* Navegação Desktop */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            {isAdmin ? (
              <>
                <a
                  href="/admin"
                  className={`px-3 py-2 rounded-lg transition ${
                    pathname === "/admin" ? "bg-sky-800 text-white shadow-inner" : "text-sky-100 hover:bg-sky-800/60"
                  }`}
                >
                  Visão Geral
                </a>
                <a
                  href="/admin/disciplinas"
                  className={`px-3 py-2 rounded-lg transition ${
                    pathname.includes("/disciplinas") ? "bg-sky-800 text-white" : "text-sky-100 hover:bg-sky-800/60"
                  }`}
                >
                  Disciplinas
                </a>
                <a
                  href="/admin/turmas"
                  className={`px-3 py-2 rounded-lg transition ${
                    pathname.includes("/turmas") ? "bg-sky-800 text-white" : "text-sky-100 hover:bg-sky-800/60"
                  }`}
                >
                  Turmas & Alunos
                </a>
                <a
                  href="/admin/professores"
                  className={`px-3 py-2 rounded-lg transition ${
                    pathname.includes("/professores") ? "bg-sky-800 text-white" : "text-sky-100 hover:bg-sky-800/60"
                  }`}
                >
                  Professores
                </a>
                <a
                  href="/admin/liberacoes"
                  className={`px-3 py-2 rounded-lg transition ${
                    pathname.includes("/liberacoes") ? "bg-sky-800 text-white" : "text-sky-100 hover:bg-sky-800/60"
                  }`}
                >
                  Liberações
                </a>
                <a
                  href="/admin/conselhos"
                  className={`px-3 py-2 rounded-lg transition ${
                    pathname.includes("/conselhos") ? "bg-white/20 text-white font-bold" : "text-sky-100 hover:bg-white/10"
                  }`}
                >
                  Conselhos & Atas
                </a>
                <a
                  href="/admin/configuracoes"
                  className={`px-3 py-2 rounded-lg transition flex items-center gap-1.5 ${
                    pathname.includes("/configuracoes") ? "bg-white/20 text-white font-bold" : "text-sky-100 hover:bg-white/10"
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  Configurações
                </a>
              </>
            ) : (
              <a
                href="/professor"
                className={`px-3 py-2 rounded-lg transition ${
                  pathname === "/professor" ? "bg-sky-800 text-white shadow-inner" : "text-sky-100 hover:bg-sky-800/60"
                }`}
              >
                Minhas Turmas Liberadas
              </a>
            )}
          </nav>

          {/* Usuário e Logout */}
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <span className="text-xs font-semibold block text-white leading-tight">{user.nome}</span>
              <span className="text-[10px] inline-block uppercase px-1.5 py-0.5 rounded bg-sky-800 text-sky-200 font-bold border border-sky-600/50">
                {user.perfil}
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="Sair do sistema"
              className="p-2 rounded-lg bg-sky-800 hover:bg-red-600 text-sky-100 hover:text-white transition flex items-center justify-center cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
