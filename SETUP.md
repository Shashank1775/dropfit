# Setup: what you need to do

The app already runs with no setup: `npm install && npm run dev` gives you the full demo in simulated mode, with no keys and 0 credits. The steps below are for live Clothsy renders, the deploy and the submission. Only you can do them.

Do them **in this order**. Connect Blob storage before your first live render, so every render is paid for once and both your laptop and the deploy see it.

## 1. Clothsy API key

1. Sign in with Google at https://app.clothsyai.fabricvton.com/login.
2. Open **Developer API** (https://app.clothsyai.fabricvton.com/api-keys) and create a key. It starts with `clothsy_live_`.
3. Keep it for step 2.5. Don't paste it into any file except `.env.local` and Vercel's environment settings.

Budget: a new account gets **20 free credits**. A finished try-on costs 1 credit, and failed ones are refunded. A render that DropFit's own quality check rejects still costs its credit. If the organisers offer hackathon credits, ask for them.

## 2. Vercel project and Blob storage

1. Create a Vercel account. The free Hobby plan is enough, because its 300 s function limit is what the drop route asks for.
2. Push this folder to a GitHub repo (I made no commits and pushed nothing). If you will commit real people's photos (step 3), read that step first.
3. In Vercel: **Add New → Project**, then import the repo. Next.js is detected automatically.
4. In the project: **Storage → Create → Blob**, choose **Public** access (it can't be changed later), and connect it to the project for all environments. This sets `BLOB_STORE_ID` for you.
5. In **Settings → Environment Variables**, add these for Production, Preview *and* Development:

   | Name | Value |
   |---|---|
   | `CLOTHSY_API_KEY` | your key from step 1 |
   | `CLOTHSY_SIMULATE` | `0` |
   | `DEMO_PASSCODE` | a passcode you choose (not `change-me`) |
   | `GUEST_DAILY_CAP` | `5` |

6. Redeploy (**Deployments → ⋯ → Redeploy**) so the new variables apply.
7. Point your laptop at the same storage and keys:
   ```sh
   npx vercel login
   npx vercel link
   npx vercel env pull .env.local
   ```
   If you'd rather not use the CLI, copy `.env.example` to `.env.local` and fill it in by hand. For `BLOB_READ_WRITE_TOKEN`, tick **Add a read-write token env var** when you connect the store and copy the token from the project's environment variables. `.env.local` is gitignored.

## 3. Real images (replace the placeholders)

Every image path lives in `data/catalog.json` and `data/shoppers.json`. The simplest swap is to overwrite the files and keep their names.

1. **Garments**: `public/garments/kr-101.jpg` … `kr-109.jpg` are the new drop, and `kr-001` … `kr-005` are year-round pieces. Use logo-free product photos (flat lay or ghost mannequin) on a plain, light background, as JPEG or PNG under 4 MB. The quality check takes the top-left pixel as the background colour. Make each garment's `colours` in `catalog.json` match the photo, because both the planner and the quality check use them.
2. **Shoppers**: `public/shoppers/maya.jpg`, `jordan.jpg`, `priya.jpg`, `sam.jpg` and `leo.jpg`. Use full-length, front-facing photos in good light, as JPEG or PNG under 4 MB. Use only adults who agreed to two things: Clothsy processing the photo, and the photo being public. Files in `public/` ship with the deploy and with the repo. Yourself plus friends who say yes is the easy route. You can edit names, sizes, styles, liked colours and avoided colours in `shoppers.json`. Keep `id` to `a-z`, `0-9` and `-`.
3. Delete the `.data/` folder to clear the simulated test drops.

Get the photos final before step 4. The render cache is keyed by image bytes, so swapping a photo later means paying for its looks again.

## 4. Render the demo drop (spends credits)

1. Run `npm run dev` and open http://localhost:3000/console. The tag at the top right should read **Live Clothsy API**. If it says *Simulated mode*, your key or `CLOTHSY_SIMULATE` isn't set.
2. Set **Credit budget to 10** and **Looks per shopper to 2**, enter your passcode, and click **Launch drop**. This uses at most 10 credits, leaving room for 5 guest try-ons and a retake.
3. Open each shopper's lookbook and check the renders. If one is rejected or looks off, replace that photo and launch again. Only the changed looks cost credits.
4. Open the deployed site's `/console`. It shows the same drop, because both read the same Blob store.

## 5. Check the guest try-on on the deploy

On `https://<your-app>.vercel.app/store/p/KR-105`, enter the passcode, upload a photo of yourself, tick consent and click **Try it on**. It costs 1 credit. This only works on the deploy, because Clothsy has to fetch the garment image from a public HTTPS URL.

## 6. Submit on Devpost (deadline Thu Dec 31, 17:00 ET)

1. Register for HackTheFashion Global'26 on Devpost, and confirm the rules and eligibility yourself.
2. Record a 2 to 3 minute video that follows the *Demo path* in README.md: plan → launch → lookbook → guest try-on. Show the "AI-generated try-on" tags.
3. Submit the repo URL, the deployed URL and a few screenshots, and describe how the project uses Clothsy (copy from README's *How it uses Clothsy*).
4. Passcode for judges: viewing the console and lookbooks needs no passcode. Anyone who has it can launch drops and guest try-ons, so share it only where judges alone can see it. `GUEST_DAILY_CAP` limits guest spending per day, and re-launching an already-rendered plan is free.
