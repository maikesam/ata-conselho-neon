"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getStoredUser, setStoredUser, clearStoredUser } from "@/lib/auth";
import { fetchApi } from "@/lib/api";
import Navbar from "@/components/Navbar";
import ErrorBoundary from "@/components/ErrorBoundary";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;
    const localUser = getStoredUser();
    if (!localUser) {
      router.replace("/login");
      return;
    }

    fetchApi("GET_SESSION").then((res) => {
      if (!active) return;
      if (!res.success || !res.user) {
        clearStoredUser();
        router.replace("/login");
        return;
      }
      setStoredUser(res.user);
      if (res.user.perfil !== "ADMIN") {
        router.replace("/professor");
      } else {
        setAuthorized(true);
      }
    });

    return () => {
      active = false;
    };
  }, [router]);

  if (!authorized) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-sky-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <ErrorBoundary sectionName="Barra de Navegação">
        <Navbar />
      </ErrorBoundary>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <ErrorBoundary sectionName="Área Administrativa" resetKeys={[pathname]}>
          {children}
        </ErrorBoundary>
      </main>
    </div>
  );
}
