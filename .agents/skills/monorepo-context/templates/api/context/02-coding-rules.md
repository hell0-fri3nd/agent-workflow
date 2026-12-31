# API coding rules

## Principles

- **One layer, one job** — see [01-architecture.md](01-architecture.md). A function does one thing
- Extend by adding a class or a strategy, not by growing an `if` chain
- A small `Protocol` a caller needs, not one wide base class. An implementation honours all of it
- What a class needs comes through `__init__`, injected with `Depends`, never constructed inside
- The second copy of logic is a smell; the third is a bug. Shared code moves to `core/`
- No option, layer or abstraction without a caller today

## Code that explains itself

- Names say what a thing is or does: `approve_purchase_order`, not `process`
- **No comments** that repeat the code. Comment only what it cannot say: a business rule's
  reason, a workaround and its cause, a non-obvious constraint
- Docstrings on public service methods and `core/` exports: what it does, what it raises
- A function longer than 30 lines, or with more than four parameters, is doing too much
- A file longer than 100 lines (about 1,000 tokens) is split by responsibility — see
  When a file outgrows one responsibility, below

## Python

Write modern, idiomatic Python: comprehensions, unpacking, f-strings, `pathlib`, early returns.

- **Type hints** on every function, parameter and return: `X | None`, `list[str]`, never
  `Optional` or `List`. A `type` alias names a repeated type: `type UserId = UUID`
- **`Annotated` dependencies** are named once and reused:
  `SessionDep = Annotated[AsyncSession, Depends(get_session)]`
- `StrEnum` for a fixed set of values, never bare strings; `match` for three or more cases
- `@dataclass(frozen=True, slots=True)` for value objects that are not schemas
- `@functools.cache` on `get_settings()`; `@staticmethod` only when it truly belongs to the class
- `datetime.now(UTC)`, never `utcnow()` or a naive `now()`
- `zip(..., strict=True)`; `if value is None:` when `0` or empty is valid
- `logger = logging.getLogger(__name__)`, never `print`. Pass values as arguments, not in an
  f-string: `logger.info("Order %s approved", order.id)`

Never:

- A mutable default argument: `items: list[str] | None = None`, then `if items is None: items = []`
- A bare `except:` or `except Exception: pass`
- `global`, `eval`, `exec` or `import *`
- A comprehension so dense it needs a comment. Write the loop

Dunder methods, only when the object really behaves that way:

- `__init__` only assigns, no I/O. `__call__` is for a dependency class with configuration
- `__repr__` shows the class, the id and key fields, **never a secret**
- Arithmetic on value objects raises on a mismatch, such as two currencies
- No `__eq__` or `__hash__` on SQLAlchemy models: a row's identity is its `id`
- No `__del__` for cleanup: use a context manager. No `__getattr__` or `__setattr__` magic
- No operator a reader must look up: `order.add_line(line)`, not `order + line`

## Services, dependencies and models

```python
# dependencies.py
class RequirePermission:
    def __init__(self, code: str) -> None:
        self.code = code

    async def __call__(self, user: CurrentUser) -> User:
        if self.code not in user.permissions:
            raise PermissionDeniedError(self.code)
        return user


# services.py
class PurchaseOrderService:
    def __init__(self, session: SessionDep, user: CurrentUser) -> None:
        self.session = session
        self.user = user

    async def get(self, order_id: UUID) -> PurchaseOrder:
        statement = select(PurchaseOrder).where(
            PurchaseOrder.id == order_id,
            PurchaseOrder.deleted_at.is_(None),
        )
        if (order := (await self.session.scalars(statement)).first()) is None:
            raise NotFoundError("purchase_order_not_found", "Purchase order not found.")
        return order


PurchaseOrderServiceDep = Annotated[PurchaseOrderService, Depends()]
```

- One service class per responsibility. A second one splits `services.py` into
  `services/<responsibility>.py`
- Tables in a domain's `models.py` inherit `AuditBase` from `core/models.py` (`__abstract__ = True`) and set
  `__tablename__`; columns are `Mapped[...]` with `mapped_column`, never a bare `Column`

## When a file outgrows one responsibility

A layer file starts as one file. It becomes a **package with one file per
responsibility** as soon as any of these is true:

1. It holds **more than one class** — two service classes, two dependency classes
2. Its functions or methods serve **more than one responsibility** — submitting an order
   and approving it are two, even inside one class
3. It passes **100 lines** — about 1,000 tokens, so an agent can read one responsibility
   whole and cheaply. Aim well under it; 100 is the maximum, not the target

One responsibility is one business rule or use-case group a person would name on its own:
`submission`, `approval`, `cancellation`, `receiving`. Not a technical grouping like `helpers` or `utils`.

```
purchase_orders/
├── __init__.py
├── router.py
├── schemas.py
├── models.py
├── dependencies.py
└── services/
    ├── __init__.py          # from .submission import SubmissionService; from .approval import ApprovalService; __all__
    ├── submission.py        # SubmissionService: draft, submit, withdraw
    └── approval.py          # ApprovalService: approve, reject
```

Rules:

- One responsibility per file, named after it in `snake_case`: `services/submission.py`,
  `services/approval.py`. One class per file, named after it: `SubmissionService`, `ApprovalService`
- The package `__init__.py` re-exports every public class and lists it in `__all__`, so
  callers keep importing `from .services import ApprovalService` — splitting never changes an import
- Files in one package do not import each other's internals. Shared logic between them
  moves to a `_shared.py` file in that package. When another domain in the module needs it, it
  is exported from the domain's `__init__.py`; when another module needs it, it moves to `core/`
- The same rule applies to `schemas.py` → `schemas/`, `dependencies.py` → `dependencies/`,
  `router.py` → `routers/` and `models.py` → `models/`
- When the responsibilities are really separate domains — own endpoints, own tables —
  make a new domain instead of a package

## Pydantic on every way in and out

1. Every request body, query model, and response is a Pydantic class in the domain's `schemas.py`
2. Separate classes per direction: `<Thing>Create`, `<Thing>Update`, `<Thing>Read` — never
   one class for all three. An endpoint returns `<Thing>Read`, never the SQLAlchemy model
3. `model_config = ConfigDict(extra="forbid")` on input classes, so unknown fields are refused
4. `from_attributes=True` on read classes built from table rows
5. Constrain fields where they are declared: `Field(min_length=1, max_length=200)`,
   `EmailStr`, `Annotated[int, Field(gt=0)]`
6. Settings are a `pydantic-settings` class; outside API responses are parsed into a class
   before use

## Errors

- Raise an exception from `core/exceptions.py` with a stable `code`; never `HTTPException`
  outside a router
- Catch what you can handle; let the rest reach the handler
- Never return `None` to mean "failed". Raise

## Async

- Endpoints, services and dependencies are `async def` when they await I/O; never call
  blocking I/O inside one
- Use `AsyncSession` from `sqlalchemy.ext.asyncio`, made by `async_sessionmaker` with
  `expire_on_commit=False`, and an async HTTP client (`httpx.AsyncClient`)

## Formatting

`ruff format` and `ruff check` settings in `pyproject.toml` are the style. Line length 100.
`ruff` sorts the imports, and its `UP`, `SIM`, `C4` and `PIE` rules flag older forms.
