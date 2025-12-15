import express from "express";
import {
  getAllStoresForUser,
  createStoresForUser,
  createProductsForStore,
  searchProducts,
  searchStores,
  updateProduct,
  updateStore,
  deleteProduct,
  deleteStore,
  deleteUser,
  browseProducts,
  getStoreById,
  getProductbyId,
} from "../controller/data.js";

const Router = express.Router();

Router.get("/user/stores/", getAllStoresForUser);
Router.get("/store/:id", getStoreById);
Router.get("/product/:id", getProductbyId);

Router.get("/products/", browseProducts);
Router.post("/stores", searchStores);
Router.post("/products", searchProducts);

Router.post("/user/store", createStoresForUser);
Router.post("/store/:id/product", createProductsForStore);

Router.put("/product/:id/update", updateProduct);
Router.put("/store/:id/update", updateStore);

Router.delete("/user/delete", deleteUser);
Router.delete("/product/:id/delete", deleteProduct);
Router.delete("/store/:id/delete", deleteStore);

export default Router;
