import { NextRequest, NextResponse } from "next/server";
import puppeteer from "puppeteer";

export async function GET(req: NextRequest) {
  let url = req.nextUrl.searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  if (!/^https?:\/\//i.test(url)) {
    url = "https://" + url;
  }

  try {
    const browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();

    // کیفیت بالا
    await page.setViewport({ width: 1920, height: 1080 });
    await page.goto(url, { waitUntil: "networkidle2" });
    const highPng = await page.screenshot({ fullPage: true, type: "png" });

    // کیفیت پایین
    await page.setViewport({ width: 854, height: 480 });
    await page.goto(url, { waitUntil: "networkidle2" });
    const lowPng = await page.screenshot({ fullPage: true, type: "png" });

    await browser.close();

    return NextResponse.json({
      high: Buffer.from(highPng).toString("base64"),
      low: Buffer.from(lowPng).toString("base64"),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to capture screenshot" },
      { status: 500 }
    );
  }
}
