import crypto from "crypto";

export function generateRotatingCode(
  secretKey: string,
  stepSeconds = 15,
  windowOffset = 0
): { code: string; remainingSeconds: number } {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const timeWindow = Math.floor(nowSeconds / stepSeconds) + windowOffset;
  const remainingSeconds = stepSeconds - (nowSeconds % stepSeconds);

  const hmac = crypto
    .createHmac("sha256", secretKey)
    .update(timeWindow.toString())
    .digest("hex");

  const numeric = (parseInt(hmac.slice(0, 8), 16) % 900000) + 100000;

  return {
    code: numeric.toString(),
    remainingSeconds,
  };
}

export function verifyRotatingCode(
  secretKey: string,
  submittedCode: string,
  stepSeconds = 15
): boolean {
  const cleanCode = submittedCode.trim();
  const current = generateRotatingCode(secretKey, stepSeconds, 0).code;
  const previous = generateRotatingCode(secretKey, stepSeconds, -1).code;

  return cleanCode === current || cleanCode === previous;
}
