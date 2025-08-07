import arcjet, { detectBot, shield, tokenBucket } from "@arcjet/next";
import { isSpoofedBot } from "@arcjet/inspect";
import { NextResponse } from "next/server";
import type { ArcjetDecision } from "@arcjet/next";

const aj = arcjet({
  key: process.env.ARCJET_KEY!,
  rules: [
    shield({ mode: "LIVE" }),
    detectBot({
      mode: "LIVE",
      allow: [
        "CATEGORY:SEARCH_ENGINE",
        "CATEGORY:MONITOR",
        "CATEGORY:PREVIEW",
        "CATEGORY:SOCIAL",
        "CATEGORY:AI",
      ],
    }),
    tokenBucket({
      mode: "LIVE",
      characteristics: ["ip.src"],
      refillRate: 2,
      interval: 10,
      capacity: 5,
    }),
  ],
});

export async function GET(req: Request) {
  const decision = await aj.protect(req, { requested: 1 });
  
  // Enhanced logging for security monitoring
  console.log("[ARCJET SECURITY] Decision:", {
    ip: decision.ip,
    userAgent: req.headers.get('user-agent'),
    conclusion: decision.conclusion,
    reason: decision.reason,
    results: decision.results
  });

  if (decision.isDenied()) {
    // Log denied requests for security monitoring
    console.warn("[ARCJET SECURITY] Request denied:", {
      ip: decision.ip,
      reason: decision.reason,
      userAgent: req.headers.get('user-agent')
    });

    if (decision.reason.isRateLimit()) {
      return NextResponse.json(
        { error: "Too Many Requests", reason: "Rate limit exceeded" },
        { status: 429, headers: { 'Retry-After': '10' } }
      );
    } else if (decision.reason.isBot()) {
      return NextResponse.json(
        { error: "Bot access denied", reason: "Bot verification failed" },
        { status: 403 }
      );
    } else {
      return NextResponse.json(
        { error: "Access forbidden", reason: "Security check failed" },
        { status: 403 }
      );
    }
  }

  // Enhanced hosting/VPN detection
  if (decision.ip.isHosting() || decision.ip.isVpn()) {
    console.warn("[ARCJET SECURITY] Suspicious IP detected:", {
      ip: decision.ip,
      hosting: decision.ip.isHosting(),
      vpn: decision.ip.isVpn()
    });
    
    return NextResponse.json(
      { error: "Suspicious network detected", reason: "Hosting/VPN detected" },
      { status: 403 }
    );
  }

  // Enhanced spoofed bot detection
  const spoofedBots = decision.results.filter(isSpoofedBot);
  if (spoofedBots.length > 0) {
    console.warn("[ARCJET SECURITY] Spoofed bot detected:", {
      ip: decision.ip,
      spoofedBots: spoofedBots
    });
    
    return NextResponse.json(
      { error: "Spoofed bot detected", reason: "Bot verification failed" },
      { status: 403 }
    );
  }

  // Log successful requests for monitoring
  console.log("[ARCJET SECURITY] Request allowed:", {
    ip: decision.ip,
    userAgent: req.headers.get('user-agent')
  });

  return NextResponse.json({ 
    message: "Security check passed",
    timestamp: new Date().toISOString(),
    ip: decision.ip
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { requested = 1 } = body as { requested?: number };
    
    const decision = await aj.protect(req, { requested });
    
    // Enhanced logging for POST requests
    console.log("[ARCJET SECURITY] POST Decision:", {
      ip: decision.ip,
      userAgent: req.headers.get('user-agent'),
      requested,
      conclusion: decision.conclusion,
      reason: decision.reason
    });

    if (decision.isDenied()) {
      console.warn("[ARCJET SECURITY] POST denied:", {
        ip: decision.ip,
        reason: decision.reason
      });

      return NextResponse.json(
        { 
          error: "Security check failed", 
          reason: decision.reason.isRateLimit() ? "Rate limit exceeded" : "Security check failed",
          denied: true 
        },
        { status: decision.reason.isRateLimit() ? 429 : 403 }
      );
    }

    return NextResponse.json({
      message: "POST security check passed",
      timestamp: new Date().toISOString(),
      ip: decision.ip,
      allowed: true
    });
    
  } catch (error) {
    console.error("[ARCJET SECURITY] POST error:", error);
    return NextResponse.json(
      { error: "Invalid request format" },
      { status: 400 }
    );
  }
}