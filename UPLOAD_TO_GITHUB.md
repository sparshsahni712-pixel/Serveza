# Upload this archive to GitHub

1. In GitHub, open `sparshsahni712-pixel/Serveza`.
2. Switch to the existing `phase-2-auth` branch. Do not select `main`.
3. Upload the contents of this ZIP while preserving the folder structure. Do not upload the outer `Serveza-phase-2-auth` folder as an extra nested directory if GitHub's upload UI is showing its contents.
4. Commit with message: `Prepare Phase 2 auth and Neon Worker foundation`.
5. Do not merge the branch into `main` and do not deploy yet.

The archive intentionally omits the old root `package-lock.json` because it did not contain the newly added Better Auth dependency. Running `npm install` at the project root will generate a consistent lockfile. The Worker has its own dependencies and must be installed separately from `worker/`.

This is a staging implementation, not a verified production release. See `PHASE_2_STATUS.md` before running database SQL or deploying.
