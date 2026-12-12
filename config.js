// =====================================================
//  CAMPUS CRACK – YOUR SETTINGS
//  Change the values below. You don't need to touch any other file.
// =====================================================

const CONFIG = {
  // Your UPI ID. Payments go here (e.g. "yourname@okhdfcbank")
  UPI_ID: "ajaykadam8866@okhdfcbank",

  // The name shown in the student's UPI app
  PAYEE_NAME: "Campus Crack",

  // Your WhatsApp number with country code, digits only (e.g. "919876543210")
  WHATSAPP: "918866772475",

  // OPTIONAL: Razorpay payment links for card, netbanking and wallet payments.
  // Create them free at https://dashboard.razorpay.com → Payment Links / Payment Pages.
  // Leave as "" to show UPI only.
  RAZORPAY_LINKS: {
    web: "",
    audio: "",
    video: "",
    cv: ""
  }
};

// Your paid services. Edit names, prices and points freely.
const SERVICES = [
  {
    id: "web",
    icon: "💻",
    name: "Web Interview",
    price: 999,
    tag: "Most complete",
    points: ["Live mock interview online", "Technical + HR rounds", "Detailed written feedback"]
  },
  {
    id: "video",
    icon: "🎥",
    name: "Video Interview",
    price: 499,
    tag: "Popular",
    points: ["Face-to-face mock interview on video call", "Body language & confidence tips", "Verbal feedback at the end"]
  },
  {
    id: "audio",
    icon: "🎧",
    name: "Audio Interview",
    price: 199,
    tag: "",
    points: ["Mock interview on a phone call", "Practise answering under pressure", "Quick feedback on answers"]
  },
  {
    id: "cv",
    icon: "📄",
    name: "CV Diagnosis",
    price: 99,
    tag: "Best value",
    points: ["Expert review of your CV", "Mistakes & missing points marked", "Tips to make it shortlist-ready"]
  }
];
