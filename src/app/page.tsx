"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/lib/auth";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      router.replace("/login");
    } else if (user.perfil === "ADMIN") {
      router.replace("/admin");
    } else {
      router.replace("/professor");
    }
  }, [router]);

  return (
    <div className="flex-1 flex items-center justify-center bg-slate-100">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-sky-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-600 font-medium text-sm">Carregando sistema escolar...</p>
      </div>
    </div>
  );
}
