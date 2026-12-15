# social-media-workflow

## Sync demo accounts

From the `server` directory, run `npm run seed` to create or repair the predefined demo accounts. The seed updates only their matching email records, hashes each configured password, and sets the expected role without creating duplicates.

## Run in GitHub Codespaces

Open two terminals in the workspace:

```sh
cd server && npm run dev
```

```sh
cd client && npm run dev
```

Codespaces forwards ports 5173 (frontend) and 5000 (API) using `.devcontainer/devcontainer.json`. The frontend calls the API through the relative `/api` path and Vite proxies it to the backend.