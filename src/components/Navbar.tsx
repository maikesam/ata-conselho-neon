"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { getStoredUser, clearStoredUser } from "@/lib/auth";
import { fetchApi } from "@/lib/api";
import { useSettings } from "@/lib/settings";
import ErrorMonitorModal from "@/components/ErrorMonitorModal";
import AboutSystemModal from "@/components/AboutSystemModal";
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

  const handleLogout = async () => {
    await fetchApi("LOGOUT");
    clearStoredUser();
    router.replace("/login");
  };

  if (!user) return null;

  const isAdmin = user.perfil === "ADMIN";

  const getLinkClasses = (path: string, exact = false) => {
    const isCurrent = exact ? pathname === path : pathname.startsWith(path);
    return `px-3 py-2 rounded-lg transition text-xs sm:text-sm font-medium ${
      isCurrent 
        ? "bg-white/20 text-white font-bold shadow-inner" 
        : "text-white/80 hover:bg-white/10 hover:text-white"
    }`;
  };

  return (
    <header 
      className="app-header text-white shadow-md no-print sticky top-0 z-40 transition-colors duration-300"
      style={{ backgroundColor: config.corPrimariaEscura }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo e Título */}
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center border shadow-sm"
              style={{ 
                backgroundColor: "rgba(255, 255, 255, 0.15)",
                borderColor: "rgba(255, 255, 255, 0.25)"
              }}
            >
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight block">Ata do Conselho</span>
              <span className="text-[11px] text-white/80 font-light block -mt-0.5">
                {isAdmin ? "Painel de Coordenação" : "Área do Professor"}
              </span>
            </div>
          </div>

          {/* Navegação Desktop */}
          <nav className="hidden md:flex items-center gap-1">
            {isAdmin ? (
              <>
                <Link href="/admin" className={getLinkClasses("/admin", true)}>
                  Visão Geral
                </Link>
                <Link href="/admin/disciplinas" className={getLinkClasses("/admin/disciplinas")}>
                  Disciplinas
                </Link>
                <Link href="/admin/turmas" className={getLinkClasses("/admin/turmas")}>
                  Turmas & Alunos
                </Link>
                <Link href="/admin/professores" className={getLinkClasses("/admin/professores")}>
                  Professores
                </Link>
                <Link href="/admin/liberacoes" className={getLinkClasses("/admin/liberacoes")}>
                  Liberações
                </Link>
                <Link href="/admin/conselhos" className={getLinkClasses("/admin/conselhos")}>
                  Conselhos & Atas
                </Link>
                <Link 
                  href="/admin/configuracoes" 
                  className={`flex items-center gap-1.5 ${getLinkClasses("/admin/configuracoes")}`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  Configurações
                </Link>
              </>
            ) : (
              <Link href="/professor" className={getLinkClasses("/professor")}>
                Minhas Turmas Liberadas
              </Link>
            )}
          </nav>

          {/* Usuário, Sobre, Reportar Bug e Logout */}
          <div className="flex items-center gap-2 sm:gap-3">
            <AboutSystemModal />
            <ErrorMonitorModal user={user} />
            <div className="text-right hidden sm:block">
              <span className="text-xs font-semibold block text-white leading-tight">{user.nome}</span>
              <span className="text-[10px] inline-block uppercase px-1.5 py-0.5 rounded bg-white/20 text-white font-bold border border-white/25">
                {user.perfil}
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="Sair do sistema"
              className="p-2 rounded-lg bg-white/15 hover:bg-red-600 text-white transition flex items-center justify-center cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra de Navegação Horizontal Secundária para Dispositivos Menores / Mobile */}
        <div className="md:hidden flex items-center gap-1 pb-3 overflow-x-auto text-xs scrollbar-none">
          {isAdmin ? (
            <>
              <Link href="/admin" className={getLinkClasses("/admin", true)}>
                Visão Geral
              </Link>
              <Link href="/admin/disciplinas" className={getLinkClasses("/admin/disciplinas")}>
                Disciplinas
              </Link>
              <Link href="/admin/turmas" className={getLinkClasses("/admin/turmas")}>
                Turmas
              </Link>
              <Link href="/admin/professores" className={getLinkClasses("/admin/professores")}>
                Professores
              </Link>
              <Link href="/admin/liberacoes" className={getLinkClasses("/admin/liberacoes")}>
                Liberações
              </Link>
              <Link href="/admin/conselhos" className={getLinkClasses("/admin/conselhos")}>
                Conselhos
              </Link>
              <Link href="/admin/configuracoes" className={`flex items-center gap-1 ${getLinkClasses("/admin/configuracoes")}`}>
                <Settings className="w-3 h-3" />
                Configurações
              </Link>
              <AboutSystemModal compactMobile />
            </>
          ) : (
            <>
              <Link href="/professor" className={getLinkClasses("/professor")}>
                Minhas Turmas Liberadas
              </Link>
              <AboutSystemModal compactMobile />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
