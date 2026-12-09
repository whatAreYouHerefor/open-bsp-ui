import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import SectionHeader from "@/components/SectionHeader";
import { useTranslation } from "@/hooks/useTranslation";
import { useCreateOrganization } from "@/queries/useOrganizations";
import useBoundStore from "@/stores/useBoundStore";
import { useForm } from "react-hook-form";
import SectionBody from "@/components/SectionBody";
import type { OrganizationInsert } from "@/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/queries/queryKeys";
import { supabase } from "@/supabase/client";
import SectionFooter from "@/components/SectionFooter";
import Button from "@/components/Button";

export const Route = createFileRoute("/_auth/settings/organization/new")({
  component: NewOrganization,
  validateSearch: (search): { purchase?: string } => ({
    purchase: typeof search.purchase === "string" ? search.purchase : undefined,
  }),
});

function NewOrganization() {
  const { translate: t } = useTranslation();
  const navigate = useNavigate();
  const createOrg = useCreateOrganization();
  const { purchase } = Route.useSearch();
  const queryClient = useQueryClient();
  const setActiveOrg = useBoundStore((state) => state.ui.setActiveOrg);

  const claim = useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase.rpc("claim_teams_purchase", {
        p_session_id: purchase!,
        p_name: name,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (id) => {
      setActiveOrg(id);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.organizations.all(),
      });
    },
  });

  const {
    register,
    handleSubmit,
    formState: { isValid },
  } = useForm<OrganizationInsert>();

  if (purchase && claim.isSuccess) {
    return (
      <>
        <SectionHeader title={t("Configura tu espacio de trabajo")} />
        <SectionBody>
          <ol className="list-decimal space-y-3 pl-5">
            <li>{t("Organización creada")}</li>
            <li>
              <Link to="/integrations/whatsapp/onboarding/new">
                {t("Conectar un número de WhatsApp")}
              </Link>
            </li>
            <li>
              {t("CMX se pondrá en contacto para definir tu flujo inicial.")}
            </li>
          </ol>
        </SectionBody>
      </>
    );
  }

  return (
    <>
      <SectionHeader title={t("Nueva organización")} closeButton={true} />

      <SectionBody>
        <form
          id="create-organization-form"
          onSubmit={handleSubmit((data) => {
            if (purchase) {
              claim.mutate(data.name);
              return;
            }
            createOrg.mutate(data, {
              onSuccess: (org) => {
                setActiveOrg(org.id);
                void navigate({ to: "/conversations" });
              },
            });
          })}
        >
          <p>
            {t(
              "Tu organización es el espacio de trabajo donde colaboras con tu equipo.",
            )}
          </p>

          <label>
            <div className="label">{t("Nombre")}</div>
            <input
              className="text"
              placeholder={t("Nombre de la organización")}
              {...register("name", { required: true })}
            />
          </label>
          {claim.isError && (
            <p role="alert">
              {t(
                "No se pudo abrir la compra. Verifica que usas el correo del pago.",
              )}
            </p>
          )}
        </form>
      </SectionBody>

      <SectionFooter>
        <Button
          form="create-organization-form"
          type="submit"
          invalid={!isValid}
          loading={createOrg.isPending || claim.isPending}
          className="primary"
        >
          {createOrg.isPending ? "..." : t("Crear")}
        </Button>
      </SectionFooter>
    </>
  );
}
