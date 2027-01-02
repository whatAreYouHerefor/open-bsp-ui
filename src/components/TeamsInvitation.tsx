import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/supabase/client";
import useBoundStore from "@/stores/useBoundStore";

export default function TeamsInvitation({
  invitationId,
}: {
  invitationId: string;
}) {
  const [invite, setInvite] = useState<{
    email: string;
    organization_id: string;
    status: string;
  }>();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user?.email)
        throw new Error("Open the latest invitation from your email.");
      const { data } = await supabase
        .from("invitations")
        .select("email, organization_id, role, status")
        .eq("id", invitationId)
        .maybeSingle();
      if (
        !data ||
        data.email.toLowerCase() !== user.email.toLowerCase() ||
        data.role !== "member" ||
        !["pending", "accepted"].includes(data.status)
      )
        throw new Error(
          "This invitation is unavailable for the signed-in email.",
        );
      if (active) setInvite(data);
    }
    void load().catch((e: Error) => {
      if (active) setError(e.message);
    });
    return () => {
      active = false;
    };
  }, [invitationId]);

  async function accept(e: FormEvent) {
    e.preventDefault();
    if (!invite || busy) return;
    setBusy(true);
    setError("");
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user?.email?.toLowerCase() !== invite.email.toLowerCase())
        throw new Error("Reopen the invitation using the invited email.");
      if (invite.status === "pending") {
        if (!passwordSaved) {
          const { error } = await supabase.auth.updateUser({ password });
          if (error) throw error;
          setPasswordSaved(true);
          setPassword("");
        }
        await supabase
          .rpc("accept_invitation", { invitation_id: invitationId })
          .throwOnError();
      }
      const { data: member } = await supabase
        .from("agents")
        .select("id")
        .eq("user_id", user!.id)
        .eq("organization_id", invite.organization_id)
        .eq("role", "member")
        .is("deleted_at", null)
        .maybeSingle();
      if (!member)
        throw new Error("Workspace membership could not be confirmed.");
      useBoundStore.getState().ui.setActiveOrg(invite.organization_id);
      window.location.replace("/conversations");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not open the workspace. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="flex flex-col gap-6 justify-center items-center min-h-dvh bg-background">
      <strong className="text-primary text-4xl">CMX</strong>
      <h1>Set up your Conversia login</h1>
      {invite && (
        <form onSubmit={accept} className="login-form">
          <p>{invite.email}</p>
          {invite.status === "pending" && !passwordSaved && (
            <label>
              Choose a password
              <input
                className="text"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          <button className="primary" disabled={busy}>
            {invite.status === "accepted"
              ? "Open workspace"
              : "Accept invitation and open workspace"}
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
