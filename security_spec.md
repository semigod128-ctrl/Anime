# ANIMEVERSE Security Specification

## 1. Data Invariants
1. **User PII Isolation**: User profiles (`/users/{userId}`) contain email addresses and preferences. Only the profile owner (`request.auth.uid == userId`) or a verified administrator may read a profile.
2. **Privilege Boundary**: Users cannot self-assign `role: "admin"` on registration or profile update. Admin privileges are verified exclusively via verified admin email (`semigod128@gmail.com` with `email_verified == true`) or an existing `/admins/{uid}` document.
3. **Subcollection Master Gate**: Library items, watch history, reading progress, and release reminders under `/users/{userId}/*` require a valid parent `/users/{userId}` document and strictly bind `userId == request.auth.uid`.
4. **Catalog Publishing Integrity**: Public readers can only list or get `/catalogAnime` and `/catalogManga` documents where `visibility == "published"`. Only verified admins can create, edit, or delete catalog entries.
5. **Temporal & Volumetric Integrity**: All timestamps must equal server `request.time`; all string and array fields enforce strict `.size()` bounds; all document IDs match `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Escalation**: Creating `/users/u1` with `{ role: "admin" }`.
2. **Shadow Field Injection**: Updating `/users/u1` with extra ghost key `{ isPremium: true }`.
3. **Cross-User PII Read**: Authenticated `u2` calling `get` on `/users/u1`.
4. **Unverified Email Spoof**: Request claiming admin email with `email_verified: false`.
5. **Identity Spoofing in Library**: Creating `/users/u1/library/item1` with `{ userId: "u2" }`.
6. **Orphaned Library Entry**: Creating `/users/u99/library/item1` when `/users/u99` does not exist.
7. **ID Poisoning**: Creating `/users/u1/library/../../evil$id` with invalid characters or length > 128.
8. **Timestamp Forgery**: Creating a watch history entry with client-forged `createdAt` != `request.time`.
9. **Value Poisoning on Update**: Updating `displayName` with a 500-character string exceeding maxLength 80.
10. **Immutable Field Tampering**: Updating `createdAt` or `uid` on `/users/u1`.
11. **Non-Admin Catalog Write**: Standard user attempting to create `/catalogAnime/hack-anime`.
12. **Draft Catalog Scraping**: Unauthenticated user attempting `get` on `/catalogAnime/draft1` where `visibility == "draft"`.
