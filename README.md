# MyFinance · estorm

Private Finanzübersicht. Vercel hostet den Browser-Client und einen Same-Origin-API-Proxy; Supabase Auth überprüft die bestätigte Eigentümer-E-Mail und TOTP (AAL2), Supabase Edge Functions führen Bankzugriffe und Archivoperationen aus. Der vom Nutzer gewählte Anbieter-Tresor bleibt zusätzlich separat verschlüsselt. Keine Geheimnisse, Bankdaten oder Benutzerdaten im Repository.

## Betrieb

1. Vercel: Env-Namen aus `.env.example` als Produktionsvariablen setzen; bestätigte Eigentümer-E-Mail ist eine private Variable.
2. Supabase: `supabase/migrations` anwenden; die Edge Function `myfinance` mit eigenen Auth-Prüfungen deployen (`verify_jwt=false`, damit der serverseitige Cron und einmalige verschlüsselte Transfer funktionieren). Die service-role-only RPCs verwenden ausschließlich feste SQL-Abfragen; Rohdaten sind nicht öffentlich exponiert.
3. Auth: Eigentümer registriert sich selbst über die Website, bestätigt E-Mail und richtet TOTP ein. Kein Passwort im Repository oder im Chat.
4. Cron: zweimal UTC 05/06 Uhr aufrufen, serverseitig nur um 07 Uhr Europe/Berlin ausführen (Sommer-/Winterzeit). Einmal pro Tag durch atomaren Archivstatus begrenzt. Bestehende Bankfreigaben und manuelle Zuordnungen bleiben erhalten. Bei neuen Freigaben muss die Produktions-Callback-URL in Enable Banking hinterlegt sein.

### App releases
Set the same increasing version identifier in `public/app.js` (`APP_VERSION`) and `public/version.json` for every production deployment. The dashboard checks the no-cache manifest on startup, every two minutes while visible, on return to the tab, and manually. Updates are user-triggered; open operations must finish and the existing archive/local snapshot is saved before reloading.

### Private feedback and category rules
The red flag opens a private report form with page/version and an optional user-selected or consent-based screen capture. Reports are stored separately from transaction archives in the private `feedback_report` table; text and images are AES-GCM sealed server-side. Authenticated owner-only AAL2 endpoints list, view and mark reports resolved. They do not automatically send private screenshots to third parties.
Category rules are saved in the encrypted financial snapshot, scoped by direction, normalized payee and purchase-purpose/recognized processor merchant. The same matching is used for manual imports and the background bank sync. Existing manually categorized unrelated purchases are never recategorized in bulk.
