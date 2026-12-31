# JAGUAR Security Specification

## 1. Data Invariants
- Every record belongs strictly to the authenticated, email-verified Google user (`userId == request.auth.uid` and `data.ownerId == request.auth.uid`).
- No cross-user read, list, write, or delete is allowed anywhere in the database.
- Default-deny catch-all closes all unlisted paths (including `test/connection`).
- All document IDs match `^[a-zA-Z0-9_\-]+$` and are `<= 128` chars.
- Every string field enforces strict `.size()` caps; `items` array on invoices is capped at `<= 50` entries with first-element map check.
- Immutable fields (`ownerId`, `createdAt`) cannot be modified after creation.
- Timestamps (`createdAt`, `updatedAt`) are strictly validated against `request.time`.
- Cancelled invoices are locked against further state changes.
- Updates use explicit `incoming().diff(existing()).affectedKeys().hasOnly(...)` allowlists wrapped by `isValid[Entity](incoming())`.
- Branding data URLs (logo/signature/stamp) live in their own compact document (`meta/branding`) with hard character limits (`<= 280000` logo, `<= 220000` signature/stamp) so the total stays comfortably under Firestore's 1MB document ceiling.

## 2. Dirty Dozen Payloads (Must All Yield PERMISSION_DENIED)
1. Cross-tenant `get` on `/users/otherUid/invoices/inv1` by `attackerUid`.
2. Cross-tenant `list` on `/users/otherUid/contacts` by `attackerUid`.
3. Unverified email user attempting to create a warehouse.
4. Creating a product with spoofed `ownerId: "victimUid"`.
5. Shadow field injection: creating a contact with extra key `isAdmin: true`.
6. Oversized document ID (`> 128` chars or special chars `../../`).
7. Creating a product with negative `costPrice` or `salePrice`.
8. Creating an invoice with `items: []` or `items.size() > 50` or non-map first element.
9. Modifying an immutable field (`ownerId` or `createdAt`) on update of an invoice.
10. Modifying a cancelled invoice (`status == 'cancelled'`).
11. Client-forged timestamp (`createdAt: '2020-01-01T00:00:00Z'`) instead of `request.time`.
12. Value poisoning: updating `transaction.amount` to a string or `<= 0`, or injecting a `> 280KB` string into `branding.logoDataUrl`.
