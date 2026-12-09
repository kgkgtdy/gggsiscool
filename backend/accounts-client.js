let accountCsrf = null;
async function accountRequest(action, fields = {}) {
  if (action !== "session" && !accountCsrf) await accountRequest("session");
  const headers = { "Content-Type": "application/json" };
  if (accountCsrf) headers["X-CSRF-Token"] = accountCsrf;
  const response = await fetch("/backend/accounts.php", {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers, body: JSON.stringify({ ...fields, action })
  });
  let result;
  try {
    result = await response.json();
  } catch (error) {
    throw new Error("No JSON response.");
  }
  if (!response.ok) {
    if (response.status === 403) accountCsrf = null;
    throw new Error(result.error || "Account request failed.");
  }
  if (result.csrf) accountCsrf = result.csrf;
  return result;
}
