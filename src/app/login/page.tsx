import { LoginForm } from "./login-form";

export const metadata = { title: "Iniciar sesión · INVICTOS" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="flex min-h-dvh flex-wrap bg-bg">
      <section className="hidden min-h-dvh flex-1 basis-[480px] flex-col justify-between bg-[#0A0A0A] p-14 text-white lg:flex">
        <span className="text-[15px] font-bold tracking-[.34em]">INVICTOS</span>
        <div className="flex max-w-lg flex-col gap-5">
          <h1 className="text-5xl leading-[1.05] font-semibold tracking-tight">
            Cada joven,
            <br />
            cada semana.
          </h1>
          <p className="text-lg leading-relaxed text-[#A3A3A3]">Asistencia, notas y seguimiento de tu sede, en un solo lugar.</p>
        </div>
        <p className="text-[13px] text-[#8F8F8F]">Grupo de jóvenes Invictos</p>
      </section>
      <section className="flex flex-1 basis-[480px] items-center justify-center px-7 py-16">
        <div className="flex w-full max-w-[380px] flex-col gap-10">
          <div className="flex flex-col items-center gap-3.5 text-center lg:items-start lg:text-left">
            <div className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-ink text-[26px] font-bold text-inverse lg:hidden">I</div>
            <h1 className="pl-[.34em] text-3xl font-bold tracking-[.34em] lg:hidden">INVICTOS</h1>
            <h2 className="hidden text-3xl font-semibold tracking-tight lg:block">Iniciar sesión</h2>
            <p className="text-base text-muted">Qué bueno verte de nuevo</p>
          </div>
          <LoginForm next={next} />
          <p className="text-center text-[13px] leading-relaxed text-muted">
            ¿No tenés cuenta? Pedile al administrador de tu sede que te mande una invitación.
          </p>
        </div>
      </section>
    </div>
  );
}
