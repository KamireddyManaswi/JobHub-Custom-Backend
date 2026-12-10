import "dotenv/config";
import { OAuth2Client } from "google-auth-library";

const oauth2Client = new OAuth2Client(
  process.env.GMAIL_CLIENT_ID,
  process.env.GMAIL_CLIENT_SECRET
);

oauth2Client.setCredentials({
  refresh_token: process.env.GMAIL_REFRESH_TOKEN,
});

function encodeHeader(value) {
  return `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

function encodeBody(value) {
  return Buffer.from(value || "", "utf8")
    .toString("base64")
    .replace(/.{1,76}/g, "$&\r\n");
}

function base64Url(value) {
  return Buffer.from(value, "utf8").toString("base64url");
}

export async function sendEmail({ to, subject, text, html }) {
  const required = [
    "GMAIL_CLIENT_ID",
    "GMAIL_CLIENT_SECRET",
    "GMAIL_REFRESH_TOKEN",
    "GMAIL_USER",
  ];

  for (const variable of required) {
    if (!process.env[variable]) {
      throw new Error(`${variable} is not configured`);
    }
  }

  try {
    const { token } = await oauth2Client.getAccessToken();

    if (!token) {
      throw new Error("Could not obtain Gmail access token");
    }

    const boundary = `JobHub_${Date.now()}`;

    const safeTo = to.replace(/[\r\n]/g, "");
    const safeSubject = encodeHeader(subject || "");

    let message = [
      `From: JobHub <${process.env.GMAIL_USER}>`,
      `To: ${safeTo}`,
      `Subject: ${safeSubject}`,
      "MIME-Version: 1.0",
    ];

    if (text && html) {
      message.push(
        `Content-Type: multipart/alternative; boundary="${boundary}"`,
        "",
        `--${boundary}`,
        'Content-Type: text/plain; charset="UTF-8"',
        "Content-Transfer-Encoding: base64",
        "",
        encodeBody(text),
        `--${boundary}`,
        'Content-Type: text/html; charset="UTF-8"',
        "Content-Transfer-Encoding: base64",
        "",
        encodeBody(html),
        `--${boundary}--`
      );
    } else if (html) {
      message.push(
        'Content-Type: text/html; charset="UTF-8"',
        "Content-Transfer-Encoding: base64",
        "",
        encodeBody(html)
      );
    } else {
      message.push(
        'Content-Type: text/plain; charset="UTF-8"',
        "Content-Transfer-Encoding: base64",
        "",
        encodeBody(text || "")
      );
    }

    const raw = base64Url(message.join("\r\n"));

    const response = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error?.message || "Gmail API failed to send email"
      );
    }

    return result;
  } catch (error) {
    console.error("Gmail API email error:", error.message);
    throw error;
  }
}
