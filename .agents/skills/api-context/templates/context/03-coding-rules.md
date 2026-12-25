# API coding rules

## Principles

| Principle | In this codebase |
|-----------|------------------|
| Single responsibility | One layer, one job — see [02-architecture.md](02-architecture.md). A function does one thing |
| Open/closed | Extend by adding a class or a strategy, not by growing an `if` chain |
| Liskov | A subclass or protocol implementation honours the whole contract it replaces |
| Interface segregation | Small `Protocol`s a caller actually needs, not one wide base class |
| Dependency inversion | Services and dependencies receive what they need through `__init__`, injected with `Depends` — never constructed inside |
| Don't repeat yourself | The second copy of logic is a smell; the third is a bug. Shared code moves to `core/` |
| You aren't gonna need it | No option, layer, or abstraction without a caller today |

Design patterns, where they fit — not by default:

- **Service class** — every resource; one class per resource in `services.py`
- **Dependency injection** — FastAPI `Depends`, for services, the session, the current user, permission checks
- **Dependency class** — a callable class when a dependency needs configuration (`RequirePermission("purchase_orders.approve")`)
- **Strategy** — interchangeable behaviour (pricing rules, notification channels)
- **Factory** — a `@classmethod` alternative constructor when an object has several valid starting points
- **Unit of work** — one session per request; the service commits once per use case

## Code that explains itself

- Names say what a thing is or does: `approve_purchase_order`, not `process`
- **No comments** that repeat the code. Write a comment only when the code cannot say it —
  a business rule's reason, a workaround and its cause, a non-obvious constraint
- Docstrings on public service methods and anything exported from `core/`, saying what it
  does and what it raises
- A function longer than 30 lines, or with more than four parameters, is doing too much
- A file longer than 100 lines (about 1,000 tokens) is split by responsibility — see
  [02-architecture.md](02-architecture.md) — When a file outgrows one responsibility

## Pythonic code and syntactic sugar

Write the idiom on the left. The right column is what it replaces.

| Write | Not |
|-------|-----|
| `[line.total for line in lines if line.is_active]` | a loop that appends to a list |
| `{user.id: user for user in users}` | a loop that fills a dict |
| `sum(line.total for line in lines)` — a generator, no brackets | `sum([line.total for line in lines])` |
| `any(line.is_overdue for line in lines)`, `all(...)` | a loop with a flag |
| `for number, line in enumerate(lines, start=1):` | `for i in range(len(lines)):` |
| `for line, price in zip(lines, prices, strict=True):` | indexing two lists by position |
| `first, *rest = items` / `name, email = row` | `items[0]`, `items[1:]` |
| `{**defaults, **overrides}` | copying then calling `update` in a loop |
| `if 0 < quantity <= limit:` | `if quantity > 0 and quantity <= limit:` |
| `status = "late" if is_overdue else "open"` | a four-line `if`/`else` that assigns one name |
| `if (order := await self.find(order_id)) is None:` — only when it saves a second call | calling `find` twice |
| `if items:` / `if not name:` | `if len(items) > 0:` / `if name == "":` |
| `if value is None:` | `if value == None:` or `if not value:` when `0` is valid |
| `isinstance(value, Money)` | `type(value) == Money` |
| `settings.get("timeout", 30)` | `if "timeout" in settings: ... else: ...` |
| `with path.open() as file:` / `async with httpx.AsyncClient() as client:` | `open()` and a manual `close()` |
| `f"Order {order.number} approved"` | `"Order %s" % number`, `.format()` |
| `logger.info("Order %s approved", order.id)` — logging formats lazily | an f-string inside a log call |
| `datetime.now(UTC)` | `datetime.utcnow()` or a naive `datetime.now()` |
| `Path(base) / "exports" / name` | `os.path.join(...)` |
| `Counter(statuses)`, `defaultdict(list)`, `itertools.batched(ids, 100)` | hand-written counting, grouping or chunking |

Language features:

- **Type hints** on every function, parameter and return. `X | None`, `list[str]`,
  `dict[str, int]` — never `Optional`, `List`, `Dict`. A `type` alias names a repeated
  type: `type UserId = UUID`
- **`Annotated` dependencies** — name each one once and reuse it:
  `SessionDep = Annotated[AsyncSession, Depends(get_session)]`
- **`match`** for branching on an enum or a shape with three or more cases
- **`Enum` / `StrEnum`** for a fixed set of values — never bare strings
- **`@dataclass(frozen=True, slots=True)`** for value objects that are not schemas
- **Decorators**: `@property` for a computed attribute; `@cached_property` when it is
  expensive and the object does not change; `@classmethod` for alternative constructors
  (`Money.zero("PHP")`); `@staticmethod` only for a helper that truly belongs to the class;
  `@functools.cache` on `get_settings()`
- **Context managers** you write yourself use `@contextmanager` / `@asynccontextmanager`
  when a class would only hold `__enter__` and `__exit__`
- **Early return** over nested `if`; guard clauses first, the main path last, unindented
- **EAFP** where failure is rare — `try` the operation and catch the specific exception —
  rather than checking every precondition first
- **`__all__`** in every resource `__init__.py`, listing its public surface
- `logging` with a module logger (`logger = logging.getLogger(__name__)`), never `print`

Never:

- A mutable default argument — `def f(items: list[str] | None = None)`, then `items = items or []`
- A bare `except:` or `except Exception: pass`
- `global`, `eval`, `exec`, or `import *`
- A one-line comprehension so dense it needs a comment — write the loop

## Dunder methods

Implement a dunder method only when the object really behaves that way. Each one has a
common use in this codebase:

| Method | Use it for | Example here |
|--------|-----------|--------------|
| `__init__` | Receiving dependencies in services and dependency classes — assignment only, no I/O | `PurchaseOrderService.__init__(self, session: SessionDep, user: CurrentUser)` |
| `__call__` | A dependency class FastAPI calls per request, configured once | `RequirePermission("purchase_orders.approve")` used as `Depends(...)` |
| `__post_init__` | Validating or normalising a dataclass value object after construction | `Money` refuses a currency that is not three letters |
| `__repr__` | Debugging and logs — the class, the id and key fields, **never a secret** | `PurchaseOrder(id=…, number='PO-0042', status='open')` |
| `__str__` | A natural display form, when there is one | `str(money)` → `"PHP 1,250.00"` |
| `__eq__` / `__hash__` | Value objects compared by value; `@dataclass(frozen=True)` writes both | two `Money("PHP", 10)` are equal |
| `__lt__` + `@functools.total_ordering` | Value objects with a natural order | sorting `Money` of one currency, or a `Version` |
| `__add__`, `__sub__`, `__mul__` | Arithmetic value objects — raise on a mismatch instead of guessing | `subtotal + tax`; `Money + Money` of different currencies raises |
| `__len__`, `__iter__`, `__contains__`, `__getitem__` | Collection-like domain objects | `"purchase_orders.approve" in permissions`; `for line in order_lines:` |
| `__bool__` | Only when "empty" or "valid" is unambiguous | an empty `PermissionSet` is falsy |
| `__enter__` / `__exit__`, `__aenter__` / `__aexit__` | Objects that hold a resource and must release it | a client wrapper for an outside API: `async with PaymentGateway() as gateway:` |
| `__init_subclass__` | Registering strategies automatically as they are defined — rare | each `NotificationChannel` subclass registers its `name` |

Do not:

- Override `__eq__` or `__hash__` on SQLAlchemy models — a row's identity is its `id`
- Use `__del__` for cleanup — use a context manager
- Use `__getattr__` / `__setattr__` for magic attributes — it hides typos and breaks type checking
- Add an operator a reader would have to look up — `order + line` is not obvious; `order.add_line(line)` is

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

- One service class per responsibility. When `services.py` holds a second class, or a
  responsibility its name does not cover, split it into `services/<responsibility>.py` —
  see [02-architecture.md](02-architecture.md) — When a file outgrows one responsibility
- A service class takes its dependencies in `__init__` and is injected with `Depends()`
- A dependency class with configuration implements `__call__`
- Tables in a resource's `models.py` inherit `AuditBase` from `core/models.py` (`__abstract__ = True`) and set
  `__tablename__`; columns are `Mapped[...]` with `mapped_column`, never a bare `Column`
- A table is never returned from an endpoint — the router returns a `<Thing>Read` schema

## Pydantic on every way in and out

1. Every request body, query model, and response is a Pydantic class in the resource's `schemas.py`
2. Separate classes per direction: `<Thing>Create`, `<Thing>Update`, `<Thing>Read` — never
   one class for all three, and never the SQLAlchemy model
3. `model_config = ConfigDict(extra="forbid")` on input classes, so unknown fields are refused
4. `from_attributes=True` on read classes built from table rows
5. Constrain fields where they are declared: `Field(min_length=1, max_length=200)`,
   `EmailStr`, `Annotated[int, Field(gt=0)]`
6. Settings are a `pydantic-settings` class; outside API responses are parsed into a class
   before use

## Errors

- Raise an exception from `core/exceptions.py` with a stable `code`; never `HTTPException`
  outside a router
- Never `except Exception: pass`. Catch what you can handle; let the rest reach the handler
- Never return `None` to mean "failed". Raise

## Async

- Endpoints, services and dependencies are `async def` when they await I/O; never call
  blocking I/O inside one
- Use `AsyncSession` from `sqlalchemy.ext.asyncio`, made by `async_sessionmaker` with
  `expire_on_commit=False`, and an async HTTP client (`httpx.AsyncClient`)

## Formatting

`ruff format` and `ruff check` settings in `pyproject.toml` are the style. Line length 100.
Imports: standard library, third party, then `app`, as `ruff` sorts them. `ruff`'s `UP`
(pyupgrade), `SIM` (simplify), `C4` (comprehensions) and `PIE` rules are on, so the
older forms above are flagged.
