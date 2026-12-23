# GLOSSARY.md Format

## Structure

```md
# {Context Name}

{What this context covers and why, in one or two sentences.}

## Language

**Invoice**:
A request for payment sent to a customer after delivery.
_Avoid_: Bill, payment request
```

## Rules

- Give each project-specific concept one canonical term and list synonyms under `_Avoid_`. Omit general programming concepts.
- Define what each concept is in one or two sentences. Use subheadings only for natural clusters.

## Multi-context repos

The root `GLOSSARY-MAP.md` links each context and records relationships.

```md
# Glossary Map

## Contexts

- [Ordering](./src/ordering/GLOSSARY.md) receives orders.
- [Fulfillment](./src/fulfillment/GLOSSARY.md) ships orders.
- [Billing](./src/billing/GLOSSARY.md) collects payments.

## Relationships

- **Ordering → Fulfillment** sends `OrderPlaced` to start picking.
- **Fulfillment → Billing** sends `ShipmentDispatched` to trigger invoicing.
- **Ordering ↔ Billing** share `CustomerId` and `Money`.
```
