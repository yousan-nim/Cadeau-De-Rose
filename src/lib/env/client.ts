export function getPublicEnvironment() {
  return {
    adminApiUrl:
      process.env.NEXT_PUBLIC_ADMIN_API_URL?.trim() || "http://localhost:4001",
  };
}
