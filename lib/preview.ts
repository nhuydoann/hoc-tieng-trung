// Bản thử (preview) dùng database thử riêng và chỉ cho ĐỌC, trừ việc ghi kết quả ôn Flashcard
export const isPreview = process.env.NEXT_PUBLIC_DEPLOY_ENV === "preview";

export async function readOnlyFetch(input: RequestInfo | URL, init?: RequestInit) {
  const request = new Request(input, init);
  const { pathname } = new URL(request.url);
  const reading = request.method === "GET" || request.method === "HEAD";
  const signingInOrOut = pathname.endsWith("/auth/v1/token") || pathname.endsWith("/auth/v1/logout");
  const reviewingCard = request.method === "POST" && pathname === "/rest/v1/rpc/review_word";
  if (reading || signingInOrOut || reviewingCard) return fetch(input, init);
  return new Response(JSON.stringify({ message: "Bản thử chỉ đọc, thao tác này không được lưu." }), {
    status: 403,
    headers: { "Content-Type": "application/json" },
  });
}
