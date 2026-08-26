import os
import smtplib
from email.message import EmailMessage

from dotenv import load_dotenv

load_dotenv()

SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USERNAME = os.getenv("SMTP_USERNAME", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_FROM_EMAIL = os.getenv("SMTP_FROM_EMAIL", SMTP_USERNAME)
SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "PIAC Intern Management System")
SMTP_USE_TLS = os.getenv("SMTP_USE_TLS", "true").lower() in {"1", "true", "yes"}
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")


def _require_smtp_config() -> None:
    missing = []
    for name, value in (
        ("SMTP_HOST", SMTP_HOST),
        ("SMTP_USERNAME", SMTP_USERNAME),
        ("SMTP_PASSWORD", SMTP_PASSWORD),
        ("SMTP_FROM_EMAIL", SMTP_FROM_EMAIL),
    ):
        if not value:
            missing.append(name)

    if missing:
        raise RuntimeError(
            "Missing SMTP configuration: " + ", ".join(missing)
        )


def send_password_reset_email(recipient: str, token: str) -> None:
    _require_smtp_config()

    reset_url = f"{FRONTEND_URL}/reset-password?token={token}"

    message = EmailMessage()
    message["Subject"] = "Reset your PIAC Intern Management System password"
    message["From"] = f"{SMTP_FROM_NAME} <{SMTP_FROM_EMAIL}>"
    message["To"] = recipient

    message.set_content(
        "A password reset was requested for your PIAC Intern Management System account.\n\n"
        f"Open this link to choose a new password:\n{reset_url}\n\n"
        "If you did not request this reset, you can ignore this email."
    )

    message.add_alternative(
        f"""
        <html>
          <body style="font-family:Arial,sans-serif;color:#173326;line-height:1.6">
            <div style="max-width:560px;margin:0 auto;padding:28px">
              <p style="font-size:12px;letter-spacing:.12em;color:#9b7a2d;font-weight:700">
                PIAC INTERN MANAGEMENT SYSTEM
              </p>
              <h2 style="margin:8px 0 12px">Reset your password</h2>
              <p>A password reset was requested for your administrator account.</p>
              <p style="margin:28px 0">
                <a href="{reset_url}" style="background:#0d5634;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:700">
                  Reset password
                </a>
              </p>
              <p style="font-size:13px;color:#607068">
                This link expires shortly. If you did not request a reset, ignore this email.
              </p>
            </div>
          </body>
        </html>
        """,
        subtype="html",
    )

    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=20) as smtp:
        if SMTP_USE_TLS:
            smtp.starttls()
        smtp.login(SMTP_USERNAME, SMTP_PASSWORD)
        smtp.send_message(message)
