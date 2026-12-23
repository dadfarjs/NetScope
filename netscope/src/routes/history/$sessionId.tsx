import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/history/$sessionId')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/history/$sessionId"!</div>
}
