# IEEE CS – BAU Architecture Decision Record

## Current implementation

The existing application is a client-side React 19 + TypeScript + Vite single-page application. It uses hash-based navigation without a router dependency, Three.js for the event gallery and particle transition, and hardcoded TypeScript data modules for public content.

## Original SRS direction

The earlier SRS identified a MERN architecture:

- React frontend
- Node.js / Express backend
- MongoDB

This project contains an Express dependency, but no implemented server entry point or API routes. It is not presently running as MERN.

## Recently discussed alternative

The recently discussed Firebase approach would use:

- Firebase Authentication
- Cloud Firestore
- Firebase Storage
- Cloud Functions

No Firebase SDK, configuration, authentication, Firestore collections, Storage uploads, or Cloud Functions are implemented in the current repository.

## Implications

MERN would require explicit REST or RPC APIs, server-side authorization, MongoDB schemas, migrations or seed/version policy, and deployment of an Express service. Firebase would reduce custom backend infrastructure but require security rules, Firebase project configuration, Authentication custom claims or another role model, Cloud Functions for privileged operations, and Cloud Storage rules.

Both options require server-authoritative membership approval and action-level permissions. Neither is selected or implemented by this audit.
