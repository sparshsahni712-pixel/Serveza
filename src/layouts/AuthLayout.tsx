import { Link, Outlet } from 'react-router-dom'
export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5 py-10">
      <Link to="/" className="mb-8 font-heading text-3xl font-bold">Serveza</Link>
      <div className="w-full max-w-md rounded-card border border-sand bg-white p-8"><Outlet /></div>
    </div>
  )
}
