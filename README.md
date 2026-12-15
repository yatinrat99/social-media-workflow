## 🔐 Demo Login Credentials

Use the following demo accounts to explore the CreativeFlow application.

| Role | Email | Password |
|---|---|---|
| Admin | admin@test.com | Admin@123 |
| SME (Social Media Executive) | sme@test.com | Sme@123 |
| Designer | des@test.com | Des@123 |

## 👥 Role-Based Access & Permissions

### 1. Admin
- Login to Admin Dashboard.
- Create and manage tasks.
- Assign tasks to SMEs.
- View all tasks.
- Review and approve/reject submitted references.
- View submitted creatives.
- Give final approval or rejection to creatives.
- Monitor the complete workflow.

### 2. SME (Social Media Executive)
- Login to SME Dashboard.
- View tasks assigned by Admin.
- Upload reference images, videos, PDFs and links.
- View reference approval status.
- Assign or change Designers after reference approval.
- View submitted creatives.
- Approve or reject creatives with feedback.

### 3. Designer
- Login to Designer Dashboard.
- View tasks assigned by SME.
- View approved references.
- Create social media creatives.
- Upload creative files.
- View creative submission status.
- Review feedback from SME.

## 🔄 Project Workflow

Admin → Create Task → Assign SME

SME → Upload Reference

Admin → Approve / Reject Reference

SME → Assign Designer

Designer → Create & Upload Creative

SME → Approve / Reject Creative

Admin → Final Approval

## 🛠️ Technology Stack

- React.js
- Node.js
- Express.js
- MongoDB
- JWT Authentication
- REST API
- Multer for File Uploads
- Vercel Blob for persistent deployment uploads
- CSS

## Deploying to Vercel

The root `vercel.json` configures two services:

- `client`: Vite frontend, serving all paths other than `/api/*`. Its service
  installs production and development dependencies from
  `client/package-lock.json`, then runs the Vite production build. React Router
  deep links rewrite to `index.html`.
- `server`: Express backend, publicly routed only at `/api/*`.

There are no inter-service bindings: the browser calls the API through the
same-origin `/api` path. The local `/uploads` static route remains for
development; deployed uploads use Vercel Blob URLs directly.

Before deploying, connect a **public** Vercel Blob store to preserve the app's
existing public access to uploaded files, and set
`MONGO_URI` and `JWT_SECRET` for the server service in Vercel's environment
settings. The Blob SDK uses Vercel's provided OIDC credentials at runtime;
do not add `VERCEL_OIDC_TOKEN` or Blob credentials to source control. For local
development, uploads continue to use `server/uploads`. To test Blob uploads
outside Vercel, configure `BLOB_READ_WRITE_TOKEN` locally.

New uploads on Vercel are stored as public Blob URLs. Existing database records
that point to local `/uploads/...` files are not migrated automatically; those
files must be migrated to Blob storage and their record URLs updated if they
need to remain available after deployment.

**Note:** These are demo credentials for testing. Do not use demo passwords in production.