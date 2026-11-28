export default function Loading() {
  return (
    <main aria-busy="true" aria-label="Cargando" className="mx-auto flex min-h-dvh max-w-xl animate-pulse flex-col gap-7 px-5 pt-16 pb-10 lg:pt-24">
      <div className="flex flex-col gap-3">
        <p className="text-[11px] font-bold tracking-[.3em]">INVICTOS</p>
        <div className="mt-2 h-9 w-56 rounded-xl bg-surface" />
        <div className="h-9 w-72 max-w-full rounded-xl bg-surface" />
      </div>
      <div className="flex flex-col gap-3">
        <div className="h-[90px] rounded-[20px] bg-surface" />
        <div className="h-[90px] rounded-[20px] bg-surface" />
      </div>
    </main>
  );
}
