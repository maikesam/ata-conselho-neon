"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchApi } from "@/lib/api";
import { setStoredUser } from "@/lib/auth";
import {
  GraduationCap,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  Eye,
  EyeOff,
  HelpCircle,
} from "lucide-react";

const isDevelopment = process.env.NODE_ENV === "development";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setErro(null);

    const emailLimpo = email.trim();
    if (!emailLimpo || !senha) {
      setErro("Por favor, preencha seu e-mail institucional e sua senha de acesso.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetchApi("LOGIN", { email: emailLimpo, senha });

      if (res.success && res.user) {
        setStoredUser(res.user);
        if (res.user.perfil === "ADMIN") {
          router.push("/admin");
        } else {
          router.push("/professor");
        }
      } else {
        setErro(res.message || "E-mail ou senha incorretos. Verifique seus dados e tente novamente.");
      }
    } catch {
      setErro("Não foi possível conectar ao servidor. Verifique sua ligação e tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handlePreencherAcessoRapido = (tipo: "admin" | "prof") => {
    if (!isDevelopment || loading) return;
    if (tipo === "admin") {
      setEmail("admin@escola.com");
      setSenha("admin123");
    } else {
      setEmail("professor@santarosa.com");
      setSenha("1234");
    }
    setErro(null);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-6 sm:py-10 bg-gradient-to-br from-[#1a0208] via-[#4C0519] to-[#25030c]"
      style={{ backgroundColor: "var(--color-primary-dark, #4C0519)" }}
    >
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
        {/* Cabeçalho do Card */}
        <div
          className="bg-[#BE123C] px-6 py-7 sm:px-8 sm:py-8 text-white text-center"
          style={{ backgroundColor: "var(--color-primary, #BE123C)" }}
        >
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white/15 backdrop-blur rounded-2xl flex items-center justify-center mx-auto mb-3.5 sm:mb-4 border border-white/25 shadow-inner">
            <GraduationCap className="w-8 h-8 sm:w-9 sm:h-9 text-white" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Conselho de Classe
          </h1>
          <p className="text-rose-100 text-xs sm:text-sm mt-1.5 font-normal">
            Sistema Oficial de Lançamento e Emissão de Atas
          </p>
        </div>

        {/* Formulário */}
        <div className="p-6 sm:p-8">
          {erro && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-5 flex items-start gap-3 p-3.5 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs sm:text-sm"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-600" />
              <span className="leading-relaxed font-medium">{erro}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
              >
                E-mail Institucional
              </label>
              <div className="relative">
                <Mail className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  placeholder="exemplo@escola.com"
                  className="w-full pl-11 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 rounded-lg border border-slate-300 bg-white focus:border-[#BE123C] focus:ring-2 focus:ring-rose-200/70 outline-none transition disabled:bg-slate-50 disabled:text-slate-500"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-senha"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
              >
                Senha de Acesso
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-senha"
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="current-password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  disabled={loading}
                  placeholder="Digite sua senha"
                  className="w-full pl-11 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 rounded-lg border border-slate-300 bg-white focus:border-[#BE123C] focus:ring-2 focus:ring-rose-200/70 outline-none transition disabled:bg-slate-50 disabled:text-slate-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((prev) => !prev)}
                  disabled={loading}
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  title={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BE123C] transition cursor-pointer disabled:opacity-50"
                >
                  {mostrarSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="w-full mt-2 bg-[#BE123C] hover:bg-[#9f0f32] active:bg-[#880d2b] text-white font-semibold py-2.5 px-4 rounded-lg shadow-sm hover:shadow transition flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#BE123C]"
              style={{ backgroundColor: "var(--color-primary, #BE123C)" }}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Autenticando...</span>
                </>
              ) : (
                <>
                  <span>Entrar no Sistema</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Aviso discreto de suporte / recuperação de senha */}
          <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-slate-50 border border-slate-200/90 px-3.5 py-2.5 text-xs text-slate-600">
            <HelpCircle className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Esqueceu sua senha ou precisa de acesso? Entre em contato com a{" "}
              <strong className="font-semibold text-slate-800">Coordenação Pedagógica</strong>.
            </p>
          </div>

          {/* Atalhos para Demonstração / Testes (visível apenas em desenvolvimento) */}
          {isDevelopment && (
            <div className="mt-6 pt-5 border-t border-slate-200 text-center">
              <p className="text-xs text-slate-600 font-semibold mb-3 flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                Contas de Acesso Rápido para Demonstração (Dev):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => handlePreencherAcessoRapido("admin")}
                  disabled={loading}
                  className="py-2.5 px-3 bg-slate-50 hover:bg-rose-50/70 hover:border-rose-200 text-slate-800 rounded-lg transition font-medium border border-slate-200 text-left cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BE123C] disabled:opacity-50"
                >
                  <span className="font-bold block text-slate-900 text-xs">Coordenação</span>
                  <span className="text-[11px] text-slate-700 font-mono block truncate mt-0.5">
                    admin@escola.com
                  </span>
                  <span className="text-[11px] text-[#BE123C] font-mono font-semibold block mt-0.5">
                    *****
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePreencherAcessoRapido("prof")}
                  disabled={loading}
                  className="py-2.5 px-3 bg-slate-50 hover:bg-rose-50/70 hover:border-rose-200 text-slate-800 rounded-lg transition font-medium border border-slate-200 text-left cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BE123C] disabled:opacity-50"
                >
                  <span className="font-bold block text-slate-900 text-xs">Professor</span>
                  <span className="text-[11px] text-slate-700 font-mono block truncate mt-0.5">
                    professor@santarosa.com
                  </span>
                  <span className="text-[11px] text-[#BE123C] font-mono font-semibold block mt-0.5">
                    1234
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
