/** Shown the instant a screen is tapped, while its data loads. */
export default function Loading() {
  return (
    <main aria-busy="true" aria-label="Cargando" className="mx-auto flex max-w-5xl animate-pulse flex-col gap-5 px-5 pt-14 lg:px-10 lg:pt-8">
      <div className="flex flex-col gap-2.5">
        <div className="h-3.5 w-28 rounded-full bg-surface" />
        <div className="h-9 w-48 rounded-xl bg-surface" />
      </div>
      <div className="h-12 rounded-[14px] bg-surface" />
      <div className="flex flex-col gap-2.5">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-[76px] rounded-2xl bg-surface" />
        ))}
      </div>
    </main>
  );
}
