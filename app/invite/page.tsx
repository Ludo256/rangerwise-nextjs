import type { Metadata } from "next";
import { Suspense } from "react";
import { InvitationView, type InvitationViewState } from "@/app/components/onboarding/invitation-view";
import { backendApi, BackendApiError } from "@/src/lib/backend-api";
import { isInvitationId, type PersonalInvitation } from "@/src/lib/invitations";
import { readAllPages } from "@/src/lib/organization-members";

export const metadata: Metadata = { title: "Invitation | RangerWise" };

async function InvitationContent({ searchParams }: Pick<PageProps<"/invite">, "searchParams">) {
  const { id } = await searchParams;
  if (id !== undefined && !isInvitationId(id)) return <InvitationView state={{ kind: "invalid" }} />;

  let state: InvitationViewState;
  try {
    state = id
      ? { kind: "detail", invitation: await backendApi<PersonalInvitation>(`/me/invitations/${id}`) }
      : { kind: "list", invitations: await readAllPages<PersonalInvitation>("/me/invitations") };
  } catch (error) {
    if (error instanceof BackendApiError && error.status === 401) {
      state = { kind: "signIn", id };
    } else if (error instanceof BackendApiError && error.status === 403) {
      state = { kind: "forbidden" };
    } else if (id && error instanceof BackendApiError && [400, 404, 410].includes(error.status)) {
      state = { kind: "invalid" };
    } else {
      console.error("Could not load invitations");
      state = { kind: "failed" };
    }
  }
  return <InvitationView state={state} />;
}

export default function InvitePage({ searchParams }: PageProps<"/invite">) {
  return (
    <Suspense fallback={<InvitationView state={{ kind: "loading" }} />}>
      <InvitationContent searchParams={searchParams} />
    </Suspense>
  );
}