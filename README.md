# Campus Crack 🎓

A free web app that helps students prepare for campus placements.

## Features

- **Aptitude practice**: quant, reasoning and verbal quizzes with instant answers, explanations and a saved best score
- **Interview prep**: common HR and technical questions with tips on how to answer
- **Placement rounds**: what to expect in each round, from PPT to the HR interview
- **Resume builder**: fill in your details, see a live preview and download it as a PDF

- **Book an expert (paid)**: Web Interview ₹999, Video Interview ₹499, Audio Interview ₹199, CV Diagnosis ₹99

## ⚙️ Set up payments (do this first!)

Open `config.js` and change:

| Setting | What to put |
|---|---|
| `UPI_ID` | Your UPI ID, e.g. `yourname@okhdfcbank` |
| `PAYEE_NAME` | The name students see when paying |
| `WHATSAPP` | Your WhatsApp number with 91 in front, e.g. `919876543210` |
| `RAZORPAY_LINKS` | Optional. Paste Razorpay payment links to accept cards and netbanking |

You can also change service names, prices and points in the `SERVICES` list in the same file.

**How a booking works**

1. The student picks a service and enters their name, WhatsApp number, email and preferred date and time.
2. They pay by UPI. On a phone the button opens GPay, PhonePe or Paytm with the amount filled in. On a laptop they scan the QR code.
3. They enter the UPI transaction ID and tap Confirm. WhatsApp opens with all the booking details ready to send to you.
4. You check the payment in your bank or UPI app, then confirm the slot on WhatsApp.

> The site can't check payments automatically, so always match the transaction ID with your bank or UPI app before you confirm. For automatic payment confirmation, use Razorpay payment links.

## Tech

Plain HTML, CSS and JavaScript. There's nothing to install and no build step.

## Run it locally

Download or clone the repo, then open `index.html` in any browser.

```bash
git clone https://github.com/your-username/campus-crack.git
cd campus-crack
```

## Publish free with GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repo, go to **Settings → Pages**.
3. Under **Source**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then click **Save**.
4. After a minute or two your app is live at `https://your-username.github.io/campus-crack/`.

## Add more questions

Open `data.js` and add items to the lists:

- `QUESTIONS` holds the aptitude quiz. `answer` is the position of the correct option, starting at 0.
- `INTERVIEW` holds the interview questions. Set `type` to `"HR"` or `"Technical"`.
- `GUIDES` holds the placement round guides.

## Project structure

```
campus-crack/
├── index.html   # Page layout
├── style.css    # Design
├── app.js       # App logic
├── config.js    # Your UPI, WhatsApp, prices
├── data.js      # Questions and guides
└── README.md
```

## License

MIT
