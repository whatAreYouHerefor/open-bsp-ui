import { createFileRoute } from "@tanstack/react-router";
import TeamsInvitation from "@/components/TeamsInvitation";
import { useState } from "react";
import { supabase } from "@/supabase/client";
import { useTranslation } from "@/hooks/useTranslation";
import { GoogleOutlined, GithubOutlined } from "@ant-design/icons";

type OAuthProvider = "google" | "github";

export const Route = createFileRoute("/login")({
  validateSearch: (
    search,
  ): { redirect?: string; email?: string; teamInvite?: string } => ({
    redirect: (search.redirect as string) || undefined,
    teamInvite:
      typeof search.teamInvite === "string" ? search.teamInvite : undefined,
    email: (search.email as string) || undefined,
  }),
  component: Login,
});

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const { redirect, teamInvite } = Route.useSearch();
  const [sendingLink, setSendingLink] = useState(false);
  const setupUrl =
    redirect && URL.canParse(redirect, window.location.origin)
      ? new URL(redirect, window.location.origin)
      : null;
  const isTeamsSetup =
    setupUrl?.origin === window.location.origin &&
    setupUrl.pathname === "/settings/organization/new" &&
    setupUrl.searchParams.has("purchase");
  const googleEnabled = import.meta.env.VITE_ENABLE_GOOGLE_LOGIN === "true";
  const githubEnabled = import.meta.env.VITE_ENABLE_GITHUB_LOGIN === "true";

  const { translate: t } = useTranslation();

  async function handleLogInWithOauth(provider: OAuthProvider) {
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: window.location.origin + (redirect || "/"),
      },
    });
  }

  async function resendTeamsLink() {
    if (!isTeamsSetup || !setupUrl || !email) return;
    setSendingLink(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: setupUrl.toString(),
      },
    });
    setSendingLink(false);
    setMessage(
      error
        ? t("No se pudo solicitar el enlace. Intenta de nuevo más tarde.")
        : t("Revisa tu correo para abrir el enlace de acceso."),
    );
  }

  async function handleLogInWithEmail(e?: React.FormEvent) {
    if (e) e.preventDefault();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(t("¡Credenciales inválidas!"));
    } else {
      setEmail("");
      setPassword("");
    }
  }

  if (teamInvite) return <TeamsInvitation invitationId={teamInvite} />;

  return (
    <div className="flex flex-col gap-9 justify-center items-center bg-background text-foreground h-dvh w-screen">
      <div className="text-primary tracking-tighter font-bold text-[36px]">
        CMX
      </div>

      <div className="flex flex-col gap-3 w-[250px]">
        {googleEnabled && (
          <button
            type="button"
            className="primary bg-blue-500 hover:bg-blue-400 text-white w-full border-none"
            onClick={() => handleLogInWithOauth("google")}
          >
            <GoogleOutlined /> {t("Continuar con Google")}
          </button>
        )}

        {githubEnabled && (
          <button
            type="button"
            className="primary bg-gray-900 hover:bg-gray-800 text-white w-full border-none"
            onClick={() => handleLogInWithOauth("github")}
          >
            <GithubOutlined /> {t("Continuar con GitHub")}
          </button>
        )}

        <div
          className={`border-b border-border w-full ${googleEnabled || githubEnabled ? "" : "hidden"}`}
        />

        <form onSubmit={handleLogInWithEmail} className="login-form">
          <label>
            <div className="label">{t("Correo electrónico")}</div>
            <input
              className="text"
              placeholder="usted@empresa.com"
              type="email"
              autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
              value={email}
            />
          </label>

          <label>
            <div className="label">{t("Contraseña")}</div>
            <input
              className="text"
              placeholder="******"
              type="password"
              autoComplete="current-password"
              onChange={(e) => setPassword(e.target.value)}
              value={password}
            />
          </label>

          {isTeamsSetup && (
            <button
              type="button"
              disabled={!email || sendingLink}
              onClick={resendTeamsLink}
            >
              {t("Enviar enlace de acceso")}
            </button>
          )}
          {message && (
            <div className="self-center text-destructive text-md">
              {message}
            </div>
          )}

          <button type="submit" className="primary w-full mt-[16px]">
            {t("Entrar")}
          </button>
        </form>
      </div>
    </div>
  );
}
