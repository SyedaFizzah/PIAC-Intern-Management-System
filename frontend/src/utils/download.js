import client from "../api/client";

export function downloadBlob(response, defaultName) {
  const contentType = response.headers["content-type"] || "application/octet-stream";
  const url = window.URL.createObjectURL(new Blob([response.data], { type: contentType }));
  const disposition = response.headers["content-disposition"];
  let filename = defaultName;

  if (disposition) {
    const match = disposition.match(/filename="(.+)"/);
    if (match) filename = match[1];
  }

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
}

export function downloadCardPdf(id, uniqueId) {
  return client
    .get(`/interns/${id}/id_card`, { responseType: "blob" })
    .then((res) => downloadBlob(res, `${uniqueId}.pdf`));
}

export function downloadDocument(id, documentType) {
  if (documentType === "offer-letter") {
    return client
      .post(`/offer-letter/${id}`, null, { responseType: "blob" })
      .then((res) => downloadBlob(res, `${id}_offer-letter.docx`));
  }

  if (documentType === "internship-certificate") {
    return client
      .post(`/internship-certificate/${id}`, null, { responseType: "blob" })
      .then((res) => downloadBlob(res, `${id}_internship-certificate.docx`));
  }

  return Promise.reject(new Error("Unsupported document type."));
}

export function downloadSecurityLetter(departmentId, departmentName = "department") {
  const safeName = String(departmentName).trim().replace(/\s+/g, "-").toLowerCase();
  return client
    .post(`/security-letter/${departmentId}`, null, { responseType: "blob" })
    .then((res) => downloadBlob(res, `${safeName}-security-letter.docx`));
}
