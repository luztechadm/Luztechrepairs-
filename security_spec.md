# Security Specification - Luz Tech Repairs

## Data Invariants
1. A **Work Order** must belong to the authenticated owner.
2. An **Appointment** must have a valid date and time and belong to the owner.
3. **Customers** are private to each technician (owner).
4. **Diagrams** and **Categories** are shared/publicly readable but only manageable by authorized users (for now, any signed in user can create/edit to allow the user to build their library).

## The "Dirty Dozen" Payloads (Attacks)
1. **Identity Spoofing**: Creating a work order with `ownerId` of another user.
2. **Path ID Poisoning**: Using a 1MB string as a `customerId`.
3. **Ghost Field Update**: Adding `isVerified: true` to a customer document.
4. **Immutability Breach**: Changing `ownerId` of an existing work order.
5. **State Shortcut**: Moving a work order from `Pending` directly to `Cancelled` without passing through logic (if applicable, but here we just check if it's a valid status).
6. **Denial of Wallet**: Sending a 1MB string in the `issue` field of a work order.
7. **PII Leak**: A user reading another user's customer list.
8. **Relational Orphan**: Creating a work order for a non-existent customer (if we had hard relations, here we just use names but we should check `ownerId`).
9. **Timestamp Spoofing**: Sending a `createdAt` date from 2001.
10. **Array Poisoning**: Sending 100 photos in a work order (limit is 3).
11. **Enum Bypass**: Setting service type to "Explosion".
12. **Unauthorized List**: Querying all customers without a `where` clause on `ownerId`.

## The Test Plan
- Verify `PERMISSION_DENIED` for all above.
- Verify `isOwner()` correctly restricts data.
- Verify `isValid[Entity]()` blocks malformed data.
