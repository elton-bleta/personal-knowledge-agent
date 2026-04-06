# NestJS Patterns and Best Practices

## Module Structure

Every feature in NestJS should be its own module. A module contains:
- A controller (handles HTTP requests)
- A service (contains business logic)
- A module file (wires them together)

Never put business logic in controllers. Controllers only validate input, call services, and return responses.

## Dependency Injection

NestJS uses constructor injection. Services are provided in a module and injected automatically.

```typescript
@Injectable()
export class QueryService {
  constructor(private readonly db: DatabaseService) {}
}
```

The `@Injectable()` decorator marks the class as a DI target. The `private readonly` pattern is idiomatic NestJS — it both declares and assigns in one line.

## Global Modules

Use `@Global()` on modules that are needed everywhere (like a database module) to avoid importing them in every feature module.

```typescript
@Global()
@Module({
  providers: [DatabaseService],
  exports: [DatabaseService],
})
export class DatabaseModule {}
```

## DTOs and Validation

DTOs (Data Transfer Objects) define the shape of incoming request bodies. Always validate with class-validator.

```typescript
import { IsString, IsNotEmpty } from 'class-validator';

export class AskDto {
  @IsString()
  @IsNotEmpty()
  question: string;
}
```

Enable global validation pipe in main.ts:
```typescript
app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
```

`whitelist: true` strips any properties not defined in the DTO — a security best practice.

## Environment Variables

Use @nestjs/config to load .env files. Never access process.env directly in services — inject ConfigService instead for testability.

```typescript
npm install @nestjs/config

// app.module.ts
ConfigModule.forRoot({ isGlobal: true })

// in a service
constructor(private config: ConfigService) {}
const key = this.config.get<string>('OPENAI_API_KEY');
```

## CORS

Enable CORS in main.ts when your frontend is on a different port:

```typescript
app.enableCors({ origin: 'http://localhost:5173' });
```

In production, replace with your actual frontend domain. Never use `origin: '*'` in production.

## Lifecycle Hooks

`OnModuleInit` runs after the module is initialized — use it for setup like database connections.
`OnModuleDestroy` runs on shutdown — use it to close connections cleanly.

```typescript
@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() { /* connect */ }
  async onModuleDestroy() { /* disconnect */ }
}
```

## Error Handling

Use NestJS built-in exceptions for HTTP errors:

```typescript
throw new NotFoundException('Document not found');
throw new BadRequestException('Invalid input');
throw new InternalServerErrorException('Something went wrong');
```

These automatically map to the correct HTTP status codes.

## Recommended Folder Structure

```
src/
├── feature-name/
│   ├── dto/
│   │   └── feature.dto.ts
│   ├── feature.controller.ts
│   ├── feature.service.ts
│   └── feature.module.ts
├── database/
│   ├── database.service.ts
│   └── database.module.ts
├── app.module.ts
└── main.ts
```
