## REMOVED Requirements

### Requirement: API status on the home page

**Reason**: S3-12 gives each role a home with its own work (US-028, RN-08); the
API status was a placeholder of the provisional home and tells the person
nothing they can act on. A failure of the API already shows on each section
that needs it, with "Tentar de novo".
**Migration**: None for users. Tests that waited for "API online" wait for the
content of the role's home instead. The health endpoint stays available for
monitoring; the API address and the no-secrets requirements are unchanged.
