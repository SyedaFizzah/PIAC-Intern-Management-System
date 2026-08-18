from pathlib import Path

import qrcode
from app.services.documents.base import QR_CODE_DIR


def build_qr_text(intern) -> str:


    lines = [
        f"Name: {intern.name}",
        f"Father Name: {intern.father_name}",
        f"Gender: {intern.gender}",
        f"Discipline: {intern.discipline}",
        f"Intern ID: {intern.unique_id}",
        f"Department: {intern.department.name}", 
        f"Start Date: {intern.start_date.strftime('%d %B %Y')}",
        f"Valid Until: {intern.valid_until.strftime('%d %B %Y')}",
    ]

    return "\n".join(lines)


def generate_qr_code(intern) -> Path:

    if not intern.unique_id:
        raise ValueError("Intern must have a unique_id before generating a QR code.")

    QR_CODE_DIR.mkdir(parents=True, exist_ok=True)

    qr_text = build_qr_text(intern)

    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )

    qr.add_data(qr_text)
    qr.make(fit=True)

    img = qr.make_image(
        fill_color="black",
        back_color="white"
    ).convert("RGBA")

    datas = img.getdata()
    new_data = []

    for item in datas:
        if item[:3] == (255, 255, 255):
            new_data.append((255, 255, 255, 0))  # Make white transparent
        else:
            new_data.append(item)

    img.putdata(new_data)

    output_path = QR_CODE_DIR / f"{intern.unique_id}.png"

    img.save(output_path)

    return output_path


def generate_and_save_qr_code(db, intern) -> Path:

    qr_path = generate_qr_code(intern)

    intern.qr_code_path = str(qr_path)

    db.commit()
    db.refresh(intern)

    return qr_path