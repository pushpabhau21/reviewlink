export default function Loading() {
  return <div aria-busy="true" aria-label="Loading your workspace" className="space-y-8"><div><div className="skeleton h-9 w-56"/><div className="skeleton mt-3 h-4 w-72 max-w-full"/></div><div className="grid gap-5 sm:grid-cols-3"><div className="skeleton h-48 sm:col-span-2"/><div className="skeleton h-48"/></div><div className="grid gap-5 sm:grid-cols-2"><div className="skeleton h-72"/><div className="skeleton h-72"/></div></div>;
}
