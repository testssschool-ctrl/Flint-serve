import { Router } from "express";
import {
  getOtp,
  signIn,
  validate,
  upDatePassword,
  upDatePasswordOtp,
  updatePasswordVerify,
  getUserProfile,
  updateEmailOtp,
  verifyEmailOtp,
  updateUser,
} from "../controller/auth.js";
const LoginRoutes = Router();

LoginRoutes.post("/signup", getOtp);
LoginRoutes.post("/signup/validate", validate);
LoginRoutes.post("/signin", signIn);
LoginRoutes.post("/signin/update-password/get-otp", upDatePasswordOtp);
LoginRoutes.post("/signin/update-password/verify", updatePasswordVerify);
LoginRoutes.post("/signin/update-password", upDatePassword);
LoginRoutes.get("/profile", getUserProfile);
LoginRoutes.put("/profile", updateUser);
LoginRoutes.post("/profile/otp", updateEmailOtp);
LoginRoutes.put("/profile/verify", verifyEmailOtp);
export default LoginRoutes;
