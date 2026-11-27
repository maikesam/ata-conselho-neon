"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetchApi } from "@/lib/api";
import { setStoredUser } from "@/lib/auth";
import { GraduationCap, Lock, Mail, ArrowRight, AlertCircle, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!email || !senha) {
      setErro("Por favor, preencha todos os campos.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetchApi("LOGIN", { email, senha });

      if (res.success && res.user) {
        setStoredUser(res.user);
        if (res.user.perfil === "ADMIN") {
          router.push("/admin");
        } else {
          router.push("/professor");
        }
      } else {
        setErro(res.message || "E-mail ou senha incorretos.");
      }
    } catch (err: any) {
      setErro("Erro de comunicação com o servidor.");
    } finally {
      setLoading(false);
    }
  };

  const handlePreencherAcessoRapido = (tipo: "admin" | "prof") => {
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
      className="min-h-screen flex items-center justify-center px-4 py-8 bg-gradient-to-br from-[#1a0208] via-[#4C0519] to-[#25030c]"
      style={{ backgroundColor: "var(--color-primary-dark, #4C0519)" }}
    >
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Cabeçalho do Card */}
        <div 
          className="bg-[#BE123C] px-8 py-8 text-white text-center"
          style={{ backgroundColor: "var(--color-primary, #BE123C)" }}
        >
          <div className="w-16 h-16 bg-white/10 backdrop-blur rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/20 shadow-inner">
            <GraduationCap className="w-9 h-9 text-rose-200" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Conselho de Classe</h1>
          <p className="text-rose-100 text-xs mt-1 font-light">
            Sistema Oficial de Lançamento e Emissão de Atas
          </p>
        </div>

        {/* Formulário */}
        <div className="p-8">
          {erro && (
            <div className="mb-5 flex items-start gap-3 p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" />
              <span>{erro}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                E-mail Institucional
              </label>
              <div className="relative">
                <Mail className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@escola.com"
                  className="w-full pl-11 pr-4 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-[#BE123C] focus:ring-2 focus:ring-rose-100 outline-none transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Senha de Acesso
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-[#BE123C] focus:ring-2 focus:ring-rose-100 outline-none transition"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-[#BE123C] hover:bg-[#9f0f32] active:bg-[#880d2b] text-white font-medium py-2.5 px-4 rounded-lg shadow-sm hover:shadow transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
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

          {/* Atalhos para Demonstração / Testes */}
          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500 font-medium mb-3 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Contas de Acesso Rápido para Demonstração:
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handlePreencherAcessoRapido("admin")}
                className="py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition font-medium border border-slate-200 text-left"
              >
                <span className="font-bold block text-slate-900">Coordenação</span>
                <span className="text-[10px] text-slate-500 font-mono">admin@escola.com</span>
                <span className="text-[10px] text-[#BE123C] font-mono block">*****</span>
              </button>
              <button
                type="button"
                onClick={() => handlePreencherAcessoRapido("prof")}
                className="py-2 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition font-medium border border-slate-200 text-left"
              >
                <span className="font-bold block text-slate-900">Professor</span>
                <span className="text-[10px] text-slate-500 font-mono">professor@santarosa.com</span>
                <span className="text-[10px] text-[#BE123C] font-mono block">1234</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
