const sendEmail = async ({ to, subject, html }) => {
  const apiKey = process.env.BREVO_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    console.warn("Email is not configured, skipping email");
    return false;
  }

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        accept: "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify({
        sender: { name: "EventHub", email: from },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
    });

    if (!res.ok) {
      console.error("Brevo error:", res.status, await res.text());
      return false;
    }
    console.log("Email accepted by Brevo:", subject);
    return true;
  } catch (error) {
    console.error("Email failed:", error.message);
    return false;
  }
};

export default sendEmail;
