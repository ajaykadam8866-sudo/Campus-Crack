# CampusCrack AI: production version

A real website for students. There's no Claude login: they sign up with their email, and everything is automatic.

- **Registration** with name, mobile, email, location, stream, role, JD and CV (PDF or photo).
- **CV reading by AI**, then the student **confirms the details**, so questions are accurate.
- **Free CV diagnosis** and a **₹99 CV rewrite** for one specific job: the student enters the company, the role and the full job description, and the CV is rewritten with that JD's keywords (ATS-friendly), with PDF download. Each new job is a new ₹99 rewrite.
- **AI voice interview (₹299)** and **AI video interview (₹499)**. Basic, Detailed and HR rounds unlock one by one. Voice answers are recorded with the mic in CampusCrack; video answers are recorded with the **phone camera** and uploaded, after strict checks. AI **listens to and watches** the answers (including body language) and gives results automatically. The full report is shown, downloadable as a PDF and **emailed**.
- **Expert interview with you (₹999)**: the student pays and books your calendar. Your console has the questions, 1–5 taps, an AI-written draft, and **Send**, which goes to the portal and by email.
- **Razorpay payments**: UPI, cards and net banking unlock services instantly.
- **Your own evaluation rules**: every recorded answer is also checked by CampusCrack itself for answer length, speaking pace, filler words, "I" vs "we", numbers and results, must-mention words and, for video, eye contact. You set the limits and weights in **Admin → Settings → Evaluation rules**, and the share of the score they count for (40% by default). Students see a **Delivery checks** card after each round with exactly what to fix.
- **Admin**: students, payments, expert interviews, prices and rules.

## What's inside

| Folder | What it is | Where it goes |
|---|---|---|
| `index.html`, `app.js`, `style.css`, `config.js`, `manifest.json` (top of the repo) | The website students use | GitHub Pages (free) |
| `supabase/migrations/001_init.sql` and `002_slots.sql` | Database, security, file storage and interview slots | Supabase SQL Editor |
| `supabase/functions/api/index.ts` | The server: AI, payments and email | Supabase Edge Function named `api` |

## Accounts you need

1. **Supabase** (supabase.com): login, database and file storage. The free plan is enough to start.
2. **Google AI Studio** (aistudio.google.com): the Gemini API key. Billing must be turned on.
3. **Razorpay** (razorpay.com): payments. Test keys work straight away; live keys need KYC.
4. **Resend** (resend.com), optional: sends the feedback emails. The free plan allows 3,000 emails a month.
5. **GitHub**: you already have the `Campus-Crack` repository.

## Setup, step by step (about 1 hour)

### Step 1. Create the Supabase project
1. Go to supabase.com, then **New project**. Pick the region **Mumbai (ap-south-1)** and choose a strong database password.
2. Open **SQL Editor**, then **New query**. Paste the whole of `supabase/migrations/001_init.sql` and click **Run**. Then, in a new query, do the same with `supabase/migrations/002_slots.sql`.
3. In a new query, run this line with **your** email to make yourself admin:
   `insert into public.admins (email) values ('your-email@gmail.com');`

### Step 2. Get your keys
- **Gemini:** aistudio.google.com, then **Get API key**, then **Create API key**. Turn on billing for that Google Cloud project.
- **Razorpay:** Dashboard, then **Account & Settings**, then **API Keys**, then **Generate Key**. Start with **Test mode**.
- **Resend (optional):** resend.com, then **API Keys**, then **Create**. To send from your own domain, verify it in Resend. Otherwise emails come from Resend's test address, which only reaches your own email.

### Step 3. Connect the website to Supabase
1. In Supabase, open **Project Settings**, then **API**. Copy the **Project URL** and the **anon public** key.
2. Open `config.js` (top of the repo) and paste them into the two places shown. The anon key is safe to publish; never put any other key in the website.

### Step 4. Put the server online (Edge Function)
1. In Supabase, open **Edge Functions**, then **Deploy a new function**, then **Via Editor**.
2. Name it exactly `api`. Delete the sample code, paste the whole of `supabase/functions/api/index.ts`, and click **Deploy**.
3. Open **Edge Functions**, then **Secrets**, and add:

| Name | Value |
|---|---|
| `GEMINI_API_KEY` | your Gemini key |
| `GEMINI_MODEL` | `gemini-3.6-flash` (change only if Google retires it) |
| `RAZORPAY_KEY_ID` | Razorpay Key Id (`rzp_test_...` first) |
| `RAZORPAY_KEY_SECRET` | Razorpay Key Secret |
| `RESEND_API_KEY` | Resend key (optional) |
| `EMAIL_FROM` | e.g. `CampusCrack AI <feedback@yourdomain.com>` (optional) |
| `SITE_URL` | your website address from Step 5 |

### Step 5. Put the website online (GitHub Pages)
1. In your `Campus-Crack` repository, upload **everything in this folder** to the main branch (Add file → Upload files, drag the files and folders in, Commit). Replace the old files. In **Settings → Pages**, the source should be the **main** branch, **/ (root)** folder.
2. GitHub Pages is already on, so the site appears at `https://ajaykadam8866-sudo.github.io/Campus-Crack/` within a minute or two.
3. In Supabase, open **Authentication**, then **URL Configuration**. Set **Site URL** to that address and add it under **Redirect URLs** too.

### Step 6. Test everything (in Razorpay test mode)
1. Open the site and log in with your email. The login link arrives in your inbox.
2. Register, upload your CV, check the details and confirm. You get the free CV report.
3. As admin you can use every paid service free, so try a voice interview: record, submit, and see the results.
4. Pay as a test student using a second email, with Razorpay test card `4111 1111 1111 1111` (any future date and CVV).
5. Open **Admin**, then **Settings**, and check **Expert interview availability** (already set to your times). Book a test slot as the test student.
6. When everything works, complete Razorpay KYC, swap the two Razorpay secrets to **live** keys, and you're open.

## Running costs (approximate, check current prices)
- **Supabase** and **GitHub Pages:** free to start. Supabase Pro is $25 a month when you grow, with more storage and longer function time.
- **Gemini:** charged per use. See the cost table in our chat. Roughly a few rupees per voice interview and a few tens of rupees per video interview.
- **Razorpay:** about 2% per payment.
- **Resend:** free up to 3,000 emails a month.

## Expert interview booking (built in)
- Students pick a free slot inside CampusCrack, so no Calendly or Google appointment page is needed.
- **Your availability:** 1st, 2nd, 4th and 5th Saturday and every Sunday, 12 pm to 8 pm India time, 8 one-hour slots a day (30 to 40 minutes of interview plus a break). The 3rd Saturday is skipped automatically.
- **At least 7 days ahead:** slots closer than 7 days are never shown. Students see up to 6 weeks ahead.
- One student per slot. A booked slot disappears for everyone else.
- **When someone books:** the student gets a confirmation email. You get an email with the student's details and an **Add to my Google Calendar** link. Open it, add a Google Meet link to the event, save, then copy the Meet link.
- In **Admin → Expert interviews**, paste the Meet link next to that student and tap **Send Meet link**. It's emailed to them and shown in their portal.
- Change days, hours, slots per day or the 7-day rule any time in **Admin → Settings → Expert interview availability**.

## Good to know
- **Browsers:** Chrome or Safari, on phone or laptop. Students allow the microphone when asked. Video answers need a phone (the upload button opens the phone camera). They can install it like an app with "Add to Home Screen".
- **Video length:** each answer must be 20 seconds to 3 minutes and under 60 MB (you can change these in Admin → Settings).
- **Slow reviews:** if video reviews ever take too long on the free Supabase plan, upgrade to Pro (longer function time) or ask students to keep answers around 1 minute.
- **Privacy:** recordings and CVs are private. Each student can only see their own files, and only the server (you) can see all of them.
- **Placement officers:** not included yet. Admin → Students → **Copy for Excel** gives you a report to share with colleges.

## How your rules are measured
- **Answer length:** the recording time on the student's phone.
- **Words** (for pace, fillers, "I" vs "we", numbers and keywords): in Chrome on Android or laptop, the browser's own speech-to-text. On iPhone, the transcript from the AI review, because the iPhone's speech-to-text can clash with recording.
- **Eye contact (video):** an open-source face-tracking model (MediaPipe) that runs **on the student's phone**. No video is sent anywhere for this.
- **Strict video checks:** each video answer is recorded with the phone camera from inside CampusCrack and checked on the phone before it uploads. It is rejected, with the reason and a "record again" prompt, unless:
  - it was recorded in the last 15 minutes (old or gallery videos are refused)
  - it is 20 seconds to 3 minutes long and under 60 MB
  - the student's face is visible at least 80% of the time
  - nobody else appears in the frame
  - the student looks at the camera at least 50% of the time
  The server checks the same rules again on submit. Change any limit, or switch strict mode off, in **Admin → Settings → Video upload checks**.
- **Score:** each round = AI review × (100% − your share) + rule checks × your share. Change the share any time; it applies to new rounds.
- These checks measure delivery, not whether an answer is correct. That's why the AI review stays part of the score.

## If something goes wrong
- **"The AI key is not set up yet"**: add `GEMINI_API_KEY` in Edge Function Secrets.
- **"Payments are not set up yet"**: add both Razorpay secrets.
- **The login link opens the wrong page**: fix Site URL and Redirect URLs (Step 5.3).
- **"AI error: model not found"**: change `GEMINI_MODEL` to the current Flash model name shown on ai.google.dev/pricing.
- **Function errors**: Supabase, then **Edge Functions**, then `api`, then **Logs** shows the exact message.
