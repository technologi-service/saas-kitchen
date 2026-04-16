# STYLING.md — Reglas de UI/Tailwind CSS

Este documento define las guías de estilo, temas, componentes y patrones de diseño.

## Stack de UI

- **Tailwind CSS v4** — Utility-first CSS framework
- **Shadcn/UI** — Componentes de alta calidad (usa `@base-ui/react`, NO Radix)
- **Sonner** — Toast notifications (ya en `app/layout.tsx`)
- **Iconos:** Lucide React (por defecto en shadcn)

---

## Configuración de Tailwind

### Estructura de CSS

Tailwind v4 en este proyecto está configurado así:

```css
/* globals.css */
@import "tailwindcss";

@theme {
  /* Variables de tema aquí */
  --color-primary: #3b82f6;
  --color-secondary: #10b981;
}
```

**NO usar:**
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

Eso es v3. En v4, `@import "tailwindcss"` lo hace automáticamente.

### PostCSS

Está configurado vía `@tailwindcss/postcss`. No hay `tailwind.config.js` para temas globales — usa CSS variables.

---

## Paleta de Colores

### Colores Base

| Color | Hex | Uso |
|---|---|---|
| Primary | `#3b82f6` | Botones principales, links |
| Secondary | `#10b981` | Acciones positivas, confirmación |
| Danger | `#ef4444` | Eliminación, errores |
| Warning | `#f59e0b` | Advertencias, atención |
| Neutral | `#6b7280` | Texto secundario, borders |
| Background | `#ffffff` / `#0f172a` | Fondo (light/dark) |

### Dark Mode

Dark mode se activa vía Tailwind automáticamente:

```typescript
// app/layout.tsx
<html className="dark">
  {/* Dark mode activado */}
</html>
```

Usa `dark:` prefix en Tailwind:

```tsx
<div className="bg-white dark:bg-slate-900 text-black dark:text-white">
  Content
</div>
```

---

## Componentes Shadcn/UI

### Instalación

```bash
npx shadcn-ui@latest add button
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add form
```

### Ubicación

```
components/
├── ui/
│   ├── button.tsx         # Shadcn component
│   ├── dialog.tsx
│   └── ...
└── shared/
    ├── Header.tsx         # Componentes personalizados
    └── ...
```

### Uso de Base UI — Prop `render`

**IMPORTANTE:** Shadcn en este proyecto usa `@base-ui/react`, NO Radix. El método de composición es distinto.

❌ **INCORRECTO (Radix/asChild):**
```typescript
import { Button } from '@/components/ui/button';
import { Link } from 'next/link';

<Button asChild>
  <Link href="/menu">Ir a Menú</Link>
</Button>
```

✅ **CORRECTO (Base UI/render):**
```typescript
import { Button } from '@/components/ui/button';
import { Link } from 'next/link';

<Button render={<Link href="/menu" />}>
  Ir a Menú
</Button>
```

---

## Utilidades CSS

### Espaciado

Usar Tailwind utilities estándar:

```tsx
// Padding
<div className="p-4">     {/* 1rem padding */}
<div className="px-6">    {/* Horizontal */}
<div className="py-8">    {/* Vertical */}

// Margin
<div className="m-4">
<div className="mb-2">    {/* Bottom */}
<div className="mt-6">    {/* Top */}
```

### Layout

```tsx
// Flexbox
<div className="flex items-center justify-between gap-4">
  Content
</div>

// Grid
<div className="grid grid-cols-3 gap-4">
  {items.map(item => <div key={item.id}>{item.name}</div>)}
</div>

// Responsive
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
  Responsive cols
</div>
```

### Tipografía

```tsx
// Heading
<h1 className="text-3xl font-bold">Title</h1>
<h2 className="text-2xl font-semibold">Subtitle</h2>

// Body
<p className="text-base text-gray-700">Paragraph</p>
<p className="text-sm text-gray-500">Small text</p>

// Links
<a href="#" className="text-blue-600 hover:underline">Link</a>
```

---

## Patrones Comunes

### Formulario

```tsx
'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function Form() {
  const [state, formAction, isPending] = useActionState(
    async (prevState, formData) => {
      // Server action
      const result = await createItem(formData);
      return result;
    },
    null
  );

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="block text-sm font-medium">Name</label>
        <Input name="name" type="text" />
      </div>
      
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Creating...' : 'Create'}
      </Button>
      
      {state?.error && (
        <p className="text-red-600">{state.error}</p>
      )}
    </form>
  );
}
```

### Modal/Dialog

```tsx
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function Modal() {
  return (
    <Dialog>
      <DialogTrigger render={<Button>Open</Button>} />
      <DialogContent>
        <DialogTitle>Dialog Title</DialogTitle>
        <DialogDescription>Description here</DialogDescription>
        {/* Content */}
      </DialogContent>
    </Dialog>
  );
}
```

### Tabla

```tsx
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';

export default function DataTable({ items }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Price</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map(item => (
          <TableRow key={item.id}>
            <TableCell>{item.name}</TableCell>
            <TableCell>${item.price}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
```

---

## Estructura de Componentes

### Componentes Globales

```
components/shared/
├── Header.tsx
├── Sidebar.tsx
├── Footer.tsx
├── Navbar.tsx
└── ...
```

Acceso desde cualquier parte:
```typescript
import { Header } from '@/components/shared/Header';
```

### Componentes Privados por Ruta

```
app/admin/menu/
├── _components/
│   ├── MenuForm.tsx
│   ├── ProductCard.tsx
│   └── ...
├── page.tsx
└── _actions.ts
```

Acceso solo dentro de la ruta:
```typescript
import { MenuForm } from './_components/MenuForm';
```

---

## Tokens y Temas

### CSS Variables

En `globals.css`:

```css
@theme {
  --color-primary: #3b82f6;
  --color-secondary: #10b981;
  --color-danger: #ef4444;
  --font-family-sans: system-ui, sans-serif;
}
```

Uso:
```tsx
<div className="bg-[var(--color-primary)]">
  Primary themed
</div>
```

---

## Responsive Design

Breakpoints por defecto de Tailwind:

| Breakpoint | Min Width | Prefix |
|---|---|---|
| Mobile | 0px | (ninguno) |
| Tablet | 768px | `md:` |
| Desktop | 1024px | `lg:` |
| Large | 1280px | `xl:` |

Ejemplo:

```tsx
<div className="text-base md:text-lg lg:text-xl">
  Responsive typography
</div>

<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
  Responsive grid
</div>
```

---

## Animaciones

Tailwind tiene animaciones built-in:

```tsx
<div className="animate-spin">Loading...</div>
<div className="animate-pulse">Pulsing</div>
<div className="transition duration-200 ease-in-out hover:opacity-80">
  Smooth hover
</div>
```

---

## Accesibilidad

- Usar `aria-label` para iconos sin texto
- Usar `aria-live` para regiones dinámicas
- Mantener contraste de colores (WCAG AA+)
- Teclado navegable (todos los botones accesibles)

Ejemplo:

```tsx
<button 
  className="p-2 hover:bg-gray-100 rounded"
  aria-label="Close dialog"
>
  <X size={20} />
</button>
```

---

## Validación — Checklist de Estilos

- [ ] Usar Tailwind utilities, no CSS custom
- [ ] Composición Shadcn con `render`, no `asChild`
- [ ] Dark mode vía `dark:` prefix
- [ ] Responsive design (mobile-first)
- [ ] Contraste de colores accesible
- [ ] Componentes privados en `_components/`
- [ ] Sin archivos CSS custom (usar Tailwind)
