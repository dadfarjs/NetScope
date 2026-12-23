import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/settings/settings")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="mt-20">
      Hello "/settings"! <Link to="/">Home</Link>
    </div>
  );
}
