# Settings Page Design

## Goal

Turn `Settings` into a real account-management page for freelancer identity,
login methods, and security actions.

## Scope

The page should let the user manage:

- Profile picture
- Freelancer type
- Login methods
- Password actions
- Optional business and invoice details

The username is not editable.

## Core Rules

- Username is fixed forever after signup
- Signup must clearly say: `This username cannot be changed once created.`
- A Centralee account may have one Google login method attached at a time
- A Centralee account may also have email/password login attached
- Google and email/password may coexist on the same account
- Replacing Google should replace the old Google login, not add a second one

## Main Page

The settings page should use practical sections rather than a placeholder.

Recommended sections:

- `Profile`
- `Business & invoicing`
- `Login methods`
- `Security`
- `Account rules`

## Profile Section

The profile section should allow:

- Change avatar/profile picture
- Change freelancer type

This should reuse the existing avatar upload path and existing freelancer type
validation rules where possible.

Username should be shown here as a fixed identity value, but not editable.

## Business & Invoicing Section

This section should provide optional workspace/business details that can be used
later by invoice creation.

Recommended fields:

- Legal name
- Phone number
- Company name
- A simple `I work alone` toggle or equivalent business-type choice
- Payment methods

These fields should be optional in v1. The goal is to give the freelancer a
place to store invoice-relevant identity and payment information without
blocking account setup.

### Payment Methods

The user should be able to store a small set of invoice payment methods that the
invoice feature can use later.

Recommended initial methods:

- UPI
- Bank transfer
- Other/manual instructions

These should behave as saved defaults or available methods for invoices rather
than as payment gateway integrations.

## Login Methods Section

This section should show the currently attached login methods and allow the user
to manage them on the same Centralee account.

### Google Login

Rules:

- Only one Google account may be attached at a time
- Replacing Google means signing in with the new Google account and replacing
  the old Google provider link on the same user

### Email Login

Rules:

- A Google-only user should be allowed to add email/password login later
- Adding email login should be:
  1. Enter email
  2. Set password
  3. Send verification link
- Because the user is already a verified signed-in Centralee user, setting the
  password before email verification is acceptable in this flow

### Changing Email

Email change should behave like this:

- User enters a new email
- App sends a verification link to the new email
- Old email remains the active login email until verification completes
- After verification, the new email becomes the only active email login
- The old email is discarded

This is different from simple password reset because it changes the login
identifier itself.

## Security Section

This section should include:

- Change password
- Reset password

### Change Password

For users who already have email/password login attached:

- Require current password
- Require new password
- Require password confirmation

This is an authenticated in-session security action.

### Reset Password

Reset password should remain available as a fallback action.

It should reuse the existing password-help flow built for login recovery:

- Send password-help link
- Land on `/auth/action`
- Let the user set a new password there

This is a recovery flow, not the primary in-session password-change flow.

## Account Rules Section

Show explicit rules such as:

- Username cannot be changed once created
- Public project links will depend on that username
- Login methods can be added or replaced later

## API And Behavior

V1 settings work will need authenticated account-management endpoints in
addition to the onboarding endpoints that already exist.

Likely backend responsibilities:

- Load current profile and attached login methods
- Update avatar
- Update freelancer type
- Update optional business identity fields
- Update saved invoice payment methods
- Start email add/change flow with pending verification
- Confirm email switch after verification
- Replace linked Google provider
- Change password for attached email/password login

The current auth system already supports:

- Password-help email links
- Avatar completion path
- Freelancer type validation
- Username validation and reservation

Settings should reuse those pieces where they still fit, but should not pretend
that account-management changes are the same as signup or password-recovery
flows.

## Important Differences From Existing Reset Password

The existing reset-password path is for recovering access from the login flow.

Settings introduces different concerns:

- The user is already authenticated
- Email changes affect the account login identifier
- Provider replacement must keep the same Centralee account
- Some actions need stronger verification or re-authentication

So the reset-password flow can be reused for fallback recovery, but it is not a
complete substitute for in-settings account changes.

## Guardrails

- Do not allow username edits in settings
- Do not allow multiple Google accounts on one Centralee account
- Do not activate a new email until it is verified
- Keep email/password controls hidden unless that method exists or the user is
  actively adding it
- Keep business identity and payment-method fields optional

## Tests

Cover:

- Username shown as fixed and non-editable
- Signup warning that username cannot be changed
- Optional business details can be saved without forcing company data
- Payment methods persist for later invoice use
- Google replacement behavior
- Adding email login to a Google-only account
- New email becoming active only after verification
- Change-password vs reset-password behavior
