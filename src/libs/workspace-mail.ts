const escapeHtml = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export function workspaceMail(subject: string, text: string) {
  return {
    subject,
    text,
    html: `<div style="background:#090d12;color:#f4f7fa;font:16px/1.6 Arial,sans-serif;padding:28px"><div style="max-width:520px;margin:auto"><strong style="font-size:26px;letter-spacing:-1px">Horizon</strong><div style="color:#a7dfe6;font-size:12px;letter-spacing:2px">INTERNAL WORKSPACE</div><h2 style="line-height:1.2">${escapeHtml(subject)}</h2><p>${escapeHtml(text).replaceAll("\n", "<br>")}</p><hr style="border:0;border-top:1px solid #384653"><p style="font-size:13px;color:#bac8d1">Never share passwords or verification codes. Horizon workspace records do not represent bank deposits or external payments.</p></div></div>`,
  };
}
