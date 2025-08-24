//can be done in app.js
import { Router } from "express";
import { healthcheck } from "../controllers/healthcheck.controllers.js";

const router = Router();

//when anyone  get req through / :- healthcheck
router.route("/").get(healthcheck);

export default router;