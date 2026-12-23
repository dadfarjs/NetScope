import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/history/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="mt-20">
      Hello "/history"! <Link to="/">Home</Link>
    </div>
  );
}
