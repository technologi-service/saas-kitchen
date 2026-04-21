# CLAUDE.local.md — Preferencias Personales

> **⚠️ IMPORTANTE:** Este archivo NO se sube a git. Usa `.gitignore` para mantenerlo privado.

Este archivo contiene:
- Claves API locales (Stripe, Resend, etc.)
- Preferencias personales de desarrollo
- Variables de entorno sensibles
- Notas de contexto específico para esta máquina

## Variables Locales

```bash
# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLIC_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Resend (email)
RESEND_API_KEY=re_...

# Supabase
SUPABASE_URL=https://...supabase.co
SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
```

## Preferencias de Desarrollo

- **Bundle analyzer:** Usar Turbopack built-in (sin next-bundle-analyzer)
- **Database:** Supabase cloud (PostgreSQL)
- **Testing:** Testing Library + Vitest (cuando sea necesario)

## Notas Contexto Local

_Agregar aquí notas de desarrollo específicas, bugs conocidos, etc._

