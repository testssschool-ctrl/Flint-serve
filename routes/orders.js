import { Router } from "express";
import {
  placeOrder,
  addToCart,
  setDeliveryStatus,
  setPaymentStatus,
  cancelOrder,
  getCart,
} from "../controller/order.js";

const OrderRoutes = Router();
OrderRoutes.get("/get-cart/", getCart);
OrderRoutes.get("/add/", addToCart);
OrderRoutes.get("/confirm/", placeOrder);
OrderRoutes.get("/paid/", setPaymentStatus);
OrderRoutes.get("/delivered/", setDeliveryStatus);
OrderRoutes.get("/cancel/", cancelOrder);

export default OrderRoutes;
