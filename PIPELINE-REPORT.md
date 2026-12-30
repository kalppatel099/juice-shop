# Secure SDLC Pipeline on OWASP Juice Shop
 
I forked a deliberately vulnerable web app, added an automated security pipeline with GitHub Actions, fixed a set of the findings, and added a pull request gate that blocks newly introduced vulnerabilities. The app's flaws are intentional and secrets in it are fake.

## Pipeline
 
| Tool | Type | What it checks | Runs on |
|------|------|----------------|---------|
| Semgrep | Static Application Security Testing | Insecure patterns in the project's own code | Every push and pull request |
| Gitleaks | Secret detection | Passwords, keys and tokens committed to the repo | Every push and pull request |
| Trivy | Software Composition Analysis | Known vulnerabilities in third-party libraries | Every push |
 
Results upload to the repository's **Security > Code scanning** tab.
 
## Results
 
| Tool | Before | After |
|------|--------|-------|
| Gitleaks | 64 | 10 |
| Semgrep | 19 | 15 |
| Trivy | 146 | 87 |

**Before:**

<img width="550" height="300" alt="Screenshot 2026-12-23 005256" src="https://github.com/user-attachments/assets/f2a91140-e4e8-4233-b8d7-024be6e148d2" />

**After:**

<img width="550" height="300" alt="Screenshot 2026-12-29 230215" src="https://github.com/user-attachments/assets/c1b69f72-4161-46a8-b264-015aa60554cd" />

 
## Fixes
 
| # | Finding | Tool | Fix | Result |
|---|---------|------|-----|--------|
| 1 | Vulnerable dependencies with a safe fix | Trivy | Ran `npm audit fix` on the lock file | Trivy 146 to 103 |
| 2 | Outdated `jsonwebtoken` (0.4.0), `pdfkit`, `sanitize-html` | Trivy | Upgraded to `jsonwebtoken` 9.0.3, `pdfkit` 0.21.0, `sanitize-html` 2.19.0 | Trivy 103 to 87 |
| 3 | Hardcoded RSA private key in `lib/insecurity.ts` | Gitleaks, Semgrep | Read the key from the `JWT_PRIVATE_KEY` environment variable instead | Gitleaks 11 to 10, Semgrep 19 to 18 |
| 4 | SQL injection in login (`routes/login.ts`) | Semgrep (error) | Replaced string concatenation with named query parameters | Semgrep 18 to 16 |
| 5 | SQL injection in product search (`routes/search.ts`) | Semgrep (error) | Replaced string concatenation with named query parameters | See #4 |
| 6 | `eval()` of user-supplied username in `routes/userProfile.ts` | Semgrep (error) | Removed the `eval` call so the input is never executed | Semgrep 16 to 15 |
 
## Pipeline gate test
 
I opened a pull request that added a file passing user input into a shell command (`exec('ls ' + req.query.dir)`). The Semgrep gate failed the pull request with one new error. After I removed the file from the branch, all 9 checks passed. I closed the pull request without merging.
 
**Failed:**

<img width="550" height="325" alt="Screenshot 2026-12-29 231138" src="https://github.com/user-attachments/assets/40d36c6a-0cf2-4186-b08d-8ef5d4b2b0ad" />

**Passed:**

<img width="550" height="325" alt="Screenshot 2026-12-29 232537" src="https://github.com/user-attachments/assets/e01d51a0-8b56-4bbf-a0c9-ecbdd25b5fb9" />

 
## Other Decisions

- **Gitleaks findings I treated as false positives:** most of the remaining ones look like seed data and public values rather than real secrets. This includes things like passkey provider IDs, a public crypto address, and demo user data.
- **Semgrep warnings I left alone:** the remaining findings are mostly standard Express behavior that Juice Shop uses on purpose (sending files, directory listing, redirects, template notes). Examples include the directory listing alerts in `server.ts`, the file sending in `fileServer.ts` and `keyServer.ts`, and the open redirect in `redirect.ts`.
- **Trivy findings I left alone:** some libraries (such as `marsdb`, `hbs` and `notevil`) have no fixed version available, and other fixes need major upgrades of packages like `sqlite3` that could break the app. I also did not touch the separate frontend lock file.

 
