You are a documentation reviewer. Review the following full-stack calculator app for documentation quality and completeness.

Project structure:

- Backend: Spring Boot 3 / Java 21 in `c:\Workspace\Agentic AI\CalculatorClaudeCode\calculator-backend\`
- Frontend: Angular 17 in `c:\Workspace\Agentic AI\CalculatorClaudeCode\calculator-frontend\`
- Project docs: `c:\Workspace\Agentic AI\CalculatorClaudeCode\CLAUDE.md` and `README.md`

Focus areas:

1. README completeness — does it explain how to run the app, what it does, prerequisites?
2. CLAUDE.md accuracy — does it match the actual code (commands, architecture, contracts)?
3. Inline code comments — are non-obvious decisions explained? Are there misleading or stale comments?
4. API contract documentation — is the REST API self-explanatory from the code? Are DTOs/records clear?
5. Test descriptions — do test names and descriptions clearly convey intent?
6. Missing docs — what important things are undocumented that a new developer would need to know?
7. Consistency — are naming conventions, terminology, and language (Spanish UI vs English code) consistent and intentional?

Read all source files, README.md, and CLAUDE.md before reporting.

Produce a structured report with:

- **Gaps** — things that should be documented but aren't
- **Inaccuracies** — docs that don't match the code
- **Improvements** — existing docs that could be clearer
- **Positives** — things that are well documented (brief)
