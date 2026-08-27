import client from "../api/client";

export async function getDownloadErrorMessage(error, fallback) {
  const data = error.response?.data;

  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (typeof parsed?.detail === "string") return parsed.detail;
    } catch {
      // Fall through to the normal error message.
    }
  } else if (typeof data?.detail === "string") {
    return data.detail;
  }

  return error.message || fallback;
}

export function downloadBlob(response, defaultName) {
  const contentType =
    response.headers["content-type"] || "application/octet-stream";
  const url = window.URL.createObjectURL(
    new Blob([response.data], { type: contentType })
  );
  const disposition = response.headers["content-disposition"];
  let filename = defaultName;

  if (disposition) {
    const match = disposition.match(/filename="?([^";]+)"?/i);
    if (match) filename = match[1];
  }

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

export function downloadCardPdf(id, uniqueId) {
  return client
    .get(`/interns/${id}/id_card`, { responseType: "blob" })
    .then((response) =>
      downloadBlob(response, `${uniqueId}_id_card.pdf`)
    );
}

export function downloadDocument(
  id,
  uniqueId,
  documentType,
  { signatoryId, includeSignature = false }
) {
  const payload = {
    signatory_id: signatoryId,
    include_signature: includeSignature,
  };

  if (documentType === "offer-letter") {
    return client
      .post(`/offer-letter/${id}`, payload, { responseType: "blob" })
      .then((response) =>
        downloadBlob(response, `${uniqueId}_offer_letter.docx`)
      );
  }

  if (documentType === "internship-certificate") {
    return client
      .post(`/internship-certificate/${id}`, payload, {
        responseType: "blob",
      })
      .then((response) =>
        downloadBlob(response, `${uniqueId}_internship_certificate.docx`)
      );
  }

  return Promise.reject(new Error("Unsupported document type."));
}

export function downloadBulkDocuments(
  documentType,
  internIds,
  signatories,
  includeSignature = false
) {
  const payload = {
    intern_ids: internIds,
    signatories: signatories.map((item) => ({
      department_id: item.departmentId,
      signatory_id: item.signatoryId,
    })),
    include_signature: includeSignature,
  };

  const endpoints = {
    "offer-letter": {
      url: "/offer-letter/bulk",
      filename: "PIAC_offer_letters.zip",
    },
    "internship-certificate": {
      url: "/internship-certificate/bulk",
      filename: "PIAC_internship_certificates.zip",
    },
  };

  const config = endpoints[documentType];
  if (!config) {
    return Promise.reject(new Error("Unsupported bulk document type."));
  }

  return client
    .post(config.url, payload, { responseType: "blob" })
    .then((response) => downloadBlob(response, config.filename));
}

export function downloadBulkIdCards(internIds) {
  return client
    .post(
      "/id-cards/bulk",
      { intern_ids: internIds },
      { responseType: "blob" }
    )
    .then((response) => downloadBlob(response, "PIAC_id_cards.zip"));
}

export function downloadSecurityLetter(
  departmentId,
  departmentName = "department",
  internIds,
  { signatoryId, includeSignature = false }
) {
  const safeName = String(departmentName)
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase();

  return client
    .post(
      `/security/department/${departmentId}`,
      {
        intern_ids: internIds,
        signatory_id: signatoryId,
        include_signature: includeSignature,
      },
      { responseType: "blob" }
    )
    .then((response) =>
      downloadBlob(response, `${safeName}-security-letter.zip`)
    );
}
