---
name: sigma-frontend-web
description: >-
  Use this skill when implementing, refactoring, or debugging web UI features,
  pages, forms, tables, API clients, routes, permissions, or Vitest tests in
  apps/web (React 19, Vite 8, TypeScript, TanStack Router/Query/Table/Form,
  Tailwind CSS 4, shadcn/ui base-nova sobre @base-ui/react, Zustand, Zod).
---

# SIGMA Frontend Web Engineer (`apps/web`)

## Estructura y Convenciones

El frontend web vive en `apps/web/src/` (alias `@/*` → `src/*`) y refleja los módulos del backend:

- `app/`: Configuración (`config/routes.ts`, `config/api.config.ts`, `config/env.ts`), providers (`providers/`), QueryClient y `queryDefaultOptions` (`query/`), stores Zustand (`store/auth.store.ts`) y router (`router/`).
- `layouts/dashboard-layout/`: Layout principal, sidebar/header, breadcrumbs, tabs, `CommandPalette` (`⌘K / Ctrl+K` exclusivo) y navegación basada en menús dinámicos.
- `modules/<modulo>/<feature>/`: Estructura estándar por funcionalidad:
  - `api/`: Endpoints/services (`*.service.ts`), query keys/options (`*.queries.ts`), mutaciones (`*.mutations.ts`) y tipos (`*.types.ts`).
  - `schemas/`: Esquemas de validación Zod v4 y tipos inferidos.
  - `components/`: Diálogos, formularios, tablas, badges y subcomponentes del feature (**un componente principal por archivo**).
  - `pages/`: Vistas completas consumidas por las rutas (**un `export function ...Page` por archivo**).
  - `hooks/`: Hooks locales del feature.
  - `lib/`: Utilidades puras del feature (mapeos, formateadores, constantes) separadas de los `.tsx`.
- `routes/`: Rutas basadas en archivos con TanStack Router (`__root.tsx`, `login.tsx`, `_dashboard.tsx`, `_dashboard/<modulo>/...`). **Nunca editar manualmente `src/app/router/routeTree.gen.ts`** (se autogenera por `@tanstack/router-plugin`).
- `shared/`: Primitivos UI (`components/ui` — shadcn `base-nova` sobre **`@base-ui/react`**, no Radix), componentes compuestos (`components/`), cliente HTTP y manejo de errores/archivos (`api/`), hooks (`hooks/`), utilidades (`lib/`, `utils/`) y tipos (`types/`).

## Reglas Clave

### 1. Gestor de paquetes y dependencias
- Usar siempre `pnpm` desde la raíz del monorepo (`pnpm --filter web ...`) para respetar el único `pnpm-lock.yaml` (`packageManager: pnpm@12.5.1`). No usar `npm` ni `yarn`.

### 2. Capa HTTP, contratos API y manejo de errores
- Verificar los DTOs y endpoints en `apps/api` antes de tipar requests/responses y esquemas Zod.
- Usar `http` (`@/shared/api`) y, para CRUDs estándar, reutilizar las fábricas `createResourceEndpoints`, `createResourceKeys`, `createCrudService` y `createCrudMutations` (`@/shared/api`).
- Respetar el contrato de paginación real del backend (`PageParams`: `page`, `size`, `sortBy`, `direction: "ASC" | "DESC"`, `q`; `PageResponse<T>`: `content`, `page`, `size`, `totalElements`, `totalPages`, `first`, `last`, `empty`). Evitar traer listas gigantes (`size: 100+`) para filtrar o calcular KPIs en cliente cuando exista filtro/agregado `/resumen` en servidor.
- **Errores tipados (`ApiError`):** El interceptor en `shared/api/interceptors.ts` **siempre rechaza con `ApiError`** (incluso para respuestas `Blob` JSON). Nunca usar `axios.isAxiosError(err)` ni `err?.response?.data?.message`; usar `unknown` junto con `isApiError(err)`, `isValidationError(err)` (`err.validationErrors`, `err.code`) y `getErrorMessage(err)`.
- **Archivos protegidos y PDFs:** Usar siempre `openPdfInNewTab`, `openProtectedFile`, `downloadProtectedFile`, `openOrDownloadProtectedFile`, `uploadImage` (`@/shared/api`) y `AuthenticatedImage` (`@/shared/components/authenticated-image`). Nunca abrir blobs tras un `await` sin crear la pestaña antes ni dejar `ObjectURL` sin revocar.
- **Workflows Flowable BPMN:** Al ejecutar acciones de tarea, enviar siempre `action.value || action.name` como `accionId` (nunca `action.variable`).

### 3. Fechas y zona horaria (`America/La_Paz`, UTC-4)
- Nunca usar `new Date().toISOString().split("T")[0]` para calcular "hoy" o filtros de fecha local (cambia el día después de las 20:00 en UTC-4).
- Usar siempre `toLocalDateKey()` (`YYYY-MM-DD`) y `toLocalDateTimeIso()` (`YYYY-MM-DDTHH:mm:ss`) de `@/shared/lib/date`.

### 4. Estado, datos y formularios
- **TanStack Query:** Para todo estado de servidor. No sobreescribir la política global de reintentos sin motivo (`query-options.ts` no reintenta errores `4xx`). Al mutar, invalidar **todas** las query keys afectadas (listados, detalles, `/resumen`, reportes y vistas derivadas).
- **Zustand:** Exclusivamente para estado de cliente/sesión (`useAuthStore`).
- **Formularios y tablas:** Usar **TanStack Form + Zod** y **TanStack Table** (`shared/components/data-table`). Mapear `ApiError.validationErrors` a los campos correspondientes cuando el backend devuelva `400`/`422`.

### 5. División de archivos y componentes reutilizables
- **Nunca concentrar varias páginas, pestañas, diálogos ni secciones grandes en un solo archivo.** Cada página consumida por una ruta vive en su propio `pages/<Nombre>Page.tsx` (`un solo export de página por archivo`) y cada bloque de UI (tabla, barra de filtros, tarjetas, diálogo, editor, item de lista) en su propio `components/<Nombre>.tsx`.
- La página es **delgada**: compone componentes, resuelve navegación y mantiene solo el estado de pantalla. No implementa tablas, formularios largos ni UI repetitiva inline.
- Extraer a `components/` cualquier fragmento que se use dos veces o que supere ~100 líneas; mover helpers, constantes y tipos puros a `lib/*.ts` o `*.utils.ts` (nunca exportarlos desde un `.tsx`).
- Solo pueden quedarse en el mismo archivo los subcomponentes privados y muy pequeños (por ejemplo, una tarjeta de 10 líneas). Si crecen o empiezan a reutilizarse, se separan.
- **Reutilizar primero `@/shared/components`** antes de crear uno nuevo; si el componente sirve a más de un feature, promoverlo a `shared/components/` con nombre genérico.
- Ejemplo aplicado en este repo: `DefinicionesFlowablePage.tsx`, `InstanciasFlowablePage.tsx`, `TareasFlowablePage.tsx` y `RegistroFlowablePage.tsx` son archivos independientes; `DefinitionsTab`, `InstancesTab`, `RegistroDialog`, `BpmnEditorDialog`, `PageHeader`/`FilterBar`/`Pager` y `buildProcessNodes` viven en `components/`.

### 6. UI, componentes compartidos y accesibilidad
- Reutilizar primero los componentes compartidos en `@/shared/components/`: `PageShell`, `PageTabs`, `FormDialog`, `FormSection`, `ConfirmDeleteDialog`, `EmptyState`, `ListSkeleton`, `StatusBadge`, `RowActions`, `SearchField`, `SegmentedRadioGroup`, `AuditInfo`, `ErrorBoundary`.
- **Selectores y autocomplete:** Preferir `OptionsCombobox` (enums/listas cerradas) y `CatalogoCombobox` / `CatalogoMultiSelect` (catálogos de `parametros`) frente a `ui/select` cuando se necesite búsqueda o consistencia con módulos normalizados.
- **Primitivos `@base-ui/react`:** Confirmar las props reales en `shared/components/ui/*` antes de usar patrones heredados de Radix (p. ej. `render` en lugar de `asChild`).
- **Estados obligatorios:** Toda vista y diálogo debe manejar explícitamente **carga** (skeleton/spinner), **error** (con acción de reintento, nunca disfrazado de estado vacío), **vacío** y **éxito** (`sonner`).
- **Modales con formularios largos:** el diálogo debe ser grande y **responsive**: `DialogContent` con `w-[calc(100%-1rem)]`, `sm:max-w-*` según la densidad y `max-h-[min(94dvh,60rem)]`. El contenido va siempre en `DialogBody` (`min-h-0 flex-1 overflow-y-auto overscroll-contain`), con `DialogHeader` y `DialogFooter` en `shrink-0`, para que los campos se vean completos y la cabecera/pie no se tapen. **Prohibido** fijar alturas pequeñas (p. ej. `56vh`) o dejar `overflow-hidden` sin área de scroll. Los grids de campos colapsan a una columna en móvil y usan `min-w-0` / `minmax(0,1fr)` para evitar cortes y superposiciones. `FormDialog` ya implementa este patrón: reutilizarlo cuando aplique.
- **Diálogos y accesibilidad:** Nunca usar `window.confirm()` ni `window.alert()`; usar `AlertDialog` / `ConfirmDeleteDialog`. Asociar `htmlFor`/`id`, `aria-invalid`, `aria-describedby` y `FieldError` por campo; respetar tokens semánticos OKLCH (`--primary`, `--success`, `--warning`, `--info`, `--destructive`, `sidebar-*`) sin colores hardcodeados ni `select-none` global.
- **Consistencia de tamaños y radios:** Seguir la tabla de medidas de **`sigma-ui-ux`** (`Button`, `Input`, `OptionsCombobox`/`CatalogoCombobox`, `FormDialog`, `PageShell`, `FormSection`). Todos los controles en una misma barra de filtros o fila de formulario deben compartir la misma altura y el mismo radio (no mezclar `h-8` con `h-10` ni `rounded-lg` con `rounded-xl` lado a lado).

### 7. Seguridad, rutas y permisos
- Registrar nuevas rutas en `src/app/config/routes.ts` y respetar los guardias de `src/routes/_dashboard.tsx` junto con `useAllowedNavItems`, `isAdminUser` y `isRouteAuthorized` (`@/shared/hooks/use-allowed-nav-items`).
- Si una acción exige rol/permiso específico en backend (ej. `ADMIN`), ocultar o deshabilitar también sus CTAs en UI en coherencia con el contrato del servidor.
- Mantener el flujo de sesión BFF y sanitización de `?redirect` (`login.tsx` / `redirect.ts`).

### 8. Calidad estricta (ESLint 10, React 19 y Vitest)
- Política **0 errores y 0 warnings** en ESLint, sin introducir `eslint-disable` ni `any` innecesarios.
- Respetar `react-hooks/rules-of-hooks` (nunca llamar hooks tras returns condicionales; dividir en wrapper + contenido si hace falta) y `react-hooks/exhaustive-deps` (`useMemo`/`useCallback`).
- Respetar `react-refresh/only-export-components`: mantener helpers puros, constantes y utilitarios en archivos `lib/*.ts` o `*.utils.ts`, fuera de archivos `.tsx` de componentes.
- **Pruebas automatizadas (Vitest + Testing Library):** Añadir o actualizar tests (`*.test.ts` / `*.test.tsx` junto al archivo) para utilitarios puros, schemas Zod, mapeos de filtros/errores, hooks y componentes interactivos críticos (`src/test/setup.ts`).

## Comandos de Validación (QA Gate Obligatorio)

Ejecutar siempre desde la raíz del monorepo antes de entregar cambios:

```bash
pnpm --filter web lint
pnpm --filter web test
pnpm --filter web build
```

Criterio mínimo de entrega: `eslint` con **0 errores y 0 warnings**, suite Vitest en verde y `tsc -b && vite build` sin errores.

## Colaboración Multi-Agente

- Consultar y mantener trazabilidad con `docs/requerimientos-mejoras.md`.
- Coordinar contratos HTTP/DTO/roles con **`sigma-backend`**, criterios visuales/accesibilidad/tokens con **`sigma-ui-ux`** y verificación transversal con **`sigma-qa`**.
