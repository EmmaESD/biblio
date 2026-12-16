export function ErrorList({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null
  return (
    <ul className="list-disc space-y-1 rounded-lg bg-red-50 py-3 pr-4 pl-8 text-sm text-red-700">
      {errors.map((msg) => (
        <li key={msg}>{msg}</li>
      ))}
    </ul>
  )
}
