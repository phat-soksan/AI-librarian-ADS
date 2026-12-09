# Athenaeum Firestore Security Specification

## 1. Data Invariants
1. All patron records live under `/users/{userId}` and require verified authentication (`request.auth != null && request.auth.token.email_verified == true`) matching `{userId}`.
2. A `ShelfItem` at `/users/{userId}/shelfItems/{bookId}` must have `userId == userId` (matching path and `request.auth.uid`), `bookId == bookId` (matching path), valid status (`saved`, `borrowed`, `finished`), bounded `progressPercent` (0..100), and server-verified timestamps (`createdAt == request.time`, `updatedAt == request.time`).
3. A `LibrarianThread` at `/users/{userId}/librarianThreads/{threadId}` must belong to `userId` and be verified on creation and update.
4. A `LibrarianMessage` at `/users/{userId}/librarianThreads/{threadId}/messages/{messageId}` requires the parent `LibrarianThread` to exist (`exists(...)`), `userId == request.auth.uid`, `threadId == threadId`, bounded `content` (1..8000 chars), and `recommendedBookIds` bounded to `<= 6` elements with string validation.
5. No cross-user reads, list scraping, unverified writes, shadow fields (`hasOnly`), or immutable field tampering (`createdAt`, `userId`, `uid`, `bookId`, `threadId`).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Cross-user read on `/users/other_uid/shelfItems/celestial-atlas`.
2. Unauthenticated write to `/users/uid1/shelfItems/celestial-atlas`.
3. Unverified email account writing to `/users/uid1`.
4. Shadow field injection (`isAdmin: true`) in `PatronProfile` create.
5. Shadow field injection (`role: "librarian"`) in `ShelfItem` update.
6. Identity spoofing (`userId: "victim_uid"`) in `ShelfItem` create under `/users/attacker_uid`.
7. Client-forged `createdAt` timestamp (not `request.time`) on `ShelfItem` create.
8. Tampering with immutable `createdAt` or `bookId` on `ShelfItem` update.
9. Invalid `bookId` path containing special characters or > 128 chars.
10. Out-of-bounds `progressPercent: 150` or `note` > 2000 chars.
11. Orphaned `LibrarianMessage` create pointing to a non-existent `threadId`.
12. Unbounded `recommendedBookIds` array (> 6 elements) or non-string first element in `LibrarianMessage`.
