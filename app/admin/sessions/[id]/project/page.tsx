import ProjectorView from "@/components/ProjectorView";

export const dynamic = "force-dynamic";

export default function SessionProjectorPage({
  params,
}: {
  params: { id: string };
}) {
  return <ProjectorView sessionId={params.id} />;
}
