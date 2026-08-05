import { Router } from "express";
import { apiKeyAuth } from "../middlewares/apiKeyAuth";
import { handleSendPurchaseEmail, handleTestConnection, healthCheck } from "../controllers/email.controller";

const router = Router();

router.get("/health", healthCheck);
router.post("/send-purchase-email", apiKeyAuth, handleSendPurchaseEmail);
router.post("/test-connection", apiKeyAuth, handleTestConnection);

export default router;
