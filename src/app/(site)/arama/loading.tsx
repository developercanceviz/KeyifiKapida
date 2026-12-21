// Real loading state for search navigations; skeleton keeps the result layout.
export default function SearchLoading() {
  return (
    <div className="container-site py-12" role="status" aria-label="Sonuçlar yükleniyor">
      <div className="h-11 max-w-2xl animate-pulse rounded-lg bg-cream-100" />
      <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <li key={i} className="overflow-hidden rounded-card border border-line bg-white">
            <div className="aspect-[4/5] animate-pulse bg-cream-100" />
            <div className="space-y-2 p-4">
              <div className="h-3 w-1/3 animate-pulse rounded bg-cream-100" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-cream-100" />
            </div>
          </li>
        ))}
      </ul>
      <span className="sr-only">Yükleniyor…</span>
    </div>
  );
}
