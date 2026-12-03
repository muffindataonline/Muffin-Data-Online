# Final deployment checklist

**Nothing has been deployed.** Run these steps only after you have reviewed the changes and approved deployment.

## A. On your computer (folder: `C:\Users\nitin\Development\projects\muffin-data-react-js\muffin-data-js`)

```
npm install
npm run cleanup          # deletes the 29 dead calculator/retired files (safety-checked)
npm test                 # expect: all tests pass
npm run dev              # review at http://localhost:5173
```

Things to check in the dev preview:

- **Homepage, at desktop and mobile widths:** "Sell it to us. Get money for your old stack." sits directly above "AI has learned from the public web…".
- **The six directory pages and the four guide pages** load.
- **Forms:** submit one test entry per form (local D1), then confirm the validation messages and the success screen.

## B. Deploy (founder approval required)

```
npm run deploy           # builds and runs wrangler deploy (Cloudflare login required)
```

**Then verify live:**

1. Hard-refresh https://muffindata.online. Check the title is "Muffin Data | Global Business Data Acquisition" and the section order is correct.
2. Check https://muffindata.online/sitemap.xml lists 53 URLs.
3. Open `/data-buying-companies-india` and `/top-paying-companies-for-data`.
4. Open https://muffindata.online/calculator. It should redirect to `/get-a-data-evaluation`.
5. Submit one real test enquiry. Confirm the team and acknowledgement emails arrive, then delete the test row (D1 console).

## C. Enabling GA4 (later; needs the lawyer first)

1. The lawyer reviews `docs/legal-review/COOKIE_POLICY_DRAFT.md` and `PRIVACY_POLICY_DRAFT.md`.
2. Update `src/pages/legal/CookiePolicy.jsx` and `Privacy.jsx` with the approved text, including entity details.
3. Create the GA4 property and turn Google signals off.
4. Add `.env.production` containing `VITE_GA_MEASUREMENT_ID=G-…`.
5. Run `npm run deploy`.
6. In GA4 DebugView, check that nothing arrives before you accept, that hits arrive after accepting, and that they stop after you withdraw.

## Still requiring access or approval

| Item | Needs |
|---|---|
| Delete dead files (`npm run cleanup`) | You, on your computer (the session couldn't reach it) |
| Deploy | Founder approval + Cloudflare login |
| HTTPS and security settings check | Cloudflare dashboard |
| GA4 property and Measurement ID | Google account |
| Search Console verification and sitemap | Google account + Cloudflare DNS |
| Publishing the new Cookie and Privacy Policies | Lawyer review + founder approval |
| Form field changes and database migration | Founder approval (proposal ready) |
| Legal entity name and address, Grievance Officer, retention period | Founder (Q1–Q3, Q11) |
| Commercial agreements | Lawyer review (no approval claimed) |
