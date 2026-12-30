# Historical examples

This directory is outside the production workspace. It has no deployment targets, workflows, database configuration or live service bindings. Use Node 24 or newer and run `npm test` and `npm run typecheck` here after installing the local dependencies.

## Skills showcase and newsletter

The old skills website now lives at skillsl.ink. The archived static content and its subscription form illustrate the previous design. The handler requires an injected service binding and list identifier. Its tests provide a local fake.

The Listmonk container reference accepts required settings from its environment. It has no credentials, container image selection, automatic database installation or Cloudflare route. The startup script requires a pre-provisioned database.

## Newark fundraising

The historical campaign is an offline preview. Supply synthetic records and a sender to `previewCampaign` as shown in `newark-fundraising.test.mjs`. It ranks prospects, validates addresses, flags duplicates, renders both letter formats and reports dry-run totals. No sender identity, contact list, donation link or dispatch credentials are preconfigured. The campaign copy is historical and requires review before reuse.
