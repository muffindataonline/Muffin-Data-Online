# DATA PROCESSING AND SECURITY SCHEDULE

> DRAFT FOR LEGAL AND SECURITY REVIEW. Schedule 3 to the Data Purchase Agreement. Where personal data is involved, counsel must confirm roles and transfer mechanisms under each applicable law (e.g. DPDP Act (India), GDPR/UK GDPR, CCPA/CPRA, PIPL, LGPD, POPIA).

## 1. Personal data in the Dataset
- Included: ☐ None ☐ Yes — categories of data subjects: [ ]; categories of data: [ ]; sensitive categories: [ ]
- Legal basis for original collection and for transfer: [ ]
- Roles: Seller is [controller/data fiduciary]; Muffin Data is [independent controller / processor] for [purposes].

## 2. Minimisation and de-identification
- Before delivery the Seller shall remove: direct identifiers [names, emails, phone numbers, addresses, ID numbers, account numbers], free-text identifiers where feasible, and [other].
- Method: [pseudonymisation / aggregation / masking / generalisation / other]; performed by [Seller / Muffin Data under processing terms].
- Muffin Data shall not attempt to re-identify individuals and shall contractually prohibit downstream recipients from doing so.
- The Parties acknowledge de-identification alone may not resolve all legal obligations.

## 3. International transfers
Origin country/countries: [ ]  Destination: [ ]  Mechanism: [adequacy / standard contractual clauses / IDTA / permitted transfer under local law / consent]  Localisation restrictions: [ ]

## 4. Secure delivery
- Approved methods: [encrypted SFTP with key-based auth / pre-signed time-limited object storage link / encrypted physical media via tracked courier]
- Encryption: in transit TLS 1.2+; at rest AES-256 [or equivalent]
- Integrity: SHA-256 checksums for each file
- Access: named individuals only; MFA; access logs retained [12] months
- **Never** via email attachment or public file-sharing links

## 5. Security measures (Muffin Data)
Access control and least privilege; encryption at rest and in transit; logging and monitoring; vulnerability management; staff confidentiality obligations; incident response plan. (List only measures actually implemented. Do not claim ISO 27001, SOC 2 or other certifications unless obtained and verified.)

## 6. Incidents
Each Party shall notify the other without undue delay (and within [48/72] hours) of a personal data breach affecting the Dataset, and cooperate on regulatory notifications.

## 7. Return, deletion and retention
- Samples received during evaluation: deleted within [30] days after evaluation ends or on request.
- Dataset: retained by Muffin Data per the Agreement [ownership: indefinitely / licence: for licence term].
- On termination: [return / deletion / retention] as follows: [ ]; written certification of deletion on request.

## 8. Audit and cooperation
Reasonable information to demonstrate compliance; assistance with data subject requests relating to the Dataset where applicable.
