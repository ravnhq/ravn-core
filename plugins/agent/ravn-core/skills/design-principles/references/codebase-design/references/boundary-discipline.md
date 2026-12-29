# Boundary Discipline

Adapted from pstack `principle-boundary-discipline`, MIT License, Copyright (c) 2026 Lauren Tan. See [the pstack license](LICENSE-pstack.txt).

- At system entry points such as CLI arguments, config, storage and external APIs, validate raw values while parsing them into domain types. Return errors for invalid input.
- Keep transport, storage, wire and framework representations inside adapters. Downstream code trusts parsed values and propagates errors without repeating validation.
- Keep the shell mechanical. Isolate parsing, scoring and other business logic in pure functions that run without the framework. Keep general mechanisms inside and special policy at the edge.

For a proposal, name the raw representation, accepted values, result for unknown input and first consumer that can trust the parsed type. Place every validation at the crossing it protects.
