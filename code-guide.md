# Next.js Coding Standards & Architecture Guide

> **Purpose:** This document defines the coding patterns, architecture, and best practices for building scalable, maintainable Next.js (App Router) + TypeScript frontends. Every team member must follow these standards to ensure consistency across the codebase.

---

## Table of Contents

1. [Core Stack](#1-core-stack)
2. [Project Structure](#2-project-structure)
3. [Routing & Route Groups](#3-routing--route-groups)
4. [Naming Conventions](#4-naming-conventions)
5. [TypeScript Practices](#5-typescript-practices)
6. [Import Conventions](#6-import-conventions)
7. [Component Design Patterns](#7-component-design-patterns)
8. [Form Patterns](#8-form-patterns)
9. [API Service Layer](#9-api-service-layer)
10. [Server vs Client Data Fetching](#10-server-vs-client-data-fetching)
11. [State Management](#11-state-management)
12. [Authentication & Route Protection](#12-authentication--route-protection)
13. [Error, Loading & Empty States](#13-error-loading--empty-states)
14. [Styling System](#14-styling-system)
15. [Providers Architecture](#15-providers-architecture)
16. [Performance Best Practices](#16-performance-best-practices)
17. [Accessibility Standards](#17-accessibility-standards)
18. [Testing Standards](#18-testing-standards)
19. [Linting & Code Quality](#19-linting--code-quality)
20. [Environment & Configuration](#20-environment--configuration)
21. [Git & Code Review Standards](#21-git--code-review-standards)
22. [Best Practices Summary](#22-best-practices-summary)
23. [Feature Development Workflow](#23-feature-development-workflow)

---

## 1. Core Stack

| Concern | Library | Notes |
|---------|---------|-------|
| Framework | Next.js (App Router) | Server components by default |
| Language | TypeScript (strict mode) | No `any` without justification |
| Styling | Tailwind CSS v4 | Utility-first, no inline styles |
| UI Components | shadcn/ui (Radix-based) | Use `npx shadcn@latest add <component>`. Customize via CSS variables, never edit generated files directly |
| Forms | React Hook Form | RHF wrappers for all fields (`components/form/rhf-*.tsx`) |
| Global State | **Zustand** | Auth state, UI state (sidebar, theme). Use `persist` middleware for auth. Export selector hooks |
| Server State | TanStack Query | All async data fetching on client |
| HTTP Client | Axios | Centralized instance with interceptors (`lib/axios.ts`) |
| Animations | Framer Motion | Selective use only |
| Validation | Zod | Schema validation for forms & API types |

### shadcn/ui Rules
- **Never** write custom primitive components (Button, Input, Label, Card, etc.) — always use `npx shadcn@latest add <name>`.
- Customize shadcn tokens via CSS variables in `globals.css` — do **not** edit files inside `components/ui/` directly unless adding project-specific variants.
- CRM design tokens (`--crm-primary`, `--crm-border`, etc.) are mapped to shadcn's `--primary`, `--border`, etc. in `:root`.
- All shadcn components live in `src/components/ui/` (lowercase filenames — shadcn convention).

### Zustand Rules
- **Auth state lives in Zustand** (`stores/auth.store.ts`) with `persist` middleware — user object is stored in `localStorage` (token stays in HTTP-only cookie).
- Export **selector hooks** from the store file, not raw `useAuthStore` in components:
  ```ts
  export const useAuthUser = () => useAuthStore((s) => s.user);
  export const useIsAuthenticated = () => useAuthStore((s) => s.isAuthenticated);
  export const useAuthActions = () => useAuthStore((s) => ({ setUser: s.setUser, clearAuth: s.clearAuth }));
  ```
- **Global UI state** (sidebar open/closed) lives in `stores/ui.store.ts`.
- **Do not** put server/async data in Zustand — TanStack Query handles that cache.
- **Do not** put form state in Zustand — React Hook Form handles that.

### Standard Scripts

```bash
npm run dev       # Start development server
npm run build     # Production build
npm run start     # Start production server
npm run lint      # ESLint check
npm run type-check  # TypeScript type check (no emit)
```

---

## 2. Project Structure

```
src/
├── app/                    # Next.js App Router — routes, layouts, pages, API routes
│   ├── (public)/           # Unauthenticated pages (login, register, landing)
│   ├── (protected)/        # Authenticated pages (dashboard, profile, settings)
│   ├── api/                # Route handlers (Next.js API routes)
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Root page
│   ├── error.tsx           # Global error boundary
│   ├── not-found.tsx       # 404 page
│   └── loading.tsx         # Global loading UI
│
├── components/
│   ├── ui/                 # Base primitives (Button, Input, Modal, Badge, etc.)
│   ├── form/               # RHF-wrapped field components (RHFInput, RHFSelect, etc.)
│   ├── layout/             # Layout components (Navbar, Sidebar, Footer, PageWrapper)
│   └── shared/             # Cross-feature reusable components (Avatar, DataTable, etc.)
│
├── features/               # Feature-specific code — co-located by domain
│   └── {feature}/
│       ├── components/     # UI components specific to this feature
│       ├── hooks/          # Custom hooks specific to this feature
│       ├── services/       # API calls for this feature
│       ├── stores/         # Zustand slices for this feature (if needed)
│       └── types/          # Types specific to this feature
│
├── hooks/                  # Global custom hooks (useDebounce, useMediaQuery, etc.)
├── lib/                    # Infrastructure & utilities
│   ├── axios.ts            # Axios instance + interceptors
│   ├── query-client.ts     # TanStack Query client config
│   ├── utils.ts            # General utility functions (cn, formatDate, etc.)
│   └── validators/         # Reusable Zod schemas
│
├── providers/              # Global context providers (Auth, Socket, Theme)
├── services/               # Global/shared API service methods
├── stores/                 # Global Zustand stores
├── types/                  # Shared TypeScript types, interfaces, enums
│   ├── api.types.ts        # API response wrappers (ApiResponse<T>, PaginatedResponse<T>)
│   ├── enums.ts            # All enums (Role, Status, etc.)
│   └── index.ts            # Re-exports
│
├── config/                 # App configuration (routes, constants, feature flags)
└── constants/              # Static values (messages, regex, limits)
```

### Rules

- **Feature-first:** Code that belongs to a specific feature lives in `features/{feature}/`. Shared code lives at the top level.
- **Co-location:** Keep feature-specific components, hooks, and types close to the feature — don't scatter them globally.
- **Single responsibility:** Each folder has one clear purpose. No mixing API logic in components.
- **No barrel file hell:** Only create `index.ts` barrel files when a folder has 3+ exports that are consumed from outside.

---

## 3. Routing & Route Groups

### Route Group Rules

Use route groups `(groupName)` to separate concerns **without affecting the URL**:

```
app/
├── (public)/               # No auth required
│   ├── login/
│   │   └── page.tsx
│   └── register/
│       └── page.tsx
│
├── (protected)/            # Auth required — guarded by middleware
│   ├── layout.tsx          # Shared protected layout (sidebar, navbar)
│   ├── dashboard/
│   │   └── page.tsx
│   └── settings/
│       └── page.tsx
```

### Page Component Rules

- Page components are **thin** — they do layout and data wiring, not business logic.
- Extract complex JSX into feature-specific components in `features/{feature}/components/`.
- Use `_components/` inside a page folder **only** for components used by a single page and nowhere else.

```tsx
// app/(protected)/dashboard/page.tsx — CORRECT (thin page)
import { DashboardStats } from "@/features/dashboard/components/DashboardStats";
import { RecentActivity } from "@/features/dashboard/components/RecentActivity";

export default function DashboardPage() {
  return (
    <main>
      <DashboardStats />
      <RecentActivity />
    </main>
  );
}
```

### Layout Rules

- Root `layout.tsx` wraps providers only — no page-specific UI.
- Each route group has its own `layout.tsx` for shared UI (navbar, sidebar).
- Do not nest unnecessary layouts.

---

## 4. Naming Conventions

### Files

| Type | Convention | Example |
|------|-----------|---------|
| Pages & Layouts | lowercase with hyphens (Next.js convention) | `page.tsx`, `layout.tsx` |
| Components | PascalCase | `UserProfile.tsx`, `SessionCard.tsx` |
| RHF wrappers | `rhf-{name}.tsx` | `rhf-input.tsx`, `rhf-select.tsx` |
| Hooks | `use{Name}.ts` | `useDebounce.ts`, `useMediaQuery.ts` |
| Services | `{domain}.service.ts` | `user.service.ts`, `auth.service.ts` |
| Stores | `{domain}.store.ts` | `auth.store.ts`, `ui.store.ts` |
| Types | `{domain}.types.ts` | `user.types.ts`, `api.types.ts` |
| Utils | `{name}.utils.ts` | `date.utils.ts`, `format.utils.ts` |
| Constants | `{domain}.constants.ts` | `routes.constants.ts` |

### Symbols

| Type | Convention | Example |
|------|-----------|---------|
| Components | PascalCase | `UserCard`, `FormField` |
| Interfaces | PascalCase with `I` prefix (optional) | `IUser`, `UserProfile` |
| Types | PascalCase | `ApiResponse<T>`, `PaginatedData<T>` |
| Enums | PascalCase | `UserRole`, `OrderStatus` |
| Enum values | UPPER_SNAKE_CASE | `UserRole.ADMIN`, `OrderStatus.PENDING` |
| Functions/variables | camelCase | `getUserById`, `isLoading` |
| Constants | UPPER_SNAKE_CASE | `MAX_FILE_SIZE`, `API_TIMEOUT` |
| Event handlers | `handle{Event}` prefix | `handleSubmit`, `handleClose` |

---

## 5. TypeScript Practices

### Rules

- `strict: true` is **always** enabled — no exceptions.
- **No `any`** — if you must escape the type system, use `unknown` and narrow it, or use a type assertion with a comment explaining why.
- All component props have explicit typed interfaces.
- All function parameters and return types are typed (especially service functions and hooks).
- All enums live in `types/enums.ts` — never repeat string literals across files.
- API response shapes are typed with generic wrappers — never use `any` for API data.

### API Typing Pattern

```ts
// types/api.types.ts

// Standard response wrapper
export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
}

// Paginated list response
export interface PaginatedResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T[];
  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    limit: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

// Error response shape
export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  errors?: { field: string; message: string }[];
}
```

### Enum Pattern

```ts
// types/enums.ts
export enum UserRole {
  ADMIN = "admin",
  USER = "user",
  EDITOR = "editor",
}

export enum OrderStatus {
  PENDING = "pending",
  CONFIRMED = "confirmed",
  CANCELLED = "cancelled",
}

// Usage — always import the enum, never repeat the literal:
import { UserRole } from "@/types/enums";
if (user.role === UserRole.ADMIN) { ... }
```

---

## 6. Import Conventions

- **Always use the `@/` path alias** — no deep relative paths (`../../..`).
- Group imports in this order, separated by blank lines:
  1. External libraries (`react`, `next`, `framer-motion`)
  2. Internal types and enums (`@/types`)
  3. Internal utilities and lib (`@/lib`, `@/config`, `@/constants`)
  4. Internal hooks (`@/hooks`, `@/features/*/hooks`)
  5. Internal services (`@/services`, `@/features/*/services`)
  6. Internal stores (`@/stores`, `@/features/*/stores`)
  7. Internal components (`@/components`, `@/features/*/components`)

```tsx
// ✅ CORRECT
import { useState } from "react";
import { useRouter } from "next/navigation";

import { UserRole } from "@/types/enums";
import type { ApiResponse } from "@/types/api.types";

import { cn } from "@/lib/utils";
import { ROUTES } from "@/config/routes";

import { useDebounce } from "@/hooks/useDebounce";

import { userService } from "@/features/users/services/user.service";

import { Button } from "@/components/ui/Button";
import { UserCard } from "@/features/users/components/UserCard";
```

> **Tip:** Use ESLint `import/order` rule to enforce this automatically.

---

## 7. Component Design Patterns

### Rules

- All components are **functional** — no class components.
- Components that use browser APIs, `useState`, `useEffect`, event handlers, or TanStack Query hooks **must** declare `"use client"` at the top.
- Server Components are the default — keep them server-side when they have no interactivity.
- **Single Responsibility:** Each component does one thing. If a component is doing layout + data fetching + form logic, split it.
- **Composition over configuration:** Build small, focused components and compose them. Avoid mega-components with dozens of props.
- All props have explicit TypeScript interfaces — no implicit `any` or untyped props.

### Component Structure Template

```tsx
"use client"; // Only if needed

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

// 1. Types
interface UserCardProps {
  userId: string;
  name: string;
  role: string;
  className?: string;
  onSelect?: (id: string) => void;
}

// 2. Component (one per file)
export function UserCard({ userId, name, role, className, onSelect }: UserCardProps) {
  // 3. State (minimal — only what this component owns)
  const [isExpanded, setIsExpanded] = useState(false);

  // 4. Derived values
  const isAdmin = role === "admin";

  // 5. Handlers (prefix with "handle")
  const handleSelect = () => onSelect?.(userId);

  // 6. Render
  return (
    <div className={cn("rounded-lg border p-4", className)}>
      <p className="font-semibold">{name}</p>
      {isAdmin && <span className="text-xs text-blue-500">Admin</span>}
      <Button onClick={handleSelect}>Select</Button>
    </div>
  );
}
```

### When to Split a Component

Split when:
- Component exceeds ~150 lines of JSX.
- A section of JSX is reused more than once.
- A section has its own independent state or data fetching.
- Logic can be extracted into a custom hook.

### Server vs Client Component Decision

```
Does it use:
├── useState / useEffect / useRef?          → "use client"
├── Browser APIs (window, document)?        → "use client"
├── Event listeners (onClick, onChange)?    → "use client"
├── TanStack Query hooks?                   → "use client"
├── Zustand store?                          → "use client"
└── None of the above?                      → Server Component (default)
```

---

## 8. Form Patterns

### Rules

- **All forms use React Hook Form (RHF)** — no direct `useState` for form fields.
- **All field wrappers follow the `RHF*` pattern** — reusable, consistently named, in `components/form/`.
- **Zod schemas** define all form validation — never write custom validation logic inline.
- `FormProvider` + `useFormContext` for multi-step forms or forms with nested components.
- `Controller` for custom/third-party inputs that don't natively support ref forwarding.

### RHF Field Wrapper Pattern

```tsx
// components/form/rhf-input.tsx
"use client";

import { useFormContext } from "react-hook-form";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { cn } from "@/lib/utils";

interface RHFInputProps {
  name: string;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  type?: "text" | "email" | "password" | "number" | "tel";
}

export function RHFInput({
  name,
  label,
  placeholder,
  required = false,
  disabled = false,
  className,
  type = "text",
}: RHFInputProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext();

  const error = errors[name]?.message as string | undefined;

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <Label htmlFor={name}>
          {label}
          {required && <span className="ml-1 text-red-500">*</span>}
        </Label>
      )}
      <Input
        id={name}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(error && "border-red-500", className)}
        {...register(name)}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
```

### Form Usage Pattern

```tsx
"use client";

import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { RHFInput } from "@/components/form/rhf-input";
import { Button } from "@/components/ui/Button";

// 1. Define schema
const createUserSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;

// 2. Form component
export function CreateUserForm() {
  const methods = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const { handleSubmit, formState: { isSubmitting } } = methods;

  // 3. Submit handler — calls service, not API directly
  const onSubmit = async (data: CreateUserFormValues) => {
    await userService.createUser(data);
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <RHFInput name="name" label="Full Name" required />
        <RHFInput name="email" label="Email" type="email" required />
        <RHFInput name="password" label="Password" type="password" required />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating..." : "Create User"}
        </Button>
      </form>
    </FormProvider>
  );
}
```

---

## 9. API Service Layer

### Rules

- **All API calls live in service files** — never call Axios directly from components or pages.
- Service files are grouped by domain: `features/{feature}/services/{domain}.service.ts` or `services/{domain}.service.ts` for shared APIs.
- Services return **typed data** — always define the return type.
- Services do **not** handle UI (no toasts, no state updates) — they only fetch/mutate data and throw on error.
- UI feedback (toasts, loading states, cache invalidation) is handled **in the component** that calls the mutation/query.
- One service file per domain — don't mix unrelated API calls.

### Axios Instance Pattern

```ts
// lib/axios.ts
import axios from "axios";
import { ENV } from "@/config/env";

const axiosClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// Response interceptor — normalize errors into plain Error objects
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || "Something went wrong";
    return Promise.reject(new Error(message));
  }
);

export default axiosClient;
```

### Service File Pattern

```ts
// features/users/services/user.service.ts
import axiosClient from "@/lib/axios";
import type { ApiResponse, PaginatedResponse } from "@/types/api.types";
import type { IUser, CreateUserPayload, UpdateUserPayload } from "@/features/users/types/user.types";

const BASE = "/users";

export const userService = {
  getAll: async (params?: Record<string, unknown>): Promise<PaginatedResponse<IUser>> => {
    const { data } = await axiosClient.get<PaginatedResponse<IUser>>(BASE, { params });
    return data;
  },

  getById: async (id: string): Promise<IUser> => {
    const { data } = await axiosClient.get<ApiResponse<IUser>>(`${BASE}/${id}`);
    return data.data;
  },

  create: async (payload: CreateUserPayload): Promise<IUser> => {
    const { data } = await axiosClient.post<ApiResponse<IUser>>(BASE, payload);
    return data.data;
  },

  update: async (id: string, payload: UpdateUserPayload): Promise<IUser> => {
    const { data } = await axiosClient.patch<ApiResponse<IUser>>(`${BASE}/${id}`, payload);
    return data.data;
  },

  delete: async (id: string): Promise<void> => {
    await axiosClient.delete(`${BASE}/${id}`);
  },
};
```

---

## 9a. Query Keys — Centralized Key Factory

All TanStack Query cache keys are defined in **one file**: `src/constants/queryKeys.ts`.

### Rules

- **Never hardcode key arrays inline** in components or pages — always import from `queryKeys`.
- Every domain gets its own nested object inside `queryKeys`.
- Parameterised queries use functions; scalar queries use plain tuples.
- Use these same keys when calling `invalidateQueries` or `removeQueries` after mutations.

### `constants/queryKeys.ts` Pattern

```ts
// src/constants/queryKeys.ts
export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },

  users: {
    list: (params?: Record<string, unknown>) => ["users", "list", params ?? {}] as const,
    detail: (id: string) => ["users", "detail", id] as const,
  },

  organization: {
    detail: ["organization", "detail"] as const,
    members: (params?: Record<string, unknown>) => ["organization", "members", params ?? {}] as const,
  },

  // Add new domains here as modules are implemented
} as const;
```

### Usage

```ts
import { queryKeys } from "@/constants/queryKeys";

// In useQuery
queryKey: queryKeys.users.detail(userId)

// In invalidateQueries after mutation
queryClient.invalidateQueries({ queryKey: queryKeys.users.list() })

// In removeQueries after delete
queryClient.removeQueries({ queryKey: queryKeys.users.detail(id) })
```

---

## 10. Server vs Client Data Fetching

### Decision Guide

```
Is the data needed for SEO or initial render?
├── YES → Fetch in Server Component (async component or generateMetadata)
└── NO  → Fetch with TanStack Query inline in Client Component
```

### Pattern: Inline `useQuery` / `useMutation` in Components

Do **not** create separate `hooks/` files for TanStack Query logic. Write `useQuery` and `useMutation` **directly in the component or page** that needs the data.

#### GET — `useQuery`

```tsx
"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys";
import { userService } from "@/features/users/services/user.service";

export function UserDetail({ userId }: { userId: string }) {
  const { data: user, isLoading, error } = useQuery({
    queryKey: queryKeys.users.detail(userId),
    queryFn: () => userService.getById(userId),
    enabled: !!userId,
    staleTime: 1000 * 60 * 5,
  });

  if (isLoading) return <Spinner />;
  if (error) return <ErrorMessage message={error.message} />;
  if (!user) return null;

  return <div>{user.fullName}</div>;
}
```

#### POST — `useMutation`

```tsx
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/queryKeys";
import { userService } from "@/features/users/services/user.service";

export function CreateUserForm() {
  const queryClient = useQueryClient();

  const { mutate: createUser, isPending } = useMutation({
    mutationFn: (payload: CreateUserPayload) => userService.create(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.list() });
      toast.success("User created!");
    },
    onError: (err: Error) => {
      toast.error(err.message ?? "Failed to create user.");
    },
  });

  // ...form logic
}
```

#### PATCH / PUT — `useMutation`

```tsx
const { mutate: updateUser } = useMutation({
  mutationFn: ({ id, payload }: { id: string; payload: UpdateUserPayload }) =>
    userService.update(id, payload),
  onSuccess: (_, variables) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.users.list() });
    queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(variables.id) });
  },
  onError: (err: Error) => toast.error(err.message),
});
```

#### DELETE — `useMutation`

```tsx
const { mutate: deleteUser } = useMutation({
  mutationFn: (id: string) => userService.delete(id),
  onSuccess: (_, id) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.users.list() });
    queryClient.removeQueries({ queryKey: queryKeys.users.detail(id) });
    toast.success("Deleted.");
  },
  onError: (err: Error) => toast.error(err.message),
});
```

### State Handling Rules

| State | What to do |
|---|---|
| `isLoading` / `isPending` | Pass to `ButtonLoader` `isLoading` prop or show `<Spinner />` |
| `error` | Let `onError` → `toast.error()` handle it (no inline error banners) |
| empty `data` | Show fallback UI or redirect as per flow |

### What NOT to do

```ts
// ❌ WRONG — do not create a hooks/ file just to wrap useQuery/useMutation
// features/users/hooks/useUsers.ts
export function useCreateUser() {
  return useMutation({ ... });
}

// ✅ CORRECT — write useMutation directly in the component that needs it
```

> **Exception:** If the same query/mutation is used in 3+ unrelated components, extract it to a shared hook in `src/hooks/` — not inside a feature.

---

## 11. State Management

### Rule: Use the Right Tool

| State Type | Tool | Example |
|-----------|------|---------|
| Local UI state | `useState` / `useReducer` | Modal open/closed, tab index |
| **Auth state** | **Zustand + persist** | User object, isAuthenticated |
| Global UI state | Zustand | Sidebar collapsed, theme |
| Server/async data | TanStack Query | User lists, leads, settings |
| Form state | React Hook Form | All form fields |
| URL state | `useSearchParams` / `useRouter` | Filters, pagination, tabs |

### Rules

- **Auth state must use Zustand with `persist` middleware** — user object persists across reloads in `localStorage`. The JWT token stays in the HTTP-only cookie — never in Zustand or localStorage.
- **Do not put server/async data in Zustand** — TanStack Query IS the server cache. Duplication causes stale state bugs.
- **Do not put form state in Zustand** — React Hook Form handles it.
- Always **export selector hooks** from store files — never import `useXxxStore` directly in components:

```ts
// ✅ CORRECT — use exported selectors
import { useAuthUser, useAuthActions } from "@/stores/auth.store";

// ❌ WRONG — importing store directly
import { useAuthStore } from "@/stores/auth.store";
const user = useAuthStore((s) => s.user); // inline selector in component
```

### Auth Store Pattern (with persist)

```ts
// stores/auth.store.ts
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

export const useAuthStore = create<AuthStore>()(
  devtools(
    persist(
      (set) => ({
        user: null,
        isAuthenticated: false,
        setUser: (user) => set({ user, isAuthenticated: true }, false, "auth/setUser"),
        clearAuth: () => set({ user: null, isAuthenticated: false }, false, "auth/clearAuth"),
        updateUser: (partial) => set((state) => ({
          user: state.user ? { ...state.user, ...partial } : null,
        }), false, "auth/updateUser"),
      }),
      {
        name: "neurik-auth",
        partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
      }
    ),
    { name: "AuthStore" }
  )
);

// Selector hooks — always use these in components
export const useAuthUser = () => useAuthStore((s) => s.user);
export const useIsAuthenticated = () => useAuthStore((s) => s.isAuthenticated);
export const useAuthActions = () => useAuthStore((s) => ({
  setUser: s.setUser,
  clearAuth: s.clearAuth,
  updateUser: s.updateUser,
}));
```

### UI Store Pattern

```ts
// stores/ui.store.ts
import { create } from "zustand";
import { devtools } from "zustand/middleware";

export const useUIStore = create<UIStore>()(
  devtools(
    (set) => ({
      isSidebarOpen: true,
      toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
      setSidebarOpen: (open) => set({ isSidebarOpen: open }),
    }),
    { name: "UIStore" }
  )
);
```

---

## 12. Authentication & Route Protection

### Rules

- Auth state is managed in a dedicated Zustand store or Auth context.
- Route protection is enforced in `middleware.ts` at the edge — not only in components.
- Components should **never** decide redirect logic on their own.
- Role-based access is checked in middleware and in page-level guards.
- Token storage: prefer HTTP-only cookies over `localStorage` for security.

### Middleware Pattern

```ts
// middleware.ts
import { NextRequest, NextResponse } from "next/server";

const PUBLIC_PATHS = ["/login", "/register", "/forgot-password"];
const AUTH_REDIRECT = "/login";
const DEFAULT_AUTHENTICATED_REDIRECT = "/dashboard";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("access_token")?.value;

  const isPublicPath = PUBLIC_PATHS.some((path) => pathname.startsWith(path));

  // Redirect authenticated users away from public pages
  if (isPublicPath && token) {
    return NextResponse.redirect(new URL(DEFAULT_AUTHENTICATED_REDIRECT, request.url));
  }

  // Redirect unauthenticated users away from protected pages
  if (!isPublicPath && !token) {
    const redirectUrl = new URL(AUTH_REDIRECT, request.url);
    redirectUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```

---

## 13. Error, Loading & Empty States

### Rules

- Every async UI must handle three states: **loading**, **error**, and **empty**.
- Never show a blank screen — always render feedback.
- Use the app-level `error.tsx` and `loading.tsx` for route-level states.
- Use reusable components (`<Spinner />`, `<ErrorMessage />`, `<EmptyState />`) — never repeat inline.
- Errors from API calls must be **normalized** before displaying — never show raw error objects.

### Pattern

```tsx
// features/users/components/UserList.tsx
"use client";

import { useUsers } from "@/features/users/hooks/useUsers";
import { UserCard } from "./UserCard";
import { Spinner } from "@/components/ui/Spinner";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { EmptyState } from "@/components/ui/EmptyState";

export function UserList() {
  const { data, isLoading, isError, error } = useUsers();

  if (isLoading) return <Spinner />;
  if (isError) return <ErrorMessage message={error.message} />;
  if (!data?.data.length) return <EmptyState message="No users found." />;

  return (
    <ul className="grid gap-4">
      {data.data.map((user) => (
        <UserCard key={user.id} user={user} />
      ))}
    </ul>
  );
}
```

---

## 14. Styling System

### Rules

- **Tailwind CSS utilities** are the primary styling method — no inline `style={{}}` props.
- Use `cn()` (from `lib/utils.ts`) for conditional class composition — never string concatenation.
- **CSS variables** power theme tokens (colors, radius, spacing) — defined in `globals.css`.
- Responsive design uses Tailwind breakpoints: `sm:`, `md:`, `lg:`, `xl:`.
- **Never hardcode colors** — use Tailwind's semantic tokens (`bg-primary`, `text-destructive`, etc.) or CSS variables.
- Framer Motion is used selectively — only where animation adds meaningful UX value, never for decoration.

### `cn()` Utility

```ts
// lib/utils.ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

```tsx
// ✅ CORRECT — conditional classes via cn()
<button className={cn(
  "rounded-md px-4 py-2 font-medium transition-colors",
  isActive && "bg-primary text-primary-foreground",
  isDisabled && "cursor-not-allowed opacity-50",
  className
)}>
  Click
</button>

// ❌ WRONG — string concatenation or inline styles
<button style={{ backgroundColor: isActive ? "blue" : "gray" }}>Click</button>
```

### Tailwind Class Organization

Order Tailwind classes consistently: **layout → spacing → sizing → typography → colors → borders → effects → responsive → state**

```tsx
// ✅ Organized
<div className="flex flex-col gap-4 px-6 py-4 w-full max-w-lg text-sm font-medium text-gray-900 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md md:flex-row">
```

---

## 15. Providers Architecture

### Rules

- All global providers are composed in a single `Providers` component — not scattered across `layout.tsx`.
- Keep providers ordered from least-specific (outermost) to most-specific (innermost).
- Custom context hooks abstract `useContext` — consumers never import `useContext` directly.
- Do not put server-fetched data into providers — use TanStack Query for that.

### Pattern

```tsx
// providers/index.tsx
"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { queryClient } from "@/lib/query-client";
import { AuthProvider } from "./AuthProvider";
import { ThemeProvider } from "./ThemeProvider";

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          {children}
        </AuthProvider>
      </ThemeProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
```

```tsx
// app/layout.tsx
import { Providers } from "@/providers";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

---

## 16. Performance Best Practices

- **Lazy load heavy components** with `dynamic()` from `next/dynamic` — especially modals, charts, rich text editors.
- **Never import entire icon libraries** — import individual icons only.
- **Memoize** with `useMemo` and `useCallback` only when there is a measured performance problem — don't pre-optimize.
- **Image optimization:** Use Next.js `<Image />` — never a raw `<img>` tag.
- **Font optimization:** Use `next/font` — never import fonts via `<link>` in `<head>`.
- **Bundle size:** Avoid importing heavy libraries for simple tasks (e.g., don't use `lodash` just for `debounce` — write a small hook).
- **Stale-while-revalidate:** Set appropriate `staleTime` in TanStack Query to reduce unnecessary refetches.

```tsx
// ✅ Lazy load heavy components
import dynamic from "next/dynamic";

const RichTextEditor = dynamic(() => import("@/components/RichTextEditor"), {
  loading: () => <Skeleton className="h-64 w-full" />,
  ssr: false,
});

// ✅ Next.js Image
import Image from "next/image";
<Image src="/hero.webp" alt="Hero" width={1200} height={600} priority />

// ✅ Next.js Font
import { Inter } from "next/font/google";
const inter = Inter({ subsets: ["latin"] });
```

---

## 17. Accessibility Standards

### Rules

- Use **semantic HTML** — `<nav>`, `<main>`, `<section>`, `<article>`, `<header>`, `<footer>` instead of generic `<div>`.
- All interactive elements must be keyboard-navigable.
- All images must have meaningful `alt` text. Decorative images use `alt=""`.
- All form fields must have associated `<label>` elements (not just placeholder text).
- Sufficient color contrast (WCAG AA minimum: 4.5:1 for normal text).
- Use `aria-*` attributes for custom interactive elements that lack native semantics.
- Test with keyboard-only navigation before every PR.

```tsx
// ✅ CORRECT — semantic, accessible
<nav aria-label="Main navigation">
  <ul role="list">
    <li><a href="/dashboard">Dashboard</a></li>
  </ul>
</nav>

<button
  aria-expanded={isOpen}
  aria-controls="dropdown-menu"
  onClick={handleToggle}
>
  Menu
</button>

// ❌ WRONG — divs with click handlers, missing semantics
<div onClick={handleToggle}>Menu</div>
```

---

## 18. Testing Standards

### Rules

- Write **unit tests** for utility functions, custom hooks, and complex business logic.
- Write **integration tests** for form submissions and critical user flows.
- Use **React Testing Library** — test behavior, not implementation.
- Mock API calls at the service layer (`jest.mock("@/features/users/services/user.service")`).
- Follow the **Arrange → Act → Assert** pattern.

### File Naming

- Unit tests: `{name}.test.ts` / `{name}.test.tsx`
- Place tests in a `__tests__/` folder adjacent to the source, or co-located next to the file as `{name}.test.tsx`.

### Pattern

```tsx
// features/users/hooks/__tests__/useUsers.test.tsx
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientWrapper } from "@/test/utils";
import { useUsers } from "../useUsers";
import { userService } from "@/features/users/services/user.service";

jest.mock("@/features/users/services/user.service");

describe("useUsers", () => {
  it("returns user list on success", async () => {
    // Arrange
    const mockUsers = [{ id: "1", name: "Test User", email: "test@test.com" }];
    (userService.getAll as jest.Mock).mockResolvedValue({ data: mockUsers, pagination: {} });

    // Act
    const { result } = renderHook(() => useUsers(), { wrapper: QueryClientWrapper });

    // Assert
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data).toEqual(mockUsers);
  });
});
```

---

## 19. Linting & Code Quality

### ESLint Rules (Recommended Enforcement)

```json
{
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
    "react-hooks/exhaustive-deps": "warn",
    "react-hooks/rules-of-hooks": "error",
    "import/order": ["error", { "newlines-between": "always" }],
    "no-console": ["warn", { "allow": ["warn", "error"] }]
  }
}
```

### Rules

- **No `console.log`** in committed code — use a proper logger or remove debug logs.
- **No `any`** — enforced by ESLint. Use `unknown` + type narrowing or explicit types.
- `react-hooks/exhaustive-deps` is a **warning**, not disabled — address or document the exception.
- Run `npm run lint` and `npm run type-check` before every commit.
- Underscore prefix (`_varName`) is accepted for intentionally unused parameters.

---

## 20. Environment & Configuration

### Rules

- All env vars are accessed through a **typed config object** — never use `process.env.NEXT_PUBLIC_*` directly in components.
- **Public vars** (safe to expose to the client) must be prefixed `NEXT_PUBLIC_`.
- **Server-only vars** (secrets, API keys) have no prefix and are inaccessible client-side.
- Validate required env vars at build/startup time — fail fast if they are missing.

### Pattern

```ts
// config/env.ts
function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

export const ENV = {
  // Public (client-safe)
  APP_URL: requireEnv("NEXT_PUBLIC_APP_URL"),
  API_BASE_URL: requireEnv("NEXT_PUBLIC_API_BASE_URL"),

  // Server-only (never exposed to the client)
  AUTH_SECRET: requireEnv("AUTH_SECRET"),
} as const;

// Usage — always import ENV, never process.env directly:
import { ENV } from "@/config/env";
const baseUrl = ENV.API_BASE_URL;
```

---

## 21. Git & Code Review Standards

### Branch Naming

```
feature/{ticket-id}-short-description
bugfix/{ticket-id}-short-description
hotfix/{ticket-id}-short-description
refactor/{ticket-id}-short-description
```

### Commit Messages (Conventional Commits)

```
feat: add user profile page
fix: correct form validation on login
refactor: extract UserCard into shared component
style: fix spacing on dashboard layout
chore: upgrade next.js to 15.x
docs: update code guide with hook patterns
```

### Code Review Checklist

- [ ] Follows all patterns in this guide
- [ ] No `any` types without justification
- [ ] No API calls directly in components — uses service layer
- [ ] Loading, error, and empty states all handled
- [ ] No `console.log` in committed code
- [ ] No `process.env` used directly — uses `ENV` config
- [ ] New env vars added to `.env.example`
- [ ] Forms use RHF + Zod — no raw `useState` for fields
- [ ] New routes registered in route group appropriately
- [ ] UI is responsive (mobile, tablet, desktop)
- [ ] Accessibility basics checked (alt text, keyboard nav, semantic HTML)
- [ ] `npm run lint` and `npm run type-check` pass

---

## 22. Best Practices Summary

### Architecture
- **Feature-first structure** — code lives close to where it's used.
- **DRY:** Extract repeated logic into hooks, utils, or shared components — never copy-paste.
- **Single Responsibility:** Each file, function, and component has one clear purpose.
- **Server components by default** — move to client only when interactivity requires it.

### Data
- **Service layer for all API calls** — components never call Axios.
- **TanStack Query for server state** — no manual loading/error state management.
- **Zustand for global UI state only** — not for server data, not for forms.
- **Query key factories** — centralized cache key management.

### Code Quality
- **TypeScript strict mode always** — no `any`, no implicit types.
- **Zod for all validation** — forms AND API type guards.
- **Enums over string literals** — defined once in `types/enums.ts`.
- **`cn()` for all class composition** — no string concatenation for CSS.
- **`@/` imports always** — no deep relative paths.

### UX & Safety
- **Every async operation** handles loading, error, and empty.
- **Semantic HTML** and accessibility basics on every component.
- **Never expose secrets** in `NEXT_PUBLIC_` env vars.
- **Route protection in middleware** — not only in components.
- **Image optimization** via `next/image` always.

---

## 23. Feature Development Workflow

For any new feature, follow this sequence:

1. **Define types** — add interfaces, enums, and API response types in `features/{feature}/types/` or `types/`.
2. **Write the service** — add API call methods in `features/{feature}/services/{feature}.service.ts`.
3. **Create TanStack Query hooks** — wrap service calls in `features/{feature}/hooks/use{Feature}.ts` with proper query key factories.
4. **Build UI components** — in `features/{feature}/components/`, using `components/ui/` primitives and Tailwind.
5. **Handle all states** — loading, error, and empty in every async component.
6. **Add forms (if needed)** — define Zod schema, use `FormProvider` + `RHF*` wrappers.
7. **Add route** — create page in the appropriate route group (`(public)` or `(protected)`).
8. **Verify auth/role** — confirm middleware or page guard handles access correctly.
9. **Check responsive & accessibility** — test at mobile/tablet/desktop, check keyboard nav.
10. **Run lint & type-check** — fix all errors and warnings before raising a PR.

---

## Quick Reference Card

| Layer | Location | Rule |
|-------|----------|------|
| Pages | `app/(group)/page.tsx` | Thin — layout and data wiring only |
| Feature components | `features/{f}/components/` | Single purpose, typed props |
| Shared UI | `components/ui/` | Primitives only — no business logic |
| RHF wrappers | `components/form/rhf-*.tsx` | All form fields go through these |
| Service | `features/{f}/services/*.service.ts` | All API calls — no Axios in components |
| TanStack hooks | `features/{f}/hooks/use*.ts` | All async data & mutations |
| Zustand stores | `features/{f}/stores/*.store.ts` | Global UI state only |
| Types | `features/{f}/types/` + `types/` | All interfaces, enums, API shapes |
| Utils | `lib/utils.ts` | `cn()`, formatting, shared helpers |
| Config | `config/env.ts` | ENV object — no `process.env` in app |