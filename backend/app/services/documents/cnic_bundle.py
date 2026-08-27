from __future__ import annotations

from pathlib import Path

import fitz

A4_WIDTH, A4_HEIGHT = fitz.paper_size("a4")
PAGE_MARGIN = 36
HEADER_BOTTOM = 72


def _resolve_cnic_pdf(intern) -> Path:
    raw_path = getattr(intern, "cnic_path", None)
    path = Path(raw_path) if raw_path else None

    if path is None or not path.is_file() or path.suffix.lower() != ".pdf":
        label = getattr(intern, "unique_id", None) or getattr(intern, "name", "intern")
        raise ValueError(f"A stored CNIC PDF is required for {label}.")

    return path


def _fit_rect(width: float, height: float, bounds: fitz.Rect) -> fitz.Rect:
    if width <= 0 or height <= 0:
        return bounds

    source_ratio = width / height
    bounds_ratio = bounds.width / bounds.height

    if source_ratio >= bounds_ratio:
        fitted_width = bounds.width
        fitted_height = fitted_width / source_ratio
    else:
        fitted_height = bounds.height
        fitted_width = fitted_height * source_ratio

    x0 = bounds.x0 + (bounds.width - fitted_width) / 2
    y0 = bounds.y0 + (bounds.height - fitted_height) / 2
    return fitz.Rect(x0, y0, x0 + fitted_width, y0 + fitted_height)


def build_cnic_bundle_pdf(interns: list, output_path: str | Path) -> Path:
    """Create one labelled PDF containing image-rendered CNIC pages.

    Each source CNIC PDF page is rasterised and placed on a clean A4 page.
    This produces the requested compiled PDF of CNIC-card images without
    modifying the original uploaded CNIC files.
    """
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    if not interns:
        raise ValueError("Select at least one intern for the CNIC bundle.")

    output = fitz.open()
    try:
        for intern in interns:
            source_path = _resolve_cnic_pdf(intern)
            label = getattr(intern, "unique_id", None) or str(getattr(intern, "id", ""))
            name = getattr(intern, "name", "Intern")

            try:
                source = fitz.open(str(source_path))
            except (fitz.FileDataError, RuntimeError) as exc:
                raise ValueError(f"CNIC PDF for {label} could not be opened.") from exc

            try:
                if source.page_count < 1:
                    raise ValueError(f"CNIC PDF for {label} has no pages.")

                for index, source_page in enumerate(source):
                    # 2x matrix gives a clear image while keeping ZIP size sensible.
                    pixmap = source_page.get_pixmap(
                        matrix=fitz.Matrix(2, 2),
                        alpha=False,
                    )
                    image_bytes = pixmap.tobytes("png")

                    page = output.new_page(width=A4_WIDTH, height=A4_HEIGHT)
                    page.insert_text(
                        (PAGE_MARGIN, 32),
                        f"{label} - {name}",
                        fontsize=11,
                        fontname="helv",
                    )
                    page.insert_text(
                        (PAGE_MARGIN, 50),
                        f"CNIC copy - page {index + 1} of {source.page_count}",
                        fontsize=9,
                        fontname="helv",
                    )

                    available = fitz.Rect(
                        PAGE_MARGIN,
                        HEADER_BOTTOM,
                        A4_WIDTH - PAGE_MARGIN,
                        A4_HEIGHT - PAGE_MARGIN,
                    )
                    image_rect = _fit_rect(
                        float(pixmap.width),
                        float(pixmap.height),
                        available,
                    )
                    page.insert_image(
                        image_rect,
                        stream=image_bytes,
                        keep_proportion=True,
                        overlay=True,
                    )
            except (fitz.FileDataError, RuntimeError) as exc:
                raise ValueError(f"CNIC PDF for {label} could not be read.") from exc
            finally:
                source.close()

        if output.page_count < 1:
            raise ValueError("No CNIC pages were available to compile.")

        output.save(str(output_path), garbage=4, deflate=True)
    finally:
        output.close()

    return output_path
