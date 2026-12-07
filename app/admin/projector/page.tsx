import ProjectorView from "@/components/ProjectorView";

export const dynamic = "force-dynamic";

export default function AdminProjectorPage({
  searchParams,
}: {
  searchParams?: { sessionId?: string };
}) {
  return <ProjectorView sessionId={searchParams?.sessionId} />;
}
