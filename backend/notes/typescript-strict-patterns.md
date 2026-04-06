# TypeScript Strict Mode Patterns

## Why Strict Mode?

Strict mode catches entire categories of bugs at compile time instead of runtime. Enable it in tsconfig.json:

```json
{
  "compilerOptions": {
    "strict": true
  }
}
```

This enables: strictNullChecks, noImplicitAny, strictFunctionTypes, strictPropertyInitialization, and more.

## strictPropertyInitialization

Properties declared in a class must be assigned in the constructor or marked with `!` (definite assignment assertion).

```typescript
// Error — TypeScript doesn't know pool gets assigned in onModuleInit
private pool: Pool;

// Fix 1 — definite assignment assertion (use when you know it will be assigned)
private pool!: Pool;

// Fix 2 — initialize in constructor
constructor() {
  this.pool = new Pool();
}

// Fix 3 — make it optional
private pool: Pool | undefined;
```

Use `!` sparingly. Only when you know with certainty the value will be assigned before use (like NestJS lifecycle hooks).

## strictNullChecks

`null` and `undefined` are not assignable to other types unless explicitly included.

```typescript
// Error
const name: string = null;

// Correct
const name: string | null = null;

// Narrowing
if (name !== null) {
  console.log(name.toUpperCase()); // TypeScript knows it's a string here
}
```

## No Implicit Any

Every variable and parameter must have an explicit or inferable type.

```typescript
// Error — parameter implicitly has 'any' type
function greet(name) { return `Hello ${name}`; }

// Correct
function greet(name: string): string { return `Hello ${name}`; }
```

## Type Narrowing

TypeScript tracks types through control flow. Use guards to narrow union types.

```typescript
// typeof narrowing
if (typeof value === 'string') { /* value is string here */ }

// instanceof narrowing
if (error instanceof Error) { /* error is Error here */ }

// in operator narrowing
if ('name' in obj) { /* obj has name property here */ }

// discriminated union
type Result = { success: true; data: string } | { success: false; error: string };
if (result.success) { /* result.data is available */ }
```

## Generics for Type Safety

Use generics instead of `any` when the type varies.

```typescript
// Bad — loses type information
async function query(sql: string): Promise<any[]> {}

// Good — caller specifies the row type
async function query<T>(sql: string): Promise<T[]> {}

// Usage
const rows = await query<{ id: number; name: string }>('SELECT id, name FROM users');
// rows is { id: number; name: string }[]
```

This is exactly how pg's Pool.query<T>() works — pass the row type as a generic.

## Interface vs Type

Prefer `interface` for object shapes. Use `type` for unions, intersections, and primitives.

```typescript
// Interface — for object shapes
interface User {
  id: number;
  name: string;
}

// Type — for unions
type Status = 'active' | 'inactive' | 'pending';

// Type — for computed/mapped types
type PartialUser = Partial<User>;
```

## Utility Types

Built-in generics that transform types:

- `Partial<T>` — all properties optional
- `Required<T>` — all properties required
- `Readonly<T>` — all properties readonly
- `Pick<T, K>` — subset of properties
- `Omit<T, K>` — all except specified properties
- `Record<K, V>` — object with specific key/value types

```typescript
interface CreateUserDto extends Omit<User, 'id'> {}
// CreateUserDto has name but not id
```

## Const Assertions

Use `as const` to make TypeScript infer the narrowest possible type.

```typescript
const ROLES = ['admin', 'user', 'guest'] as const;
type Role = typeof ROLES[number]; // 'admin' | 'user' | 'guest'
```

## Non-null Assertion vs Optional Chaining

```typescript
// Non-null assertion — tells TypeScript "trust me, this isn't null"
const name = user!.profile!.name;

// Optional chaining — safer, returns undefined if null
const name = user?.profile?.name;

// Nullish coalescing — default value if null/undefined
const name = user?.profile?.name ?? 'Anonymous';
```

Prefer optional chaining + nullish coalescing over non-null assertions in most cases.
