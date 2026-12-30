import { verifyDeployment } from "../lib/deployment-smoke.mjs";

const baseUrl = process.argv[2] || process.env.DEPLOYMENT_URL || "";
if (!baseUrl) {
  console.error("Usage: node scripts/verify-deployment.mjs https://www.meridiansolutions.agency");
  process.exit(1);
}

const result = await verifyDeployment(baseUrl);
if (!result.ok) process.exit(1);
