import { createFileRoute } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { AppShell } from "@/app/shell/AppShell";
import { QualityCopilotPanel } from "@/modules/quality/ui/QualityCopilotPanel";

export const Route = createFileRoute("/asistente")({
  component: AsistentePage,
});

function AsistentePage() {
  return (
    <AppShell title="Asistente IA Operativo" icon={Sparkles}>
      <QualityCopilotPanel fullHeight />
    </AppShell>
  );
}
