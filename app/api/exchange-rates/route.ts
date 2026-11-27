
import { NextResponse } from "next/server";
import https from "node:https";

export const runtime = "nodejs";

function fetchExchangeRates(): Promise<any> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      "https://open.er-api.com/v6/latest/INR",
      (res) => {
        let body = "";

        res.setEncoding("utf8");

        res.on("data", (chunk) => {
          body += chunk;
        });

        res.on("end", () => {
          const statusCode = res.statusCode ?? 500;

          if (statusCode < 200 || statusCode >= 300) {
            reject(new Error(`Exchange API HTTP status: ${statusCode}`));
            return;
          }

          try {
            resolve(JSON.parse(body));
          } catch {
            reject(new Error("Invalid JSON from exchange API"));
          }
        });
      }
    );

    req.setTimeout(20000, () => {
      req.destroy(new Error("Exchange API request timed out"));
    });

    req.on("error", reject);
  });
}

export async function GET() {
  try {
    const data = await fetchExchangeRates();

    if (data.result !== "success" || !data.rates) {
      console.error("Invalid exchange API response:", data);

      return NextResponse.json(
        { error: "Invalid exchange rate response" },
        { status: 502 }
      );
    }

    return NextResponse.json(data);

  } catch (error) {
    console.error("Exchange API connection error:", error);

    return NextResponse.json(
      { error: "Could not connect to exchange rate provider" },
      { status: 502 }
    );
  }
}
