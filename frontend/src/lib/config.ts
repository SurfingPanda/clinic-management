const apiUrl: string | undefined = import.meta.env.VITE_API_URL

if (!apiUrl) {
  throw new Error(
    "VITE_API_URL is not set. Copy .env.example to .env, set VITE_API_URL, then restart the dev server."
  )
}

export const API_URL: string = apiUrl.replace(/\/+$/, "")
