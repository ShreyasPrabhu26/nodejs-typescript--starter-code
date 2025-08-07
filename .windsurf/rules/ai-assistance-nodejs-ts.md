---
trigger: always_on
---

# Copilot Rules for Firebase/Firestore TypeScript Projects

## Architecture & Project Structure

### 1. Follow MVC Pattern

- **Models** (`/models`): Handle all Firestore database operations
- **Controllers** (`/controller`): Handle HTTP request/response logic
- **Routes** (`/routes`): Define API endpoints and middleware chains

### 2. Folder Organization

```
src/
├── config/              # Configuration files (Firebase, etc.)
├── controller/          # Route handlers organized by feature
│   ├── [feature]/      # Feature-specific controllers
│   └── generic/        # Shared controllers (auth, search, etc.)
├── middlewares/        # Express middleware functions
├── models/            # Firestore data models
├── routes/            # API route definitions
├── search-utils/      # Search and embedding utilities
├── types/             # TypeScript type definitions
├── utils/             # Utility functions
└── zod/               # Validation schemas
```

### 3. File Naming Conventions

- Controllers: `handle[Action][Resource].ts` (e.g., `handleCreateQuestion.ts`)
- Models: PascalCase singular (e.g., `Question.ts`, `User.ts`)
- Types: lowercase with underscores (e.g., `user_stats.ts`)
- Routes: camelCase with "Router" suffix (e.g., `questionRouter.ts`)

## Firebase/Firestore Best Practices

### 4. Centralized Firebase Configuration

- Create a singleton Firebase configuration class in `/config/firebase.ts`
- Never initialize Firebase instances in controllers
- Import Firestore instance from models, not directly from config

```typescript
// Example: src/config/firebase.ts
class FirebaseConfig {
  private static instance: App;
  private static firestoreInstance: Firestore;

  static initialize(): void {
    /* ... */
  }
  static getFirestore(): FirebaseFirestore.Firestore {
    /* ... */
  }
}
```

### 5. Model Pattern for Firestore Collections

Each model should:

- Be a static class (no instantiation needed)
- Define collection name as a private static readonly property
- Access Firestore through lazy-loaded getters
- Include standard CRUD operations + specialized methods

```typescript
// Example model structure
class ModelName {
  private static readonly collectionName = "collection_name";
  private static get db() {
    return FirebaseConfig.getFirestore();
  }
  private static get collection() {
    return this.db.collection(this.collectionName);
  }

  static async findById(id: string): Promise<IModelName | null> {
    /* ... */
  }
  static async create(
    data: Omit<IModelName, "id" | "createdAt" | "updatedAt">
  ): Promise<IModelName> {
    /* ... */
  }
  static async update(
    id: string,
    data: Partial<IModelName>
  ): Promise<IModelName> {
    /* ... */
  }
  static async delete(id: string): Promise<boolean> {
    /* ... */
  }
}
```

### 6. Transaction Usage

- Use transactions for atomic operations involving multiple documents
- Always read before write in transactions
- Handle transaction failures gracefully

```typescript
await Model.db.runTransaction(async (transaction) => {
  // All reads first
  const doc = await transaction.get(docRef);
  // Then all writes
  transaction.update(docRef, updateData);
});
```

### 7. Batch Operations

- Implement batch methods for operations on multiple documents
- Respect Firestore limits (10 documents per getAll() call)
- Use parallel processing with Promise.all()

```typescript
static async batchGetItems(ids: string[]): Promise<Map<string, IItem>> {
  const batchSize = 10;
  const batches: string[][] = [];

  for (let i = 0; i < ids.length; i += batchSize) {
    batches.push(ids.slice(i, i + batchSize));
  }

  const batchPromises = batches.map(async (batch) => {
    const docRefs = batch.map(id => Model.collection.doc(id));
    return await Model.db.getAll(...docRefs);
  });

  const results = await Promise.all(batchPromises);
  // Process results...
}
```

## Type Safety

### 8. Maintain Type Definitions

- Create interface for each Firestore document type in `/types`
- Use TypeScript generics for reusable patterns
- Include Firebase-specific types (Timestamp, DocumentReference, etc.)

```typescript
// Example: src/types/model_name.ts
import { DocumentReference, Timestamp } from "firebase-admin/firestore";

export interface IModelName {
  id?: string;
  // Document fields
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### 9. Request Type Extensions

- Extend Express Request type for authenticated routes
- Define specific request body types for each endpoint

```typescript
interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
  };
}

interface CreateResourceRequest {
  body: string;
  title: string;
}
```

## Validation & Error Handling

### 10. Zod Schema Validation

- Create Zod schemas in `/zod` folder
- Validate all user inputs before processing
- Return structured validation errors

```typescript
const schema = z.object({
  field: z.string().min(1),
  // ...
});

const validationResult = schema.safeParse(req.body);
if (!validationResult.success) {
  return res.status(400).json({
    error: "Validation failed",
    issues: validationResult.error.issues,
  });
}
```

### 11. Consistent Error Handling

- Always use try-catch blocks in async functions
- Log errors with context
- Return appropriate HTTP status codes
- Provide meaningful error messages

```typescript
try {
  // Operation
} catch (error) {
  console.error("Error [context]:", error);
  res.status(500).json({
    success: false,
    message: error instanceof Error ? error.message : "Unknown error",
  });
}
```

## Utility Functions

### 12. Centralized Utilities

- Place all utility functions in `/utils` folder
- Group related utilities in separate files
- Export utility functions for reuse across the application

```typescript
// Example: src/utils/firestore-utils.ts
export const extractDocumentIdFromReference = (
  ref: DocumentReference | string | undefined
): string | null => {
  if (!ref) return null;
  return typeof ref === "string" ? ref : ref.id;
};
```

## Authentication & Middleware

### 13. Middleware Organization

- Keep all middleware in `/middlewares` folder
- Use middleware for cross-cutting concerns (auth, validation, etc.)
- Apply middleware at route level, not controller level

```typescript
// Example: routes/router.ts
router.post("/resource", authCheck, asyncHandler(handleCreateResource));
```

### 14. Authentication Pattern

- Implement JWT-based authentication
- Store user information in request object after authentication
- Use middleware for route protection

## API Design

### 15. RESTful Conventions

- Use proper HTTP methods (GET, POST, PUT, DELETE)
- Structure URLs hierarchically
- Return consistent response formats

```typescript
// Response format
{
  success: boolean,
  data?: any,
  message?: string,
  error?: string
}
```

### 16. Route Organization

- Group related endpoints in single router file
- Use route parameters for resource identification
- Implement batch endpoints for bulk operations

## Performance Optimization

### 17. Caching Strategy

- Implement caching for frequently accessed data (e.g., tags)
- Use in-memory caching with TTL
- Invalidate cache on updates

```typescript
private static cache: Map<string, any> = new Map();
private static cacheTimestamp: number = 0;
private static readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes
```

### 18. Query Optimization

- Use composite indexes for complex queries
- Implement pagination with cursor-based approach
- Minimize document reads with selective field queries

### 19. Vector Embeddings

- Store embeddings as FieldValue.vector()
- Handle embeddings generation asynchronously
- Use background processing for non-critical operations

## Security

### 20. Input Sanitization

- Never trust user input
- Validate all inputs with Zod schemas
- Sanitize data before storing in Firestore

### 21. Access Control

- Verify user ownership before allowing updates/deletes
- Use DocumentReferences for relationships
- Implement proper authorization checks

### 22. Environment Variables

- Store sensitive configuration in `.env` files
- Never commit credentials to version control
- Use environment-specific configurations

## Testing & Documentation

### 23. Code Documentation

- Add JSDoc comments to all public methods
- Include parameter descriptions and return types
- Document complex business logic

### 24. Error Messages

- Define error messages as constants
- Provide helpful error messages for debugging
- Include relevant context in error logs

### 25. Async Handling

- Use async/await consistently
- Wrap route handlers with asyncHandler utility
- Handle promise rejections properly

## Additional Best Practices

### 26. Timestamp Management

- Always include createdAt and updatedAt fields
- Use Firestore Timestamp type, not Date
- Update timestamps automatically in models

### 27. Reference Management

- Use DocumentReference for relationships
- Create helper methods for reference creation
- Extract IDs using utility functions

### 28. Bulk Operations

- Implement batch create/update methods
- Use Promise.all() for parallel operations
- Handle partial failures gracefully

### 29. Search Implementation

- Use vector embeddings for semantic search
- Implement fallback to keyword search
- Process search results with proper formatting

### 30. Development Workflow

- Use TypeScript strict mode
- Configure proper linting rules
- Implement pre-commit hooks for code quality
