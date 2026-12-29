# Migrate Callers Then Delete Legacy APIs

Adapted from pstack `principle-migrate-callers-then-delete-legacy-apis`, MIT License, Copyright (c) 2026 Lauren Tan. See [the pstack license](../../codebase-design/references/LICENSE-pstack.txt).

Use the caller inventory from [the migration entry](../guide.md) to account for every caller. Confirm that only code in this repo can reach the old entry, it all ships together, and the project permits a coordinated break. Any outside or unmeasured caller sends the work back to the compatibility path.

Use [Build the Lever](../../../../ship-this/references/principle-build-the-lever/guide.md) to migrate every inventoried caller with a repository codemod. Verify a second run changes nothing. Update tests to assert the replacement contract and remove only tests exclusive to the retired contract.

Before deletion, rerun the inventory without the old definition and adapter. Require zero remaining calls and passing checks on the replacement. After the lever runs, search the migrated scope for the old name and clear every remaining occurrence — calls, comments, and test names alike — before reporting done. Any newly discovered caller invalidates the inventory and reopens the choice of path.
