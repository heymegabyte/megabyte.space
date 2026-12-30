## ADDED Requirements

### Requirement: Preserve the current authentication boundary
Integration SHALL keep the public root, the current router source and explicit passwordless sign-in.

#### Scenario: Anonymous visit
- **WHEN** a visitor opens the public root and chooses to sign in
- **THEN** the root remains public and the sign-in page offers Google, GitHub and an email link without a password field

### Requirement: Isolate historical integrations
Recovered reference code SHALL exclude embedded credentials, personal mailing data and active deployment workflows.

#### Scenario: Inspecting a historical mailer
- **WHEN** a maintainer runs an offline example with synthetic inputs
- **THEN** the example makes no external calls and sends no mail
