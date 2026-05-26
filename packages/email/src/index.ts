import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY || "re_dummy_key");

const FROM_EMAIL = process.env.EMAIL_FROM || "FormCraft <noreply@formcraft.app>";

export interface NewResponseEmailData {
  creatorEmail: string;
  creatorName: string;
  formTitle: string;
  responseCount: number;
  dashboardUrl: string;
}

export interface ConfirmationEmailData {
  respondentEmail: string;
  formTitle: string;
  answers: { label: string; value: string }[];
}

export interface FormPublishedEmailData {
  creatorEmail: string;
  creatorName: string;
  formTitle: string;
  formUrl: string;
}

/**
 * Notify the creator when a new response is submitted.
 * Fire-and-forget — never blocks the submission response.
 */
export async function sendNewResponseEmail(data: NewResponseEmailData): Promise<void> {
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.creatorEmail,
      subject: `📋 New response on "${data.formTitle}"`,
      html: `
        <div style="font-family: 'Inter', -apple-system, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px;">
          <div style="text-align: center; margin-bottom: 32px;">
            <div style="width: 56px; height: 56px; background: linear-gradient(135deg, #6366f1, #8b5cf6); border-radius: 16px; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center;">
              <span style="font-size: 24px;">📋</span>
            </div>
            <h1 style="font-size: 24px; font-weight: 800; color: #0f172a; margin: 0;">New Response!</h1>
          </div>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Hi ${data.creatorName || "Creator"},
          </p>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Someone just submitted a response to <strong>"${data.formTitle}"</strong>.
            You now have <strong>${data.responseCount}</strong> total responses.
          </p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${data.dashboardUrl}" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 15px;">
              View Responses →
            </a>
          </div>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;" />
          <p style="color: #94a3b8; font-size: 13px; text-align: center;">
            FormCraft — Build forms people actually fill out.
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error("[email] Failed to send new response email:", err);
  }
}

/**
 * Send a confirmation email to the respondent (if they provided an email).
 */
export async function sendConfirmationEmail(data: ConfirmationEmailData): Promise<void> {
  try {
    const answersHtml = data.answers
      .map(
        (a) =>
          `<tr><td style="padding: 10px 12px; color: #64748b; font-size: 14px; border-bottom: 1px solid #f1f5f9;">${a.label}</td><td style="padding: 10px 12px; color: #0f172a; font-size: 14px; border-bottom: 1px solid #f1f5f9; font-weight: 500;">${a.value}</td></tr>`
      )
      .join("");

    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.respondentEmail,
      subject: `✅ Thanks for filling "${data.formTitle}"`,
      html: `
        <div style="font-family: 'Inter', -apple-system, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px;">
          <div style="text-align: center; margin-bottom: 32px;">
            <div style="width: 56px; height: 56px; background: linear-gradient(135deg, #10b981, #059669); border-radius: 16px; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center;">
              <span style="font-size: 24px;">✅</span>
            </div>
            <h1 style="font-size: 24px; font-weight: 800; color: #0f172a; margin: 0;">Response Recorded</h1>
          </div>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Thank you for filling out <strong>"${data.formTitle}"</strong>. Here's a summary of your answers:
          </p>
          <table style="width: 100%; border-collapse: collapse; margin: 24px 0; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
            <thead>
              <tr style="background: #f8fafc;">
                <th style="padding: 10px 12px; text-align: left; color: #64748b; font-size: 13px; font-weight: 600;">Question</th>
                <th style="padding: 10px 12px; text-align: left; color: #64748b; font-size: 13px; font-weight: 600;">Answer</th>
              </tr>
            </thead>
            <tbody>${answersHtml}</tbody>
          </table>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;" />
          <p style="color: #94a3b8; font-size: 13px; text-align: center;">
            Powered by FormCraft
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error("[email] Failed to send confirmation email:", err);
  }
}

/**
 * Notify creator when their form is published.
 */
export async function sendFormPublishedEmail(data: FormPublishedEmailData): Promise<void> {
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: data.creatorEmail,
      subject: `🚀 "${data.formTitle}" is now live!`,
      html: `
        <div style="font-family: 'Inter', -apple-system, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px;">
          <div style="text-align: center; margin-bottom: 32px;">
            <div style="width: 56px; height: 56px; background: linear-gradient(135deg, #f59e0b, #f97316); border-radius: 16px; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center;">
              <span style="font-size: 24px;">🚀</span>
            </div>
            <h1 style="font-size: 24px; font-weight: 800; color: #0f172a; margin: 0;">Form Published!</h1>
          </div>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Hi ${data.creatorName || "Creator"},
          </p>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Your form <strong>"${data.formTitle}"</strong> is now live and ready to collect responses.
          </p>
          <div style="background: #f8fafc; border-radius: 12px; padding: 16px; margin: 24px 0; text-align: center;">
            <p style="color: #64748b; font-size: 13px; margin: 0 0 8px;">Share this link:</p>
            <a href="${data.formUrl}" style="color: #6366f1; font-weight: 700; font-size: 15px; word-break: break-all;">
              ${data.formUrl}
            </a>
          </div>
          <div style="text-align: center; margin: 24px 0;">
            <p style="color: #64748b; font-size: 14px; margin: 0;">
              💡 <strong>Tip:</strong> Share via social media, embed in your website, or generate a QR code from your dashboard.
            </p>
          </div>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 32px 0;" />
          <p style="color: #94a3b8; font-size: 13px; text-align: center;">
            FormCraft — Build forms people actually fill out.
          </p>
        </div>
      `,
    });
  } catch (err) {
    console.error("[email] Failed to send form published email:", err);
  }
}
