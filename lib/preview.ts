// Bản thử (preview) đang dùng chung database thật, nên chỉ cho ĐỌC
export const isPreview = process.env.NEXT_PUBLIC_DEPLOY_ENV === "preview";

export async function readOnlyFetch(input: RequestInfo | URL, init?: RequestInit) {
  const request = new Request(input, init);
  const { pathname } = new URL(request.url);
  const reading = request.method === "GET" || request.method === "HEAD";
  const signingInOrOut = pathname.endsWith("/auth/v1/token") || pathname.endsWith("/auth/v1/logout");
  if (reading || signingInOrOut) return fetch(input, init);
  return new Response(JSON.stringify({ message: "Bản thử chỉ đọc, thao tác này không được lưu." }), {
    status: 403,
    headers: { "Content-Type": "application/json" },
  });
}
