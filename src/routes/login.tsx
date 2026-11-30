import { ThemeToggle } from "@/shared/theme/ThemeToggle";
import { GoTicketLogo } from "@/components/common/GoTicketLogo";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck, LogIn, MessageCircle, Zap, Eye, EyeOff, Clock } from "lucide-react";
import { useAuth, useSession } from "@/modules/identity/application/use-session";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

/**
 * Login real con correo + contraseña (docs/spec/06_BACKEND_GAPS.md §1.b).
 * El backend valida las credenciales y deja una cookie httpOnly de sesión —
 * este componente nunca guarda ni maneja el token directamente.
 */
function LoginPage() {
  const navigate = useNavigate();
  const session = useSession();
  const { login, loggingIn, loginError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const sessionNotice =
    typeof window !== "undefined"
      ? (() => {
          const reason = new URLSearchParams(window.location.search).get("reason");
          if (reason === "inactivity") {
            return "Tu sesión se cerró automáticamente por inactividad. Vuelve a iniciar sesión para continuar atendiendo casos.";
          }
          if (reason === "tab_closed") {
            return "Tu sesión anterior finalizó al cerrarse la pestaña. Inicia sesión nuevamente.";
          }
          return null;
        })()
      : null;

  useEffect(() => {
    if (session) navigate({ to: session.landing });
  }, [session, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const agent = await login(email.trim(), password);
      const landing = agent.role === "agent" ? "/bandeja" : "/";
      void navigate({ to: landing });
    } catch {
      // el error ya queda expuesto via loginError (loginMutation.error)
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans grid lg:grid-cols-2 relative">
      {/* Selector de tema rápido en login */}
      <div className="absolute top-4 right-4 z-30">
        <ThemeToggle variant="dropdown" />
      </div>
      <div className="hidden lg:flex flex-col justify-between p-12 bg-card border-r border-border relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04] bg-[radial-gradient(circle_at_20%_20%,var(--color-primary)_0,transparent_50%),radial-gradient(circle_at_80%_80%,var(--color-primary)_0,transparent_50%)]" />
        <div className="relative">
          <GoTicketLogo size="lg" showSubtitle={true} />
        </div>

        <div className="relative space-y-6 max-w-md">
          <h2 className="text-3xl font-bold tracking-tight leading-tight">
            Orquesta soporte, facturación y ventas con agentes de IA sobre WhatsApp.
          </h2>
          <div className="space-y-3">
            <Feature icon={MessageCircle} label="Bandeja unificada + handover humano" />
            <Feature icon={Zap} label="Motor de casos con escalación y auditoría real" />
            <Feature icon={ShieldCheck} label="Sesión protegida con inicio de sesión real" />
          </div>
        </div>

        <div className="relative text-[10px] text-muted-foreground tracking-widest uppercase">
          v2.0 · GoTicket · Sistema de Comunicación Interna © 2026
        </div>
      </div>

      <div className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8">
            <GoTicketLogo size="md" showSubtitle={true} />
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight">Inicia sesión</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Usa el correo y la contraseña que te dio tu administrador.
            </p>
          </div>

          {sessionNotice && (
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
              <Clock className="size-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>{sessionNotice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-xs space-y-1">
              <span className="font-bold uppercase tracking-wide text-muted-foreground">
                Correo
              </span>
              <input
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu.correo@empresa.com"
                className="w-full px-3 py-2.5 rounded-md border border-border bg-card text-sm outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>
            <label className="block text-xs space-y-1">
              <span className="font-bold uppercase tracking-wide text-muted-foreground">
                Contraseña
              </span>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 pr-10 rounded-md border border-border bg-card text-sm outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground focus:outline-none cursor-pointer"
                  aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </label>

            {loginError && (
              <p className="text-xs text-danger bg-danger/5 border border-danger/20 rounded-md px-3 py-2">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn || !email.trim() || !password}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-md bg-primary text-primary-foreground text-sm font-bold disabled:opacity-40"
            >
              <LogIn className="size-4" />
              {loggingIn ? "Entrando…" : "Entrar"}
            </button>
          </form>

          <p className="mt-6 text-[11px] text-muted-foreground text-center">
            ¿Olvidaste tu contraseña? Pide a un administrador que te la restablezca desde "Agentes".
          </p>
        </div>
      </div>
    </div>
  );
}

function Feature({ icon: Icon, label }: { icon: typeof ShieldCheck; label: string }) {
  return (
    <div className="flex items-center gap-3 text-sm text-muted-foreground">
      <div className="size-8 rounded-md bg-primary/10 text-primary grid place-items-center shrink-0">
        <Icon className="size-4" />
      </div>
      {label}
    </div>
  );
}
