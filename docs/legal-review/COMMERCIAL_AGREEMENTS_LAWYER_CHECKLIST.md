# Commercial agreements — lawyer review checklist

Status key: **Draft** (exists in `docs/legal-drafts/`), **Partial** (covered inside another draft), **Missing**.

| # | Agreement | Status |
|---|---|---|
| 1 | Mutual NDA | Draft (03) |
| 2 | Supplier agreement (master terms for repeat suppliers) | Missing (the DPA is deal-specific) |
| 3 | Dataset acquisition agreement | Draft (01, Option A) |
| 4 | Dataset licensing agreement | Partial (01, Option B) |
| 5 | Dataset-specific exclusivity agreement | Draft (02) |
| 6 | Provenance and ownership declaration | Draft (04, 05) |
| 7 | Data processing agreement | Partial (10, schedule only) |
| 8 | Buyer master services / data licence agreement | Missing |
| 9 | Purchase order and payment terms | Partial (08 proposal, 09 procedure); no PO template |
| 10 | Acceptance, rejection, deletion and dispute procedure | Partial (07 acceptance); rejection, cure, dispute and deletion certificate missing |

## Exclusivity: required position (founder instruction)

The 24-month exclusivity must be limited to the **specific dataset and version, rights, territory, permitted use and term expressly agreed in writing** in a signed agreement.

- It must **never** extend to all data a supplier owns, future data, the supplier's know-how, or non-covered datasets.
- No exclusivity arises from a website enquiry, evaluation, NDA or proposal.
- Draft 02 already follows this. Counsel should confirm the wording and its enforceability (Q22).

## Clause checklist (apply to each agreement as relevant)

| Clause | What to check | Where now |
|---|---|---|
| Ownership and authority to license | Seller warrants title or authority; evidence; signatory authority | 01, 04, 05 |
| Third-party rights and existing restrictions | Disclosure of prior licences, customer/vendor contract limits, open-source and third-party content | 04, 05 |
| Personal and sensitive data | Exclusion by default; if included: lawful basis, notices, de-identification standard, re-identification prohibition | 10 |
| Permitted purposes and downstream use | Exact uses; onward licensing to buyers; prohibited uses | 01 §3 |
| AI training and model-development rights | Explicit grant (training, fine-tuning, evaluation); rights in models and outputs; no claims on derived models | **Add expressly** |
| Confidentiality | Scope, term, carve-outs, relationship to the NDA | 03, 01 |
| Security controls | Only controls Muffin Data actually operates; delivery method; access | 10 |
| Retention and deletion | Supplier copies, Muffin Data copies, buyer copies; deletion certificates | 10 §7 |
| Warranties and representations | Accuracy, provenance, non-infringement, lawful collection; disclaimers | 01 (placeholders) |
| Indemnity and liability | Mutual or one-way, caps, exclusions, insurance | 01 (placeholders) |
| Audit and verification | Provenance audit; buyer audit flow-down | 10 §8 |
| Exclusivity scope and exceptions | Dataset-specific; 24 months from the Commencement Date; seller's internal use; legal-compulsion exception | 02 |
| Payment triggers and acceptance | Acceptance criteria, payment within [x] days, tax, KYC, sanctions; website "no guaranteed payment" consistency | 01 §5, 07, 09 |
| Termination and post-termination | Rights surviving; what happens to delivered data and licences | 01 |
| Cross-border transfer | Mechanisms for India, US and Canada; export controls; DOJ bulk-data rule for US-origin data | 10 §3 |
| Governing law and disputes | Choice of law and forum or arbitration per counterparty region | 03 §12, 01 (placeholders) |

**Do not treat any template as approved or signed.** No enforceability conclusion has been reached.
