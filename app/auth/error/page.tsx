export default function AuthErrorPage() {
  return (
    <div className="space-y-4 text-center">
      <h1 className="text-2xl font-bold">Problema con tu cuenta</h1>
      <p className="text-foreground/60">
        Tu cuenta existe pero no tiene un perfil asociado. Contacta a soporte.
      </p>
      <a href="/auth/login" className="text-sm underline">
        Volver al login
      </a>
    </div>
  );
}
