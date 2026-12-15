// Add HSTS to secure responses from every Worker route, including API and server-rendered pages.
// Deliberately omit includeSubDomains until every subdomain is confirmed HTTPS-only.
export const withTransportSecurity = (response, request) => {
  if (new URL(request.url).protocol !== "https:") return response;
  const headers = new Headers(response.headers);
  headers.set("Strict-Transport-Security", "max-age=31536000");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
