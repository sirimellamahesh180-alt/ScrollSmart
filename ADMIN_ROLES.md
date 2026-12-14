# Administrator roles

Exactly two backend roles are supported:

- `manager`
- `superAdmin`

Roles are read only from `adminUsers/{uid}` records by trusted Cloud Functions. A verified Firebase UID and email are required for provisioning.

Managers may manage students/courses/exams/support/community, view payments, submit refunds, and initiate settlement change requests. Managers cannot approve or execute refunds or manage admins.

Super Admins receive all Manager permissions plus refund approval/execution, pricing, security, audit, admin management, and destructive operations.

Intended initial assignments:

- `sirimellamahesh180@gmail.com`: Super Admin
- `saikrishnateegala0@gmail.com`: Manager
- `chinmypatluri007@gmail.com`: Manager

These assignments are not automatic. Use `provisionAdmin` only after verifying that the Firebase Authentication account exists and email verification is complete.
